// Painted scene: sky and water that follow the day, the dock and angler,
// and every fish drawn from its species colours and pattern. Canvas only,
// no image files. The DOM HUD sits on top of this.

export const W = 1280;
export const H = 720;
export const WATER_Y = 302;
export const DOCK_X = 268;

const SKY_KEYS = [
  // dayT, skyTop, skyMid, skyLow, waterTop, waterDeep, sunColour
  [0.00, '#2c3e63', '#7d6a8f', '#e8a37c', '#3d6e7e', '#17394a', '#ffb37c'],
  [0.18, '#5f9fd6', '#a8d0e8', '#f6e3bb', '#4f96a8', '#1d4e63', '#ffd98a'],
  [0.45, '#4f9fd8', '#9fd2ee', '#eaf6fb', '#3f9db4', '#17536e', '#fff3c4'],
  [0.62, '#5b7fc0', '#c98d7a', '#f7b267', '#3d7d94', '#173f57', '#ff9e5e'],
  [0.80, '#1c2748', '#3c4470', '#8a5f7d', '#27566e', '#0f2c40', '#f4ead0'],
  [1.00, '#141d38', '#2c3558', '#4c4668', '#1e455c', '#0b2436', '#f4ead0'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && dayT > SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (dayT - a[0]) / (b[0] - a[0])));
  return {
    skyTop: mix(a[1], b[1], t), skyMid: mix(a[2], b[2], t), skyLow: mix(a[3], b[3], t),
    waterTop: mix(a[4], b[4], t), waterDeep: mix(a[5], b[5], t), sun: mix(a[6], b[6], t),
    night: dayT > 0.78 ? Math.min(1, (dayT - 0.78) / 0.12) : 0,
  };
}

// One fish, side on, facing `dir` (1 right, -1 left). Length in pixels.
export function drawFish(ctx, sp, x, y, len, dir, flop = 0, alpha = 1) {
  const hgt = len * (sp.pattern === 'eel' ? 0.2 : 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (sp.pattern === 'glow') { ctx.shadowColor = '#bcd2ff'; ctx.shadowBlur = 26; }
  const wag = Math.sin(flop) * len * 0.06;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.75 + wag, -len * 0.78, -hgt * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.62, wag * 0.4, -len * 0.78, hgt * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.75 + wag, -len * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.58, -len * 0.1, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.44, -hgt * 0.34, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.44, hgt * 0.34, -len * 0.1, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.58, len * 0.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -hgt * 0.46);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.95, -len * 0.3, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.34, len * 0.12, -hgt * 0.46);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.24, len * 0.13, hgt * 0.16, 0.7 + Math.sin(flop * 1.3) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // patterns, clipped to the body silhouette roughly by an ellipse
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.47, hgt * 0.5, 0, 0, Math.PI * 2);
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(30,50,30,0.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect(len * (0.3 - i * 0.17), -hgt / 2, len * 0.07, hgt);
  } else if (sp.pattern === 'spots' || sp.pattern === 'glow') {
    ctx.fillStyle = sp.pattern === 'glow' ? 'rgba(255,255,255,0.85)' : 'rgba(40,30,20,0.4)';
    const spots = [[0.3, -0.15], [0.12, 0.12], [-0.05, -0.2], [-0.2, 0.08], [0.2, 0.28], [-0.32, -0.1]];
    for (const [sx, sy] of spots) {
      ctx.beginPath(); ctx.arc(len * sx, hgt * sy, len * 0.045, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = sp.fin;
    for (const [sx, sy, r] of [[0.22, -0.18, 0.16], [-0.14, 0.14, 0.2], [-0.34, -0.16, 0.12]]) {
      ctx.beginPath(); ctx.ellipse(len * sx, hgt * sy, len * r, hgt * r * 1.4, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(240,246,250,0.55)'; ctx.lineWidth = Math.max(1.5, len * 0.02);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(len * (0.34 - i * 0.14), -hgt * 0.42);
      ctx.lineTo(len * (0.3 - i * 0.14), hgt * 0.42);
      ctx.stroke();
    }
  } else if (sp.pattern === 'crown') {
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    for (let i = 0; i < 4; i++) {
      const cx = len * (0.34 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(cx - len * 0.04, -hgt * 0.44);
      ctx.lineTo(cx, -hgt * 0.78);
      ctx.lineTo(cx + len * 0.04, -hgt * 0.44);
      ctx.fill();
    }
  }
  ctx.restore();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.5, len * 0.018); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, hgt * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.66, hgt * 0.34 * s, len * 0.58, hgt * 0.62 * s);
      ctx.stroke();
    }
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.4, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, len * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, len * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.08, len * 0.05, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function pine(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - s * 0.04, y - s * 0.22, s * 0.08, s * 0.22);
  for (let i = 0; i < 3; i++) {
    const wdt = s * (0.62 - i * 0.15), top = y - s * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, top);
    ctx.lineTo(x + wdt / 2, top);
    ctx.lineTo(x, top - s * 0.34);
    ctx.fill();
  }
}

