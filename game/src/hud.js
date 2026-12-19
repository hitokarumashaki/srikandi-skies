// Cockpit HUD, kept slim so the sky owns the frame: lit ALT/SPD/HDG gauges, a
// compass tape that slides with heading, the sortie checklist, chart, attitude
// ball, throttle/fuel/hull bars and a wind readout for the cargo drop.
import { sortieGoals } from "./missions.js";

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = "rgba(6,32,54,.78)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(125,211,252,.7)"; ctx.stroke();
}
function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = "800 13px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#bae6fd";
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.fillText(value, x + w, y - 5);
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 6); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(9, w * Math.max(0, Math.min(1, frac))), 11, 6);
  ctx.fillStyle = color; ctx.fill();
}

export function drawHud(ctx, W, H, world, plane, t) {
  const altFt = Math.round(plane.y * 3.28), spdKt = Math.round(plane.speed * 1.94);
  const hdg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  // Compact layout for phone screens: the same instruments, sized to the
  // frame instead of a fixed 1280px cockpit that swallows a small display.
  const compact = W < 920 || H < 520;
  const u = compact ? Math.max(0.58, Math.min(W / 1100, H / 620)) : 1;
  // Slim top strip: title left, lit gauges right.
  panel(ctx, 12, 10, W - 24, 62 * u + 8, 16);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166";
  ctx.font = `900 ${Math.round(29 * u)}px system-ui, sans-serif`;
  ctx.fillText(compact ? "✈ SRIKANDI" : "✈ SRIKANDI SKIES", 28, 14 + 30 * u);
  if (!compact) {
    ctx.font = "700 14px system-ui, sans-serif"; ctx.fillStyle = "#bae6fd";
    ctx.fillText("Golden-hour archipelago run — rings, cargo, then land", 36, 66);
  }
  const gauges = [["ALT", `${altFt} ft`], ["SPD", `${spdKt} kt`], ["HDG", `${String(Math.round(hdg)).padStart(3, "0")}°`], ["SCORE", plane.score.toLocaleString()]];
  const gw = compact ? Math.min(104, (W - 190) / 4) : 112;
  gauges.forEach(([label, value], i) => {
    const x = W - 24 - gw * (3.5 - i) - (3 - i) * 8;
    ctx.beginPath(); ctx.roundRect(x - gw / 2, 16, gw, 46 * u + 6, 10);
    // The score gauge flashes gold the moment points land.
    const flash = label === "SCORE" && plane.scoreFlashT > 0;
    ctx.fillStyle = flash ? "rgba(255,183,3,.92)" : "rgba(14,80,120,.65)"; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = `800 ${Math.round(12 * u + 2)}px system-ui, sans-serif`;
    ctx.fillStyle = flash ? "#5b3a00" : "#7dd3fc"; ctx.fillText(label, x, 16 + 16 * u + 4);
    ctx.font = `900 ${Math.round(24 * u)}px system-ui, sans-serif`;
    ctx.fillStyle = flash ? "#3d2700" : "#ffffff"; ctx.fillText(value, x, 16 + 41 * u + 6);
  });
  if (!compact) drawCompassTape(ctx, W / 2, 88, hdg);

  // Sortie checklist: three goals, ticked as the flight earns them.
  const next = world.rings.find(r => !r.done);
  const panelY = compact ? 86 : 112;
  ctx.save();
  if (compact) { ctx.translate(12, panelY); ctx.scale(u, u); ctx.translate(-16, -112); }
  panel(ctx, 16, 112, 286, 176);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "900 18px system-ui, sans-serif";
  ctx.fillText("🎯 SORTIE", 32, 140);
  ctx.fillStyle = "#ffffff"; ctx.font = "800 21px system-ui, sans-serif";
  ctx.fillText(next ? `Ring ${plane.rings + 1} of ${world.rings.length}` : "LAND ON RUNWAY 09", 32, 168);
  const target = next || { x: world.runway.x, z: world.runway.z };
  const distM = Math.round(Math.hypot(plane.x - target.x, plane.z - target.z));
  ctx.font = "700 15px system-ui, sans-serif"; ctx.fillStyle = "#bae6fd";
  ctx.fillText(`Next target ${distM} m · 🪙 ${plane.coins} · ⏱ ${Math.floor(plane.time / 60)}:${String(Math.floor(plane.time % 60)).padStart(2, "0")}`, 32, 192);
  sortieGoals(world, plane).forEach((goal, i) => {
    const gy = 220 + i * 24;
    ctx.beginPath(); ctx.arc(42, gy - 5, 8, 0, Math.PI * 2);
    ctx.fillStyle = goal.done ? "#2ee66b" : "rgba(255,255,255,.22)"; ctx.fill();
    ctx.font = "900 11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#062036";
    if (goal.done) ctx.fillText("✓", 42, gy - 1);
    ctx.textAlign = "left"; ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillStyle = goal.done ? "#86efac" : "#e2e8f0";
    ctx.fillText(goal.label, 58, gy);
  });
  ctx.restore();
  const mapSize = compact ? 104 : 168;
  // Round chart bottom-right on desktop, top-right column on phones.
  if (compact) drawMinimap(ctx, W - mapSize - 118, panelY, mapSize, world, plane);
  else drawMinimap(ctx, W - mapSize - 18, H - mapSize - 132, mapSize, world, plane);
  // Vertical SPD / ALT tapes flanking the view, value boxed at centre.
  if (W >= 620) {
    const tapeH = compact ? Math.max(84, H - 292) : 204;
    const tapeY = compact ? 200 : 330;
    const tapeW = compact ? 46 : 72;
    drawTape(ctx, 8, tapeY, tapeW, tapeH, spdKt, compact ? 40 : 40, "SPD", compact);
    drawTape(ctx, W - tapeW - 8, tapeY, tapeW, tapeH, altFt, 400, "ALT", compact);
  }

  // Bottom-left instruments: attitude ball plus three bars.
  ctx.save();
  if (compact) { ctx.translate(12, H - 84); ctx.scale(u, u); ctx.translate(-16, -(H - 118)); }
  panel(ctx, 16, H - 118, 428, 102);
  drawAttitude(ctx, 78, H - 67, 40, plane);
  bar(ctx, 140, H - 92, 282, plane.throttle, "#ffb703", "THROTTLE", `${Math.round(plane.throttle * 100)}%`);
  bar(ctx, 140, H - 62, 282, plane.fuel / 100, plane.fuel < 25 ? "#ff2d55" : "#2ee66b", "FUEL", `${Math.round(plane.fuel)}%`);
  bar(ctx, 140, H - 32, 282, plane.hull / 100, "#38bdf8", "HULL", `${Math.round(plane.hull)}%`);
  ctx.restore();
  // Bottom-right: vertical speed, wind and controls.
  ctx.textAlign = "right"; ctx.font = `900 ${compact ? 15 : 20}px system-ui, sans-serif`;
  ctx.fillStyle = plane.stall ? "#ff2d55" : "#ffffff";
  const brY = W < 620 ? H - 128 : H - 88; // portrait: keep clear of the bars
  ctx.fillText(plane.stall ? "⚠ STALL — nose down, add throttle!" : `V/S ${plane.climb >= 0 ? "+" : ""}${Math.round(plane.climb * 60)} ft/min`, W - 26, brY);
  ctx.font = `800 ${compact ? 13 : 16}px system-ui, sans-serif`; ctx.fillStyle = "#ffd166";
  const wind = plane.windKnots || 0;
  ctx.fillText(`🌬 Wind ${wind} kt →${wind > 10 ? " gusting!" : ""}   AGL ${Math.round((plane.agl || plane.y) * 3.28)} ft`, W - 26, brY + 28);
  if (!compact) {
    ctx.font = "700 15px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.fillText("Drag / WASD steer · E/Q throttle · SPACE boost · F drop cargo · R restart", W - 26, H - 34);
  }
  // Centre message banner, clear of the ring line, shrunk to fit any frame.
  if (plane.messageT > 0 && plane.message && plane.state === "flying") {
    let size = compact ? 19 : 27;
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    while (ctx.measureText(plane.message).width > W - 90 && size > 12) {
      size -= 2; ctx.font = `900 ${size}px system-ui, sans-serif`;
    }
    const w = Math.min(W - 32, ctx.measureText(plane.message).width + 44);
    const by = compact ? 196 : 126;
    panel(ctx, (W - w) / 2, by, w, compact ? 38 : 48, 24);
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
    ctx.fillText(plane.message, W / 2, by + (compact ? 26 : 33));
  }
  // Big score popup the instant a ring, coin or cargo pays out.
  if (plane.popupT > 0 && plane.popup) {
    const rise = (2.4 - Math.min(2.4, plane.popupT)) * 26;
    ctx.font = `900 ${compact ? 34 : 46}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 8; ctx.strokeStyle = "rgba(90,50,0,.85)";
    const py = H * 0.34 - rise;
    ctx.strokeText(plane.popup, W / 2, py);
    ctx.fillStyle = "#ffd166"; ctx.fillText(plane.popup, W / 2, py);
  }
  drawGuideArrow(ctx, W, H, world, plane, compact);
  if (plane.state === "ready") drawReadyCard(ctx, W, H, compact, t);
  else if (plane.state !== "flying") drawEndCard(ctx, W, H, plane);
}

function drawCompassTape(ctx, cx, y, hdg) {
  const w = 340;
  panel(ctx, cx - w / 2, y, w, 30, 15);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, 30, 15); ctx.clip();
  const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  ctx.textAlign = "center";
  for (let d = -75; d <= 75; d += 15) {
    const deg = ((Math.round((hdg + d) / 15) * 15) % 360 + 360) % 360;
    const x = cx + (deg - hdg > 180 ? deg - hdg - 360 : deg - hdg < -180 ? deg - hdg + 360 : deg - hdg) * 2.1;
    if (x < cx - w / 2 + 8 || x > cx + w / 2 - 8) continue;
    ctx.fillStyle = "rgba(186,230,253,.9)";
    ctx.fillRect(x - 1, y + 20, 2, 7);
    if (names[deg]) {
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.fillStyle = deg === 0 ? "#ffd166" : "#ffffff";
      ctx.fillText(names[deg], x, y + 17);
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(cx - 7, y + 2); ctx.lineTo(cx + 7, y + 2); ctx.lineTo(cx, y + 12);
  ctx.closePath(); ctx.fillStyle = "#ffb703"; ctx.fill();
}

function drawAttitude(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-plane.roll);
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(-r, -r + plane.pitch * 54, r * 2, r * 2);
  ctx.fillStyle = "#b45309"; ctx.fillRect(-r, plane.pitch * 54, r * 2, r * 2);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(-r, plane.pitch * 54 - 2, r * 2, 4);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = "#e2e8f0"; ctx.stroke();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 27, y); ctx.lineTo(x - 8, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 8, y); ctx.lineTo(x + 27, y); ctx.stroke();
}

function drawTape(ctx, x, y, w, h, value, step, label, compact) {
  panel(ctx, x, y, w, h, 10);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  const cy = y + h / 2, pxPer = label === "ALT" ? 0.16 : 0.62;
  ctx.textAlign = "center";
  const first = Math.ceil((value - h / 2 / pxPer) / step) * step;
  for (let v = first; v < value + h / 2 / pxPer + step; v += step) {
    if (v < 0) continue;
    const ty = cy - (v - value) * pxPer;
    ctx.fillStyle = "rgba(186,230,253,.85)";
    ctx.fillRect(x + w - 14, ty - 1, 10, 2);
    ctx.font = `700 ${compact ? 10 : 13}px system-ui, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,.88)";
    ctx.fillText(String(v), x + w / 2 - 6, ty + 4);
  }
  ctx.restore();
  ctx.textAlign = "center"; ctx.font = `900 ${compact ? 11 : 14}px system-ui, sans-serif`;
  ctx.fillStyle = "#ffb703"; ctx.fillText(label, x + w / 2, y - 7);
  // Centre value box with a pointer toward the tape.
  const bw = w + 14, bh = compact ? 30 : 40;
  ctx.beginPath(); ctx.roundRect(x - 7, cy - bh / 2, bw, bh, 8);
  ctx.fillStyle = "rgba(4,24,40,.94)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#38bdf8"; ctx.stroke();
  ctx.font = `900 ${compact ? 19 : 27}px system-ui, sans-serif`; ctx.fillStyle = "#ffffff";
  ctx.fillText(String(value), x + w / 2, cy + (compact ? 7 : 10));
}

