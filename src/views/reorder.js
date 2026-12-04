// Drag a row by its grip to put it somewhere else in its list. The row follows the pointer and the
// rows it passes step out of its way, so what you see when you let go is the order you get. The
// grip takes the touch for itself (touch-action: none), so there is no hold to wait for.
const EDGE = 70; // px from the top or bottom of the screen where dragging scrolls the page

// `box` outlives its rows. `onDrop(ids)` gets every row's id in the new order, and only when the
// order changed; `onCancel()` should draw the rows again where they were.
export function initReorder(box, { item, grip, id, onDrop, onCancel }) {
  let s = null; // the drag in progress

  const rows = () => [...box.querySelectorAll(item)];
  const order = () => rows().map(id).join();

  function place(y) {
    const { row } = s;
    row.style.transform = "";
    const all = rows();
    const first = all[0].getBoundingClientRect().top;
    const last = all[all.length - 1].getBoundingClientRect().bottom;
    let r = row.getBoundingClientRect();
    // where the row's top should be: under the pointer, but never outside the list
    const top = Math.max(first, Math.min(last - r.height, y - s.grab));
    const bottom = top + r.height;
    // a neighbour steps to the other side once the held row's edge is past its middle (the
    // neighbours move, the held row stays put)
    for (let n = row.previousElementSibling; n && n.matches(item); n = row.previousElementSibling) {
      const b = n.getBoundingClientRect();
      if (top >= b.top + b.height / 2) break;
      row.after(n);
    }
    for (let n = row.nextElementSibling; n && n.matches(item); n = row.nextElementSibling) {
      const b = n.getBoundingClientRect();
      if (bottom <= b.top + b.height / 2) break;
      row.before(n);
    }
    r = row.getBoundingClientRect();
    row.style.transform = `translateY(${top - r.top}px)`;
  }
  function stop() {
    if (!s) return;
    s.row.style.transform = "";
    s.row.classList.remove("moving");
    document.body.classList.remove("reordering");
    s = null;
  }
  function cancel() {
    if (!s) return;
    const moved = order() !== s.was;
    stop();
    if (moved) onCancel();
  }

  box.addEventListener("pointerdown", (e) => {
    const g = e.target.closest(grip);
    const row = g && g.closest(item);
    if (!row || !e.isPrimary || e.button !== 0) return;
    cancel();
    e.preventDefault(); // no text selection, and the grip keeps the press
    s = { row, id: e.pointerId, grab: e.clientY - row.getBoundingClientRect().top, was: order() };
    row.classList.add("moving");
    document.body.classList.add("reordering");
    if (e.pointerType !== "mouse" && navigator.vibrate) navigator.vibrate(10);
  });
  addEventListener("pointermove", (e) => {
    if (!s || e.pointerId !== s.id) return;
    if (!s.row.isConnected) return stop(); // the list was drawn again under the drag
    place(e.clientY);
    if (e.clientY < EDGE) scrollBy(0, -12);
    else if (e.clientY > innerHeight - EDGE) scrollBy(0, 12);
  });
  addEventListener("pointerup", (e) => {
    if (!s || e.pointerId !== s.id) return;
    const live = s.row.isConnected;
    const { was } = s;
    stop();
    if (live && order() !== was) onDrop(rows().map(id));
  });
  addEventListener("pointercancel", (e) => s && e.pointerId === s.id && cancel());
  addEventListener("keydown", (e) => e.key === "Escape" && cancel());
  // a click that ends on the grip is the end of a drag, never a tap on the row
  box.addEventListener("click", (e) => e.target.closest(grip) && e.stopPropagation(), true);
}
