// Cockpit HUD: altitude / speed / heading tapes, mission card, minimap and lit instruments.
function panel(ctx, x, y, w, h, r = 16) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = "rgba(6,32,54,.82)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(125,211,252,.75)"; ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#bae6fd";
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.fillText(value, x + w, y - 6);
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 7); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * Math.max(0, Math.min(1, frac))), 13, 7);
  ctx.fillStyle = color; ctx.fill();
}

export function drawHud(ctx, W, H, world, plane, t) {
  const altFt = Math.round(plane.y * 3.28), spdKt = Math.round(plane.speed * 1.94);
  const hdg = Math.round(((plane.heading * 180 / Math.PI) % 360 + 360) % 360);
  // top instrument strip
  panel(ctx, 18, 16, W - 36, 74, 18);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("✈ SRIKANDI SKIES", 38, 50);
  ctx.font = "700 16px system-ui, sans-serif"; ctx.fillStyle = "#bae6fd";
  ctx.fillText("Archipelago ring run — fly the gold rings, then land", 40, 76);
  const gauges = [["ALT", `${altFt} ft`], ["SPD", `${spdKt} kt`], ["HDG", `${String(hdg).padStart(3, "0")}°`], ["SCORE", plane.score.toLocaleString()]];
  gauges.forEach(([label, value], i) => {
    const x = W - 560 + i * 138;
    ctx.textAlign = "center";
    ctx.font = "800 15px system-ui, sans-serif"; ctx.fillStyle = "#7dd3fc"; ctx.fillText(label, x, 42);
    ctx.font = "900 30px system-ui, sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText(value, x, 76);
  });
  // mission card
  const next = world.rings.find(r => !r.done);
  panel(ctx, 18, 106, 300, 168);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText("🎯 MISSION", 38, 138);
  ctx.fillStyle = "#ffffff"; ctx.font = "800 24px system-ui, sans-serif";
  ctx.fillText(next ? `Ring ${plane.rings + 1} of ${world.rings.length}` : "LAND ON RUNWAY 09", 38, 170);
  ctx.font = "700 18px system-ui, sans-serif"; ctx.fillStyle = "#bae6fd";
  const target = next || { x: world.runway.x, y: 30, z: world.runway.z };
  const distM = Math.round(Math.hypot(plane.x - target.x, plane.z - target.z));
  ctx.fillText(`Next target  ${distM} m`, 38, 198);
  ctx.fillText(`🪙 Coins ${plane.coins}    ⏱ ${Math.floor(plane.time / 60)}:${String(Math.floor(plane.time % 60)).padStart(2, "0")}`, 38, 226);
  // ring progress pips
  world.rings.forEach((ring, i) => {
    ctx.beginPath(); ctx.arc(48 + i * 32, 258, 11, 0, Math.PI * 2);
    ctx.fillStyle = ring.done ? "#2ee66b" : ring === next ? "#ffb703" : "rgba(255,255,255,.25)"; ctx.fill();
    ctx.font = "900 12px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#062036";
    ctx.fillText(String(i + 1), 48 + i * 32, 262);
  });
  drawMinimap(ctx, W - 196, 106, 178, world, plane);
  // bottom instrument panel
  panel(ctx, 18, H - 132, 470, 114);
  drawAttitude(ctx, 92, H - 75, 46, plane);
  bar(ctx, 162, H - 104, 290, plane.throttle, "#ffb703", "THROTTLE", `${Math.round(plane.throttle * 100)}%`);
  bar(ctx, 162, H - 70, 290, plane.fuel / 100, plane.fuel < 25 ? "#ff2d55" : "#2ee66b", "FUEL", `${Math.round(plane.fuel)}%`);
  bar(ctx, 162, H - 36, 290, plane.hull / 100, "#38bdf8", "HULL", `${Math.round(plane.hull)}%`);
  // climb + stall warnings
  ctx.textAlign = "right"; ctx.font = "900 22px system-ui, sans-serif";
  ctx.fillStyle = plane.stall ? "#ff2d55" : "#ffffff";
  ctx.fillText(plane.stall ? "⚠ STALL — nose down, add throttle!" : `V/S ${plane.climb >= 0 ? "+" : ""}${Math.round(plane.climb * 60)} ft/min`, W - 28, H - 96);
  ctx.font = "700 17px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.fillText("Mouse / WASD steer · E/Q throttle · SPACE boost · R restart", W - 28, H - 64);
  ctx.fillText(`AGL ${Math.round((plane.agl || plane.y) * 3.28)} ft`, W - 28, H - 36);
  // centre message banner
  if (plane.messageT > 0 && plane.message) {
    ctx.font = "900 34px system-ui, sans-serif";
    const w = ctx.measureText(plane.message).width + 56;
    panel(ctx, (W - w) / 2, 112, w, 58, 29);
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
    ctx.fillText(plane.message, W / 2, 151);
  }
  if (plane.state !== "flying") drawEndCard(ctx, W, H, plane);
}