function drawMinimap(ctx, x, y, size, world, plane) {
  // Circular chart: sea disc, islands, ring line, plane marker.
  const cxm = x + size / 2, cym = y + size / 2, rad = size / 2;
  ctx.save();
  ctx.beginPath(); ctx.arc(cxm, cym, rad, 0, Math.PI * 2); ctx.clip();
  const mx = x, my = y, mw = size, mh = size;
  const px = wx => mx + ((wx + 2300) / 4600) * mw;
  const pz = wz => my + mh - ((wz + 500) / 5900) * mh;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 9); ctx.fillStyle = "#0e7fb8"; ctx.fill();
  for (const isl of world.islands) {
    ctx.beginPath(); ctx.ellipse(px(isl.x), pz(isl.z), isl.r / 4600 * mw, isl.r / 5900 * mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = isl.volcano ? "#7a5c48" : "#35b558"; ctx.fill();
  }
  ctx.fillStyle = "#334155";
  ctx.fillRect(px(world.runway.x) - 3, pz(world.runway.z) - 13, 6, 26);
  // Cargo target and ring line on the chart.
  ctx.beginPath(); ctx.arc(px(world.dropZone.x), pz(world.dropZone.z), 6, 0, Math.PI * 2);
  ctx.fillStyle = "#ff2d55"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.strokeStyle = "rgba(255,209,102,.65)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath();
  world.rings.forEach((ring, i) => i ? ctx.lineTo(px(ring.x), pz(ring.z)) : ctx.moveTo(px(ring.x), pz(ring.z)));
  ctx.stroke(); ctx.setLineDash([]);
  world.rings.forEach(ring => {
    ctx.beginPath(); ctx.arc(px(ring.x), pz(ring.z), 5.5, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = ring.done ? "#2ee66b" : "#ffb703"; ctx.stroke();
  });
  // Plane marker rotated to its true heading on the chart.
  ctx.save(); ctx.translate(px(plane.x), pz(plane.z)); ctx.rotate(plane.heading);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath();
  ctx.fillStyle = "#ff2d55"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cxm, cym, rad - 1, 0, Math.PI * 2);
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(125,211,252,.8)"; ctx.stroke();
  ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
  ctx.fillText("N", cxm, y + 18);
}

