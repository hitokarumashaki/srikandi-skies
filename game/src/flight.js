// Flight model: throttle, banked turns, pitch, stall, fuel, damage and landing checks.
// The plane's nose follows its velocity: headingRate and sideslip record how the
// airframe is actually travelling, so the renderer can point it along its motion.
// Tuned forgiving for a first flight on a phone: a slower cruise, a brisker
// turn, a gentle stall and a landing window a new pilot can actually hit.
import { groundHeight } from "./world.js";
import { windFor } from "./missions.js";

export function newPlane() {
  return {
    x: 0, y: 285, z: -420, heading: 0, pitch: 0, roll: 0,
    headingRate: 0, sideslip: 0, velocityHeading: 0, windKnots: 0, windDrift: 0,
    camHeading: 0,
    cargo: "aboard", crate: null,
    speed: 92, throttle: 0.72, fuel: 100, hull: 100,
    score: 0, coins: 0, rings: 0, time: 0, state: "ready", message: "", messageT: 0,
    popup: "", popupT: 0, scoreFlashT: 0,
    climb: 0, agl: 285, stall: false,
  };
}

export function stepFlight(plane, world, input, dt) {
  if (plane.state !== "flying") return;
  plane.time += dt;
  const turnInput = input.turn + input.mouseX * 1.15;
  const pitchInput = input.pitch - input.mouseY * 0.9;
  plane.roll += ((Math.max(-1, Math.min(1, turnInput)) * 0.9) - plane.roll) * Math.min(1, dt * 4.6);
  plane.pitch += ((Math.max(-1, Math.min(1, pitchInput)) * 0.34) - plane.pitch) * Math.min(1, dt * 3.4);
  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);
  const boost = input.boost && plane.fuel > 1 ? 26 : 0;
  const targetSpeed = 50 + plane.throttle * 78 + boost - Math.sin(plane.pitch) * 34;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * (boost ? 1.5 : 0.6));
  const prevHeading = plane.heading;
  plane.heading += Math.sin(plane.roll) * dt * 0.8 * (96 / Math.max(55, plane.speed));
  plane.headingRate = dt > 0 ? (plane.heading - prevHeading) / dt : 0;
  // The chase camera lags the nose a little and never aims anywhere else:
  // the world stays put and the plane turns inside it, with real parallax.
  let camDiff = plane.heading - plane.camHeading;
  while (camDiff > Math.PI) camDiff -= Math.PI * 2;
  while (camDiff < -Math.PI) camDiff += Math.PI * 2;
  plane.camHeading += camDiff * Math.min(1, dt * 2.6);
  // Velocity lags the nose in a turn and the sea breeze pushes the track sideways:
  // sideslip is the angle between where the nose points and where the plane travels.
  const wind = windFor(plane, plane.time);
  plane.windKnots = wind.knots;
  plane.windDrift = wind.drift;
  const vx = Math.sin(plane.heading) * plane.speed + wind.drift;
  const vz = Math.cos(plane.heading) * plane.speed;
  plane.velocityHeading = Math.atan2(vx, vz);
  let slip = plane.velocityHeading - plane.heading - plane.headingRate * 0.22;
  while (slip > Math.PI) slip -= Math.PI * 2;
  while (slip < -Math.PI) slip += Math.PI * 2;
  plane.sideslip += (slip - plane.sideslip) * Math.min(1, dt * 3.2);
  const stall = plane.speed < 52;
  let climb = Math.sin(plane.pitch) * plane.speed - (stall ? 16 : 0) + (plane.throttle - 0.45) * 5;
  if (plane.y > 900 && climb > 0) climb *= Math.max(0, (980 - plane.y) / 80); // soft ceiling
  plane.prevX = plane.x; plane.prevY = plane.y; plane.prevZ = plane.z;
  plane.x += vx * Math.cos(plane.pitch) * dt;
  plane.z += vz * Math.cos(plane.pitch) * dt;
  plane.y += climb * dt;
  plane.fuel = Math.max(0, plane.fuel - dt * (0.32 + plane.throttle * 0.72 + (boost ? 1.7 : 0)));
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.35);
  plane.y = Math.min(980, plane.y);
  if (plane.messageT > 0) plane.messageT -= dt;
  if (plane.popupT > 0) plane.popupT -= dt;
  if (plane.scoreFlashT > 0) plane.scoreFlashT -= dt;
  if ((Math.abs(plane.x) > 2600 || plane.z < -1000 || plane.z > 6300) && plane.messageT <= 0) {
    plane.message = "⚠ Leaving the archipelago — turn back to the rings!";
    plane.messageT = 3;
  }

  const ground = groundHeight(world, plane.x, plane.z);
  const rw = world.runway;
  const onRunway = Math.abs(plane.x - rw.x) < rw.width / 2 && Math.abs(plane.z - rw.z) < rw.length / 2;
  if (plane.y <= ground + 9) {
    const gentle = Math.abs(climb) < 17 && Math.abs(plane.roll) < 0.45 && plane.speed < 102;
    if (onRunway && gentle && plane.rings >= 4) {
      plane.state = "landed"; plane.y = ground + 9;
      const bonus = 1500 + Math.round(plane.fuel * 8) + Math.round(plane.hull * 6);
      plane.score += bonus;
      plane.popup = `LANDED +${bonus.toLocaleString()}`; plane.popupT = 3; plane.scoreFlashT = 2;
    } else if (gentle && ground > 2 && ground < 44 && climb < 9) {
      // A gentle touchdown on flat ground beside the strip (or before the
      // rings are done) is a rough-field roll-out, not a crash: slow down,
      // throttle up, pitch up and fly the sortie out.
      plane.y = ground + 9;
      if (!(input.throttleUp && plane.pitch > 0.12)) plane.speed = Math.max(0, plane.speed - dt * 40);
      if (plane.messageT <= 0) {
        plane.message = onRunway ? "Touchdown! Take off again — finish the rings, then land."
                                 : "Rough-field landing! Throttle up + pitch up to take off.";
        plane.messageT = 3;
      }
      if (plane.speed < 54) plane.pitch = Math.max(plane.pitch, 0.05);
    } else if (ground <= 2 && gentle) {
      plane.state = "ditched"; plane.y = ground + 9;
      plane.hull = Math.max(0, plane.hull - 35);
    } else {
      plane.state = ground <= 2 ? "ditched" : "crashed"; plane.y = ground + 9;
      plane.hull = Math.max(0, plane.hull - 85);
    }
  }
  plane.stall = stall;
  plane.climb = climb;
  plane.agl = plane.y - ground;
}

