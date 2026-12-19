// Sortie missions beyond the rings: a cargo drop, coastal wind and the final landing.
// Each goal is a decision the pilot can see coming: carry the crate, mind the gust,
// save enough fuel to get home and put the plane on Runway 09.
import { groundHeight } from "./world.js";

export function windFor(plane, t) {
  // A slow sea breeze that strengthens near the volcano and gusts in bands.
  // The drift is a nudge to plan around, never a constant shove off the line.
  const band = Math.sin(plane.z / 620 + t * 0.35) * 0.5 + Math.sin(t * 0.9) * 0.28;
  const strength = 3 + Math.max(0, band) * 10; // knots, pushing the plane east
  return { knots: Math.round(strength), drift: strength * 0.3, gusting: strength > 10 };
}

export function sortieGoals(world, plane) {
  const ringsDone = plane.rings >= world.rings.length;
  return [
    { label: `Gold rings ${plane.rings}/${world.rings.length}`, done: ringsDone },
    { label: plane.cargo === "delivered" ? "Cargo delivered" : plane.cargo === "dropped" ? "Cargo away…" : "Drop cargo (F) on the target", done: plane.cargo === "delivered" },
    { label: "Land on Runway 09", done: plane.state === "landed" },
  ];
}

export function stepCargo(plane, world, input, dt) {
  if (plane.cargo === "aboard" && plane.state === "flying" && plane.messageT <= 0 &&
      Math.hypot(plane.x - world.dropZone.x, plane.z - world.dropZone.z) < 620) {
    plane.message = "📦 Cargo target near — drop over the red target!";
    plane.messageT = 3;
  }
  if (plane.cargo === "aboard" && input.drop && plane.state === "flying") {
    plane.cargo = "dropped";
    // The crate leaves with the plane's own motion, then the parachute and
    // the breeze take over — drop early, upwind of the painted target.
    plane.crate = {
      x: plane.x, y: plane.y - 14, z: plane.z, vy: -6,
      vx: Math.sin(plane.heading) * plane.speed * 0.32,
      vz: Math.cos(plane.heading) * plane.speed * 0.32,
    };
    plane.message = "Cargo away — watch it drift to the target!";
    plane.messageT = 2.6;
  }
  if (plane.cargo !== "dropped" || !plane.crate) return;
  const crate = plane.crate;
  crate.vy = Math.max(-24, crate.vy - 30 * dt); // parachute caps the fall
  crate.y += crate.vy * dt;
  crate.vx *= Math.max(0, 1 - dt * 0.55);
  crate.vz *= Math.max(0, 1 - dt * 0.55);
  crate.x += (crate.vx + (plane.windDrift || 0) * 0.7) * dt;
  crate.z += crate.vz * dt;
  const ground = groundHeight(world, crate.x, crate.z) + 4;
  if (crate.y <= ground) {
    crate.y = ground;
    const d = Math.hypot(crate.x - world.dropZone.x, crate.z - world.dropZone.z);
    if (d < world.dropZone.r) {
      plane.cargo = "delivered";
      plane.score += 900;
      plane.popup = "CARGO +900"; plane.popupT = 2.4; plane.scoreFlashT = 1.6;
      plane.message = "Cargo delivered +900 — the village waves back!";
    } else {
      // A missed drop is a lesson, not a dead goal: a fresh crate is loaded
      // so the pilot can line up and try the run again.
      plane.cargo = "aboard"; plane.crate = null;
      plane.message = "Cargo missed the target — fresh crate loaded, try again!";
    }
    plane.messageT = 3;
  }
}
