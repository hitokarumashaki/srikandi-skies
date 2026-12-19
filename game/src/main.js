// Srikandi Skies entrypoint: game loop wiring world, flight model, renderer, HUD and input.
import { buildWorld } from "./world.js";
import { newPlane, stepFlight, checkPickups } from "./flight.js";
import { renderScene } from "./render.js";
import { drawHud } from "./hud.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
let W = 1280, H = 800;
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize); resize();

let world = buildWorld();
let plane = newPlane();
const audio = makeAudio();
function restart() { world = buildWorld(); plane = newPlane(); status.textContent = "New sortie: fly through ring 1."; }
const input = makeInput(canvas, restart);
// Deterministic screenshot poses (?shot=cover|volcano|landing|landed): real renders of the
// same game at chosen moments of a sortie, so the maker can photograph each mission beat.
const shot = new URLSearchParams(location.search).get("shot");
if (shot === "cover") {
  Object.assign(plane, { x: -60, y: 310, z: -60, heading: 0.05, roll: -0.30, pitch: 0.06, speed: 132, throttle: 0.8, score: 620, coins: 3, time: 24, climb: 9 });
  plane.message = "Ring 1 ahead — fly through the gold!";
  plane.messageT = 99;
} else if (shot === "volcano") {
  world.rings.slice(0, 3).forEach(r => r.done = true);
  Object.assign(plane, { x: 650, y: 420, z: 1750, heading: -0.55, roll: 0.38, pitch: 0.08, speed: 148, throttle: 0.88, score: 2140, coins: 7, rings: 3, fuel: 74, time: 71, climb: 11 });
  plane.message = "Ring 3/8  +500 — volcano off the left wing!";
  plane.messageT = 99;
} else if (shot === "landing") {
  world.rings.forEach(r => r.done = true);
  world.coins.slice(0, 14).forEach(c => c.taken = true);
  Object.assign(plane, { x: 40, y: 250, z: 3950, heading: 0.10, roll: -0.14, pitch: -0.07, speed: 96, throttle: 0.42, score: 5680, coins: 14, rings: 8, fuel: 38, time: 168, climb: -6, agl: 120 });
  plane.message = "All rings clear — land on Runway 09!";
  plane.messageT = 99;
} else if (shot === "landed") {
  world.rings.forEach(r => r.done = true);
  Object.assign(plane, { x: 240, y: 15, z: 4720, heading: 0, roll: 0, pitch: 0, speed: 0, throttle: 0, score: 7240, coins: 16, rings: 8, fuel: 31, hull: 96, time: 196, state: "landed", climb: 0, agl: 9 });
}
let last = performance.now(), lastRings = 0, lastCoins = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) { stepFlight(plane, world, input, dt); checkPickups(plane, world); }
  if (plane.rings > lastRings || plane.coins > lastCoins) audio.chime();
  lastRings = plane.rings; lastCoins = plane.coins;
  audio.engine(plane.throttle, plane.speed);
  renderScene(ctx, W, H, world, plane, now / 1000);
  drawHud(ctx, W, H, world, plane, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
