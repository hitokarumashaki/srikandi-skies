// Keyboard and mouse controls: arrows/WASD steer, Shift/Ctrl throttle, Space boost.
export function makeInput(canvas, onRestart) {
  const input = { turn: 0, pitch: 0, mouseX: 0, mouseY: 0, throttleUp: false, throttleDown: false, boost: false };
  const keys = new Set();
  const refresh = () => {
    input.turn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
    input.pitch = (keys.has("arrowup") || keys.has("w") ? 1 : 0) - (keys.has("arrowdown") || keys.has("s") ? 1 : 0);
    input.throttleUp = keys.has("shift") || keys.has("e") || keys.has("+") || keys.has("=");
    input.throttleDown = keys.has("control") || keys.has("q") || keys.has("-");
    input.boost = keys.has(" ");
  };
  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === "r") onRestart();
    keys.add(k); refresh();
  });
  addEventListener("keyup", e => { keys.delete(e.key.toLowerCase()); refresh(); });
  canvas.addEventListener("pointermove", e => {
    input.mouseX = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.2));
    input.mouseY = Math.max(-1, Math.min(1, (e.clientY / innerHeight - 0.5) * 2.2));
  });
  canvas.addEventListener("pointerleave", () => { input.mouseX = 0; input.mouseY = 0; });
  return input;
}
