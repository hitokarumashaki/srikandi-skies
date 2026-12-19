// Controls for keyboard, mouse and touch: arrows/WASD steer, E/Q throttle,
// Space boost, F cargo, R restart. On touch screens the pilot drags anywhere
// to steer (relative drag, centred where the thumb lands, neutral on release)
// and holds the on-screen buttons for throttle, boost, cargo and restart.
// The sortie waits in "ready" until the first real input, so nobody crashes
// while reading the controls.
export function makeInput(canvas, onRestart, onStart) {
  const input = { turn: 0, pitch: 0, mouseX: 0, mouseY: 0, throttleUp: false, throttleDown: false, boost: false, drop: false };
  const keys = new Set();
  const held = { throttleUp: false, throttleDown: false, boost: false, drop: false };
  const refresh = () => {
    input.turn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    input.pitch = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
    input.throttleUp = keys.has("shift") || keys.has("e") || keys.has("+") || keys.has("=") || held.throttleUp;
    input.throttleDown = keys.has("control") || keys.has("q") || keys.has("-") || held.throttleDown;
    input.boost = keys.has(" ") || held.boost;
    input.drop = keys.has("f") || held.drop;
  };
  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === "r") { onRestart(); return; }
    onStart();
    keys.add(k); refresh();
  });
  addEventListener("keyup", e => { keys.delete(e.key.toLowerCase()); refresh(); });
  // A lost focus must never leave a key or a drag stuck on.
  addEventListener("blur", () => {
    keys.clear();
    for (const prop of Object.keys(held)) held[prop] = false;
    drag = null; input.mouseX = 0; input.mouseY = 0;
    refresh();
  });
  // Relative drag steering for mouse and touch alike: the stick centres
  // where the pointer lands, so the plane never lurches toward a corner.
  let drag = null;
  canvas.addEventListener("pointerdown", e => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
    onStart();
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    input.mouseX = Math.max(-1, Math.min(1, (e.clientX - drag.x) / 110));
    input.mouseY = Math.max(-1, Math.min(1, (e.clientY - drag.y) / 110));
  });
  const endDrag = e => {
    if (drag && e.pointerId === drag.id) { drag = null; input.mouseX = 0; input.mouseY = 0; }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  // On-screen buttons (shown on coarse pointers by the page CSS).
  const bindHold = (id, prop) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = e => { e.preventDefault(); onStart(); held[prop] = true; refresh(); };
    const off = e => { e.preventDefault(); held[prop] = false; refresh(); };
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointerup", off);
    el.addEventListener("pointercancel", off);
    el.addEventListener("pointerleave", off);
    el.addEventListener("contextmenu", e => e.preventDefault());
  };
  bindHold("btn-thr-up", "throttleUp");
  bindHold("btn-thr-down", "throttleDown");
  bindHold("btn-boost", "boost");
  bindHold("btn-drop", "drop");
  const restartBtn = document.getElementById("btn-restart");
  if (restartBtn) restartBtn.addEventListener("click", e => { e.preventDefault(); onRestart(); });
  return input;
}
