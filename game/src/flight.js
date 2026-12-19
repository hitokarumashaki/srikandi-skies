// Flight model: throttle, banked turns, pitch, stall, fuel, damage and landing checks.
import { groundHeight } from "./world.js";

export function newPlane() {
  return {
    x: 0, y: 285, z: -420, heading: 0, pitch: 0, roll: 0,
    speed: 118, throttle: 0.72, fuel: 100, hull: 100,
    score: 0, coins: 0, rings: 0, time: 0, state: "flying", message: "", messageT: 0, climb: 8, agl: 285, stall: false,
  };
}

export function stepFlight(plane, world, input, dt) {
  if (plane.state !== "flying") return;
  plane.time += dt;
  const turnInput = input.turn + input.mouseX * 1.15;
  const pitchInput = input.pitch - input.mouseY * 0.9;
  plane.roll += ((Math.max(-1, Math.min(1, turnInput)) * 0.95) - plane.roll) * Math.min(1, dt * 4.2);
  plane.pitch += ((Math.max(-1, Math.min(1, pitchInput)) * 0.42) - plane.pitch) * Math.min(1, dt * 3.4);
  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);
  const boost = input.boost && plane.fuel > 1 ? 34 : 0;
  const targetSpeed = 42 + plane.throttle * 128 + boost - Math.sin(plane.pitch) * 46;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * (boost ? 1.5 : 0.55));
  plane.heading += Math.sin(plane.roll) * dt * 0.62 * (118 / Math.max(60, plane.speed));
  const stall = plane.speed < 58;
  const climb = Math.sin(plane.pitch) * plane.speed - (stall ? 34 : 0) + (plane.throttle - 0.45) * 7;
  plane.x += Math.sin(plane.heading) * Math.cos(plane.pitch) * plane.speed * dt;
  plane.z += Math.cos(plane.heading) * Math.cos(plane.pitch) * plane.speed * dt;
  plane.y += climb * dt;
  plane.fuel = Math.max(0, plane.fuel - dt * (0.55 + plane.throttle * 1.15 + (boost ? 2.4 : 0)));
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.4);
  plane.y = Math.min(980, plane.y);
  if (plane.messageT > 0) plane.messageT -= dt;

  const ground = groundHeight(world, plane.x, plane.z);
  const rw = world.runway;
  const onRunway = Math.abs(plane.x - rw.x) < rw.width / 2 && Math.abs(plane.z - rw.z) < rw.length / 2;
  if (plane.y <= ground + 9) {
    const gentle = Math.abs(climb) < 13 && Math.abs(plane.roll) < 0.32 && plane.speed < 118;
    if (onRunway && gentle && plane.rings >= 4) {
      plane.state = "landed"; plane.y = ground + 9;
      plane.score += 1500 + Math.round(plane.fuel * 8) + Math.round(plane.hull * 6);
    } else if (onRunway && gentle) {
      plane.y = ground + 9; plane.speed = Math.max(0, plane.speed - dt * 55);
      plane.message = "Touchdown! Take off again — finish the rings, then land."; plane.messageT = 3;
      plane.pitch = Math.max(plane.pitch, 0.05);
    } else {
      plane.state = ground <= 2 ? "ditched" : "crashed"; plane.y = ground + 9;
      plane.hull = Math.max(0, plane.hull - 72);
    }
  }
  plane.stall = stall;
  plane.climb = climb;
  plane.agl = plane.y - ground;
}

export function checkPickups(plane, world) {
  const next = world.rings.find(r => !r.done);
  if (next) {
    const d = Math.hypot(plane.x - next.x, plane.y - next.y, plane.z - next.z);
    if (d < next.r) {
      next.done = true; plane.rings++; plane.score += 500;
      plane.message = plane.rings >= world.rings.length ? "All rings clear — land on the runway ahead!" : `Ring ${plane.rings}/${world.rings.length}  +500`;
      plane.messageT = 2.6;
    }
  }
  for (const coin of world.coins) {
    if (!coin.taken && Math.hypot(plane.x - coin.x, plane.y - coin.y, plane.z - coin.z) < 58) {
      coin.taken = true; plane.coins++; plane.score += 120; plane.fuel = Math.min(100, plane.fuel + 2.5);
    }
  }
}