function drawGuideArrow(ctx, W, H, world, plane, compact) {
  if (plane.state !== "flying") return;
  const next = world.rings.find(r => !r.done);
  const target = next || world.runway;
  let diff = Math.atan2(target.x - plane.x, target.z - plane.z) - plane.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) < 0.14) return; // lined up: the ring itself is the guide
  // An arrow at the top of the frame pointing the way to turn, so a missed
  // ring is a turn back, never a lost pilot.
  const cx = W / 2, cy = compact ? 104 : 198, r = compact ? 17 : 22;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(diff);
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, r * 0.75); ctx.lineTo(0, r * 0.32); ctx.lineTo(-r * 0.72, r * 0.75);
  ctx.closePath();
  ctx.fillStyle = "#ffb703"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(90,50,0,.8)"; ctx.stroke();
  ctx.restore();
  ctx.font = `800 ${compact ? 12 : 14}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.fillText(next ? `Ring ${plane.rings + 1}` : "Runway", cx, cy + r + 16);
}

function drawReadyCard(ctx, W, H, compact, t) {
  const w = Math.min(560, W - 32), h = compact ? 168 : 216;
  const x = (W - w) / 2, y = H * (compact ? 0.3 : 0.3);
  panel(ctx, x, y, w, h, 24);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
  ctx.font = `900 ${compact ? 27 : 38}px system-ui, sans-serif`;
  ctx.fillText("✈ SRIKANDI SKIES", W / 2, y + (compact ? 42 : 56));
  ctx.fillStyle = "#ffffff"; ctx.font = `700 ${compact ? 15 : 19}px system-ui, sans-serif`;
  ctx.fillText("Tembus 8 ring emas (+500), antar cargo (+900),", W / 2, y + (compact ? 72 : 94));
  ctx.fillText("lalu mendarat di Runway 09.", W / 2, y + (compact ? 94 : 120));
  ctx.fillStyle = "#bae6fd"; ctx.font = `700 ${compact ? 13 : 16}px system-ui, sans-serif`;
  ctx.fillText(compact ? "Seret jari untuk belok & naik/turun · tombol Gas/Boost/Cargo"
                       : "Drag or WASD to steer · E/Q throttle · SPACE boost · F cargo", W / 2, y + (compact ? 118 : 150));
  if (Math.sin(t * 4) > -0.25) {
    ctx.fillStyle = "#2ee66b"; ctx.font = `900 ${compact ? 19 : 24}px system-ui, sans-serif`;
    ctx.fillText(compact ? "▶ SENTUH / SERET UNTUK TERBANG" : "▶ PRESS A KEY OR DRAG TO FLY", W / 2, y + h - 22);
  }
}

function drawEndCard(ctx, W, H, plane) {
  const titles = { landed: "🛬 PERFECT LANDING!", crashed: "💥 CRASHED", ditched: "🌊 DITCHED AT SEA" };
  const w = Math.min(640, W - 32), u = w / 640;
  panel(ctx, W / 2 - w / 2, H * 0.24, w, 238 * u + 20, 24);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
  ctx.font = `900 ${Math.round(44 * u)}px system-ui, sans-serif`;
  ctx.fillText(titles[plane.state] || plane.state, W / 2, H * 0.24 + 70 * u + 8);
  ctx.fillStyle = "#ffffff"; ctx.font = `800 ${Math.round(27 * u)}px system-ui, sans-serif`;
  ctx.fillText(`Score ${plane.score.toLocaleString()} · Rings ${plane.rings}/8 · Coins ${plane.coins}`, W / 2, H * 0.24 + 122 * u + 8);
  ctx.font = `700 ${Math.round(21 * u)}px system-ui, sans-serif`; ctx.fillStyle = "#bae6fd";
  ctx.fillText(`Cargo ${plane.cargo} · Fuel ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}% · Time ${Math.round(plane.time)}s`, W / 2, H * 0.24 + 160 * u + 8);
  ctx.fillStyle = "#ffd166"; ctx.font = `900 ${Math.round(24 * u)}px system-ui, sans-serif`;
  ctx.fillText("Press R / tap ↻ Ulang to fly again", W / 2, H * 0.24 + 204 * u + 8);
}
