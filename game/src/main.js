// Srikandi Skies entrypoint: game loop wiring world, flight model, renderer, HUD and input.
import { buildWorld } from "./world.js";
import { newPlane, stepFlight, checkPickups } from "./flight.js";
import { renderScene } from "./render.js";
import { drawHud } from "./hud.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import { stepCargo } from "./missions.js";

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
// The plane holds still in "ready" until the pilot's first input — reading
// the controls can never end in a crash.
function startSortie() {
  if (plane.state === "ready") {
    plane.state = "flying";
    plane.message = "Ring 1 ahead — fly through the gold!";
    plane.messageT = 3;
    status.textContent = "Sortie started: fly through ring 1.";
  }
}
const input = makeInput(canvas, restart, startSortie);
// Deterministic screenshot poses (?shot=cover|volcano|landing|landed): real renders of the
// same game at chosen moments of a sortie, so the maker can photograph each mission beat.
const shot = new URLSearchParams(location.search).get("shot");
// Each pose catches the plane mid-manoeuvre, nose along its velocity and the
// camera looking down the entry line to the next ring, as in live play.
if (shot === "cover") {
  // Banking right onto the Ring 1 entry line, nose still coming round.
  Object.assign(plane, { x: -190, y: 305, z: -140, heading: 0.15, headingRate: 0.2, sideslip: -0.11, roll: 0.36, pitch: 0.07, speed: 104, throttle: 0.82, score: 620, coins: 3, time: 24, climb: 10, windKnots: 9 });
  plane.state = "flying"; plane.camHeading = plane.heading;
  plane.message = "Ring 1 ahead — fly through the gold!";
  plane.messageT = 99;
} else if (shot === "volcano") {
  world.rings.slice(0, 3).forEach(r => r.done = true);
  Object.assign(plane, { x: -1520, y: 395, z: 1080, heading: 0.79, headingRate: 0.14, sideslip: -0.07, roll: 0.28, pitch: 0.04, speed: 108, throttle: 0.88, score: 3040, coins: 7, rings: 3, fuel: 74, time: 71, climb: 8, windKnots: 14, cargo: "dropped", crate: { x: 445, y: 285, z: 1330, vy: -20 } });
  plane.state = "flying"; plane.camHeading = plane.heading;
  plane.message = "Cargo away — mind the wind, Ring 4 next!";
  plane.messageT = 99;
} else if (shot === "landing") {
  world.rings.forEach(r => r.done = true);
  world.coins.slice(0, 14).forEach(c => c.taken = true);
  Object.assign(plane, { x: -60, y: 320, z: 3850, heading: 0.14, headingRate: 0.07, sideslip: -0.04, roll: 0.18, pitch: -0.07, speed: 82, throttle: 0.42, score: 6580, coins: 14, rings: 8, fuel: 38, time: 168, climb: -7, agl: 210, windKnots: 7, cargo: "delivered" });
  plane.state = "flying"; plane.camHeading = plane.heading;
  plane.popup = "RING 8/8  +500"; plane.popupT = 99; plane.scoreFlashT = 99;
  plane.message = "All rings clear — land on Runway 09!";
  plane.messageT = 99;
} else if (shot === "landed") {
  world.rings.forEach(r => r.done = true);
  Object.assign(plane, { x: 240, y: 15, z: 4720, heading: 0, headingRate: 0, sideslip: 0, roll: 0, pitch: 0, speed: 0, throttle: 0, score: 8140, coins: 16, rings: 8, fuel: 31, hull: 96, time: 196, state: "landed", climb: 0, agl: 9, cargo: "delivered" });
}
let last = performance.now(), lastRings = 0, lastCoins = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) { stepFlight(plane, world, input, dt); stepCargo(plane, world, input, dt); checkPickups(plane, world); }
  if (plane.rings > lastRings || plane.coins > lastCoins) audio.chime();
  lastRings = plane.rings; lastCoins = plane.coins;
  audio.engine(plane.throttle, plane.speed);
  renderScene(ctx, W, H, world, plane, now / 1000);
  drawHud(ctx, W, H, world, plane, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