// Distance from a point to the segment the plane just flew, so a fast frame
// can never jump clean over a ring without the pass being counted.
function segmentDistance(px, py, pz, plane) {
  const ax = plane.prevX ?? plane.x, ay = plane.prevY ?? plane.y, az = plane.prevZ ?? plane.z;
  const dx = plane.x - ax, dy = plane.y - ay, dz = plane.z - az;
  const len2 = dx * dx + dy * dy + dz * dz;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t), pz - (az + dz * t));
}

export function checkPickups(plane, world) {
  if (plane.state !== "flying") return;
  const next = world.rings.find(r => !r.done);
  if (next) {
    const d = segmentDistance(next.x, next.y, next.z, plane);
    if (d < next.r) {
      next.done = true; plane.rings++; plane.score += 500;
      plane.popup = `RING ${plane.rings}/${world.rings.length}  +500`;
      plane.popupT = 2.4; plane.scoreFlashT = 1.6;
      plane.message = plane.rings >= world.rings.length ? "All rings clear — land on the runway ahead!" : `Ring ${plane.rings}/${world.rings.length}  +500`;
      plane.messageT = 2.6;
    }
  }
  for (const coin of world.coins) {
    if (!coin.taken && segmentDistance(coin.x, coin.y, coin.z, plane) < 62) {
      coin.taken = true; plane.coins++; plane.score += 120; plane.fuel = Math.min(100, plane.fuel + 2.5);
      plane.popup = "+120"; plane.popupT = Math.max(plane.popupT, 1.1); plane.scoreFlashT = 1;
    }
  }
}