function drawAttitude(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-plane.roll);
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(-r, -r + plane.pitch * 60, r * 2, r * 2);
  ctx.fillStyle = "#b45309"; ctx.fillRect(-r, plane.pitch * 60, r * 2, r * 2);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(-r, plane.pitch * 60 - 2, r * 2, 4);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = "#e2e8f0"; ctx.stroke();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 9, y); ctx.lineTo(x, y + 8); ctx.lineTo(x + 9, y); ctx.lineTo(x + 30, y); ctx.stroke();
}

function drawMinimap(ctx, x, y, size, world, plane) {
  panel(ctx, x, y, size, size + 34);
  ctx.textAlign = "left"; ctx.font = "900 16px system-ui, sans-serif"; ctx.fillStyle = "#ffd166";
  ctx.fillText("🗺 CHART", x + 14, y + 24);
  const mx = x + 12, my = y + 34, mw = size - 24, mh = size - 12;
  const px = wx => mx + ((wx + 2300) / 4600) * mw;
  const pz = wz => my + mh - ((wz + 500) / 5900) * mh;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fillStyle = "#0e7fb8"; ctx.fill();
  for (const isl of world.islands) {
    ctx.beginPath(); ctx.ellipse(px(isl.x), pz(isl.z), isl.r / 4600 * mw, isl.r / 5900 * mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#35b558"; ctx.fill();
  }
  ctx.fillStyle = "#334155";
  ctx.fillRect(px(world.runway.x) - 3, pz(world.runway.z) - 14, 6, 28);
  world.rings.forEach(ring => {
    ctx.beginPath(); ctx.arc(px(ring.x), pz(ring.z), 6, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = ring.done ? "#2ee66b" : "#ffb703"; ctx.stroke();
  });
  ctx.save(); ctx.translate(px(plane.x), pz(plane.z)); ctx.rotate(plane.heading);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath();
  ctx.fillStyle = "#ff2d55"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.restore();
}

function drawEndCard(ctx, W, H, plane) {
  const titles = { landed: "🛬 PERFECT LANDING!", crashed: "💥 CRASHED", ditched: "🌊 DITCHED AT SEA" };
  panel(ctx, W / 2 - 320, H * 0.30, 640, 230, 24);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(titles[plane.state] || plane.state, W / 2, H * 0.30 + 70);
  ctx.fillStyle = "#ffffff"; ctx.font = "800 27px system-ui, sans-serif";
  ctx.fillText(`Score ${plane.score.toLocaleString()} · Rings ${plane.rings}/8 · Coins ${plane.coins}`, W / 2, H * 0.30 + 122);
  ctx.font = "700 21px system-ui, sans-serif"; ctx.fillStyle = "#bae6fd";
  ctx.fillText(`Fuel left ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}% · Time ${Math.round(plane.time)}s`, W / 2, H * 0.30 + 160);
  ctx.fillStyle = "#ffd166"; ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText("Press R to fly again", W / 2, H * 0.30 + 202);
}