export function drawScene(ctx, G) {
  const pal = palette(G.dayT);
  const t = G.time;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(0.62, pal.skyMid); sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // stars
  if (pal.night > 0.05) {
    ctx.fillStyle = `rgba(255,255,240,${0.85 * pal.night})`;
    for (const [sx, sy, r] of G.stars) {
      ctx.globalAlpha = pal.night * (0.5 + 0.5 * Math.sin(t * 1.7 + sx));
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon on an arc
  const arc = Math.PI * (0.08 + G.dayT * 0.84);
  const sunX = W * 0.5 - Math.cos(arc) * W * 0.42;
  const sunY = WATER_Y - Math.sin(arc) * 215 - 12;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, 'rgba(255,214,150,0.32)'); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, pal.night > 0.5 ? 24 : 30, 0, Math.PI * 2); ctx.fill();
  if (pal.night > 0.5) {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sunX + 11, sunY - 6, 20, 0, Math.PI * 2); ctx.fill();
  }
  // clouds
  ctx.fillStyle = pal.night > 0.5 ? 'rgba(40,48,80,0.75)' : 'rgba(255,252,246,0.82)';
  for (const c of G.clouds) {
    const cx = ((c.x + t * c.v) % (W + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * c.s, c.y + oy * c.s, r * c.s * 1.5, r * c.s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // far mountains + shore pines
  ctx.fillStyle = pal.night > 0.4 ? '#232e4e' : '#6d8aa8';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const peaks = [[0, 210], [150, 128], [300, 196], [470, 104], [640, 188], [810, 122], [980, 200], [1130, 138], [1280, 196]];
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.lineTo(W, WATER_Y); ctx.fill();
  ctx.fillStyle = pal.night > 0.4 ? '#1a2b33' : '#3d6b57';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(320, WATER_Y - 46, 660, WATER_Y - 18);
  ctx.quadraticCurveTo(1020, WATER_Y - 52, W, WATER_Y - 24);
  ctx.lineTo(W, WATER_Y); ctx.fill();
  for (const [px, ps] of G.pines) pine(ctx, px, WATER_Y - 14 - (px % 23), ps, pal.night > 0.4 ? '#12242b' : '#2c5545');
  // water body
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, pal.waterTop); water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 6 + i * 8.6;
    const spread = 26 + i * 3.4;
    const gx = sunX + Math.sin(i * 12.9898 + Math.floor(t * 2.2)) * spread;
    ctx.globalAlpha = 0.2 * (1 - i / 52);
    ctx.fillRect(gx - 13 - i * 0.3, gy, 26 + i * 0.6, 2.4);
  }
  ctx.globalAlpha = 1;
  // light rays underwater
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, H - WATER_Y); ctx.clip();
  ctx.fillStyle = 'rgba(255,246,205,0.07)';
  for (let i = 0; i < 6; i++) {
    const rx = 380 + i * 155 + Math.sin(t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y); ctx.lineTo(rx + 44, WATER_Y);
    ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 40, H);
    ctx.fill();
  }
  // lake bed, rocks, weeds
  ctx.fillStyle = pal.night > 0.4 ? '#14303c' : '#2e5d63';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(420, H - 74, 820, H - 46);
  ctx.quadraticCurveTo(1120, H - 70, W, H - 40);
  ctx.lineTo(W, H); ctx.fill();
  for (const [rx, ry, rs] of G.rocks) {
    ctx.fillStyle = pal.night > 0.4 ? '#1d3d47' : '#47707a';
    ctx.beginPath(); ctx.ellipse(rx, ry, rs, rs * 0.55, 0, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = pal.night > 0.4 ? '#1e4d43' : '#3f8a6a';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [wx, wh] of G.weeds) {
    ctx.beginPath();
    ctx.moveTo(wx, H - 34);
    ctx.quadraticCurveTo(wx + Math.sin(t * 1.3 + wx) * 13, H - 34 - wh * 0.6, wx + Math.sin(t + wx) * 20, H - 34 - wh);
    ctx.stroke();
  }
  // ambient fish
  for (const f of G.ambient) {
    drawFish(ctx, f.sp, f.x, f.y + Math.sin(t * 1.6 + f.phase) * 5, f.len, f.dir, t * 6 + f.phase, 0.82);
  }
  ctx.restore();
  // surface line + ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.045 + t * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (const r of G.ripples) {
    if (r.age < 0) continue;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 - r.age * 0.5)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 3, 8 + r.age * 64, 2.5 + r.age * 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawDockAndAngler(ctx, G, pal);
  // line, bobber, hooked fish
  if (G.lineTo) {
    const tip = G.rodTip;
    const end = G.lineTo;
    const sag = G.mode === 'fight' ? 6 : 42;
    ctx.strokeStyle = G.mode === 'fight' && G.fight && G.fight.tension > 0.8
      ? 'rgba(255,120,90,0.95)' : 'rgba(250,250,240,0.85)';
    ctx.lineWidth = G.mode === 'fight' ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  }
  if (G.bobber && G.mode !== 'fight') {
    const b = G.bobber;
    ctx.fillStyle = '#e84c3d';
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fdf6e8';
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#22303c';
    ctx.fillRect(b.x - 1.6, b.y - 15, 3.2, 8);
    // hook + bait below the surface while waiting
    if (G.mode === 'waiting' || G.mode === 'bite') {
      const hy = b.y + 64 + Math.sin(t * 2) * 4;
      ctx.strokeStyle = 'rgba(250,250,240,0.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(b.x, b.y + 6); ctx.lineTo(b.x, hy); ctx.stroke();
      ctx.font = '19px serif'; ctx.textAlign = 'center';
      ctx.fillText(G.baitIcon, b.x + 3, hy + 7);
    }
  }
  if (G.mode === 'fight' && G.hooked) {
    const h = G.hooked;
    drawFish(ctx, h.sp, h.x, h.y, h.len, h.dir, t * 13, 1);
    if (h.y < WATER_Y + 26) { // leaping clear of the surface
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 9; i++) {
        const px = h.x + Math.sin(i * 2.4 + t * 9) * h.len * 0.42;
        const py = WATER_Y + 4 - Math.abs(Math.cos(i * 1.7 + t * 7)) * 26;
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // particles (splash droplets, sparkles)
  for (const p of G.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // bite shout
  if (G.mode === 'bite' && G.bobber) {
    const pulse = 1 + Math.sin(t * 16) * 0.14;
    ctx.save();
    ctx.translate(G.bobber.x, WATER_Y - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffcf3f';
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a2d12';
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}

function drawDockAndAngler(ctx, G, pal) {
  const t = G.time;
  // pier planks + posts
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(-10, WATER_Y - 14, DOCK_X + 46, 15);
  ctx.fillStyle = '#7d5736';
  for (let x = 6; x < DOCK_X + 30; x += 34) ctx.fillRect(x, WATER_Y - 14, 28, 5);
  ctx.fillStyle = '#54381f';
  for (const px of [36, 150, DOCK_X + 18]) ctx.fillRect(px, WATER_Y - 6, 15, 128);
  // lantern posts along the pier
  for (const lx of [58, DOCK_X + 22]) {
    ctx.fillStyle = '#3d2c1c';
    ctx.fillRect(lx - 3, WATER_Y - 96, 6, 84);
    const lit = G.dayT > 0.55 || G.dayT < 0.14;
    if (lit) {
      const glow = ctx.createRadialGradient(lx, WATER_Y - 106, 3, lx, WATER_Y - 106, 74);
      glow.addColorStop(0, 'rgba(255,196,96,0.85)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 78, WATER_Y - 184, 156, 156);
    }
    ctx.fillStyle = lit ? '#ffcf7d' : '#c8b490';
    ctx.beginPath(); ctx.arc(lx, WATER_Y - 106, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(lx, WATER_Y - 106, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx - 11, WATER_Y - 106); ctx.lineTo(lx + 11, WATER_Y - 106); ctx.stroke();
  }
  // reeds at the pier foot
  ctx.strokeStyle = pal.night > 0.4 ? '#1e4d43' : '#4c9464';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const rx = 316 + i * 13;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y + 26);
    ctx.quadraticCurveTo(rx + Math.sin(t * 1.4 + i) * 7, WATER_Y - 26, rx + Math.sin(t + i * 2) * 11, WATER_Y - 52 - (i % 3) * 13);
    ctx.stroke();
  }
  // bucket + tackle box
  ctx.fillStyle = '#b8552f';
  ctx.beginPath();
  ctx.moveTo(120, WATER_Y - 44); ctx.lineTo(158, WATER_Y - 44);
  ctx.lineTo(152, WATER_Y - 14); ctx.lineTo(126, WATER_Y - 14);
  ctx.fill();
  ctx.fillStyle = '#8e3f20'; ctx.fillRect(118, WATER_Y - 48, 42, 7);
  if (G.bucketFish > 0) {
    ctx.font = '17px serif'; ctx.textAlign = 'center';
    ctx.fillText('🐟', 139, WATER_Y - 46);
  }
  ctx.fillStyle = '#38618c';
  ctx.fillRect(66, WATER_Y - 36, 40, 22);
  ctx.fillStyle = '#2a4c70'; ctx.fillRect(66, WATER_Y - 40, 40, 7);
  // angler: seated silhouette with hat, rod bends with power / tension
  const ax = DOCK_X - 52, ay = WATER_Y - 14;
  const bend = G.rodBend; // -1 back-cast .. 1 full fight bend
  ctx.strokeStyle = '#26313d'; ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 4); ctx.lineTo(ax + 34, ay - 2); ctx.stroke(); // legs along pier
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 6); ctx.quadraticCurveTo(ax - 8, ay - 52, ax + 4, ay - 74); ctx.stroke(); // torso
  ctx.fillStyle = '#26313d';
  ctx.beginPath(); ctx.arc(ax + 8, ay - 88, 14, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#c98d3d';
  ctx.beginPath(); ctx.ellipse(ax + 8, ay - 97, 25, 6, -0.08, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(ax + 8, ay - 103, 13, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e2603f';
  ctx.fillRect(ax - 12, ay - 76, 26, 9); // scarf
  // arms to the rod grip
  const grip = { x: ax + 34, y: ay - 58 };
  ctx.strokeStyle = '#26313d'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 68); ctx.quadraticCurveTo(ax + 24, ay - 62, grip.x, grip.y); ctx.stroke();
  // rod: a bending quadratic to the tip
  const tipX = grip.x + 168 - Math.abs(bend) * 34;
  const tipY = grip.y - 118 + bend * 62;
  const midX = grip.x + 92, midY = grip.y - 92 + bend * 30;
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 9);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#d9b25f';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 8, 7, 0, Math.PI * 2); ctx.fill(); // reel
  G.rodTip = { x: tipX, y: tipY };
  // cat companion watching the bobber
  const cx = ax - 58, cy = ay;
  ctx.fillStyle = '#33302e';
  ctx.beginPath(); ctx.ellipse(cx, cy - 13, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 16, cy - 26, 10, 0, Math.PI * 2); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + 16 + s * 8 - 4, cy - 33);
    ctx.lineTo(cx + 16 + s * 8, cy - 43);
    ctx.lineTo(cx + 16 + s * 8 + 5, cy - 32);
    ctx.fill();
  }
  ctx.strokeStyle = '#33302e'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy - 12);
  ctx.quadraticCurveTo(cx - 34, cy - 26, cx - 30 + Math.sin(t * 2.2) * 5, cy - 42);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(cx + 20, cy - 27, 1.9, 0, Math.PI * 2); ctx.fill();
}
