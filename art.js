// 用程式畫的圖：小兵、地面、裝飾、光球等。武將圖在 assets/
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const INK = '#2f1d14';

function whiteOf(src, w = src.width, h = src.height, x = 0, y = 0) {   // 受擊閃白用的剪影
  const c = mk(w, h), g = c.getContext('2d');
  g.drawImage(src, x, y, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  return c;
}

function drawSoldier(g, t, f, C) {   // 原點＝腳底中央，面向左，高約 48
  const sw = [0, 4, 0, -4][f], bob = f % 2 ? -1.5 : 0;
  const P = {
    grunt: { cloth: C.cloth, dark: '#5c3d22', hat: C.hat }, spear: { cloth: '#b8472f', dark: '#7c2a1d', hat: C.hat },
    archer: { cloth: '#5f7f4a', dark: '#3d5630', hat: C.hat }, rider: { cloth: '#8c3b5f', dark: '#5d223d', hat: C.hat },
    shield: { cloth: '#56657a', dark: '#37424f', hat: '#c9ced6' },
  }[t];
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2.4;
  const fs = c => { g.fillStyle = c; g.fill(); g.stroke(); };
  const rr = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(c); };
  const ln = (c, w, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = INK; g.lineWidth = w + 3; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.4; };
  g.save();
  if (t === 'rider') {
    for (const [x, s] of [[-11, sw], [-7, -sw], [9, sw], [13, -sw]]) rr(x - 2.5 + s, -14, 5, 14, 2, '#6b4226');
    g.beginPath(); g.moveTo(15, -24); g.quadraticCurveTo(25, -22, 22, -8); g.lineWidth = 6; g.stroke(); g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(1, -19, 18, 9.5, 0, 0, 7); fs('#8a5833');
    g.beginPath(); g.moveTo(-10, -24); g.lineTo(-16, -39); g.lineTo(-22, -37); g.lineTo(-31, -28); g.lineTo(-28, -23); g.lineTo(-20, -25); g.lineTo(-14, -13); g.closePath(); fs('#8a5833');
    g.beginPath(); g.moveTo(-15, -40); g.lineTo(-7, -24); g.lineWidth = 5; g.stroke(); g.lineWidth = 2.4;
    g.fillStyle = INK; g.beginPath(); g.arc(-22, -32, 1.5, 0, 7); g.fill();
    rr(-5, -31, 14, 8, 3, '#c9402c'); g.translate(3, -20); g.scale(.82, .82);
  } else {
    rr(-8 + sw, -10, 6.5, 10, 2.5, P.dark); rr(1.5 - sw, -10, 6.5, 10, 2.5, P.dark);
  }
  g.translate(0, bob);
  if (t === 'archer') { rr(6, -31, 6, 15, 2, '#7a4a26'); ln('#e8e0c8', 1, 8, -31, 9, -36); }
  g.beginPath(); g.moveTo(-8, -24); g.lineTo(8, -24); g.lineTo(11, -7); g.lineTo(-11, -7); g.closePath(); fs(P.cloth);
  g.fillStyle = P.dark; g.fillRect(-9.6, -15, 19.4, 3.4);
  if (t === 'shield') { g.fillStyle = '#7f8ea3'; g.fillRect(-6, -23, 12, 6); }
  // 頭
  g.beginPath(); g.arc(-1, -33, 12.5, 0, 7); fs('#f0bf93');
  g.beginPath(); g.arc(-1, -33, 12.5, Math.PI * 1.03, Math.PI * 1.97); g.quadraticCurveTo(-1, -33, -13.5, -34); g.closePath(); fs(P.hat);
  if (t === 'shield') { rr(-3, -51, 4, 7, 2, '#c9402c'); }
  else { g.beginPath(); g.moveTo(9, -38); g.quadraticCurveTo(20, -42, 21, -33 + sw / 2); g.quadraticCurveTo(14, -35, 10, -33); g.closePath(); fs(P.hat); }
  g.fillStyle = INK; g.beginPath(); g.ellipse(-8.5, -29.5, 1.7, 2.3, 0, 0, 7); g.ellipse(-1, -29.5, 1.7, 2.3, 0, 0, 7); g.fill();
  g.lineWidth = 1.8; g.beginPath(); g.moveTo(-11.5, -34); g.lineTo(-6.5, -32.3); g.moveTo(2, -34); g.lineTo(-3, -32.3); g.moveTo(-6.5, -24.5); g.lineTo(-3, -24.5); g.stroke(); g.lineWidth = 2.4;
  // 武器
  const hand = (x, y) => { g.beginPath(); g.arc(x, y, 3.4, 0, 7); fs('#f0bf93'); };
  if (t === 'grunt') { g.beginPath(); g.moveTo(-12, -16); g.lineTo(-17, -35); g.quadraticCurveTo(-24, -28, -16, -15); g.closePath(); fs('#dfe5ea'); hand(-12, -15); }
  if (t === 'spear' || t === 'rider') { ln('#9b6a3a', 2.4, 8, -8, -24, -27); g.beginPath(); g.moveTo(-34, -33); g.lineTo(-23, -30); g.lineTo(-26, -24); g.closePath(); fs('#e6ebef'); g.beginPath(); g.arc(-22, -26, 2.8, 0, 7); fs('#d9563e'); hand(-9, -18); }
  if (t === 'archer') { g.beginPath(); g.arc(-10, -18, 13, Math.PI * .62, Math.PI * 1.38); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#a8703b'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = '#f4ecd8'; g.lineWidth = 1; g.beginPath(); g.moveTo(-14, -30); g.lineTo(-14, -6); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.4; hand(-19, -18); }
  if (t === 'shield') { g.beginPath(); g.roundRect(-22, -27, 15, 23, 5); fs('#8d2f25'); g.beginPath(); g.arc(-14.5, -15.5, 3.8, 0, 7); fs('#d1a039'); }
  g.restore();
}

function drawWolf(g, t, f) {   // 原點＝腳底中央，面向左
  const sw = [0, 4, 0, -4][f], bob = f % 2 ? -1.5 : 0; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2.4;
  const fs = c => { g.fillStyle = c; g.fill(); g.stroke(); }, dot = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); }, leg = (x, c) => { g.beginPath(); g.roundRect(x - 2.5, -12, 5.5, 12, 2.5); fs(c); };
  const P = (c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += p[i] === 'q' ? 5 : 2) p[i] === 'q' ? g.quadraticCurveTo(p[i + 1], p[i + 2], p[i + 3], p[i + 4]) : g.lineTo(p[i], p[i + 1]); g.closePath(); fs(c); };
  leg(8 - sw, '#4d5570'); leg(-8 + sw, '#4d5570'); P('#6b7590', 13, -20, 'q', 26, -22, 29, -36 + sw / 2, 'q', 33, -20, 14, -13);
  g.translate(0, bob); g.beginPath(); g.ellipse(2, -18, 16, 9, -.05, 0, 7); fs('#6b7590'); dot(3, -13.5, 10, 3.4, '#c9d0de'); P('#4d5570', -6, -29, -1, -34, 2, -28, 7, -31, 8, -25, 13, -26, 10, -20, -4, -20);
  g.translate(0, -bob); leg(12 + sw, '#7f8aa6'); leg(-4 - sw, '#7f8aa6'); g.translate(0, bob); P('#6b7590', -5, -37, -3, -49, -12, -41); P('#7f8aa6', -16, -39, -17, -50, -23, -39);
  g.beginPath(); g.ellipse(-13, -31, 11.5, 10.5, 0, 0, 7); fs('#7f8aa6'); P('#dfe4ee', -18, -32, 'q', -30, -31, -31, -26, 'q', -28, -20, -15, -22); dot(-30, -28, 2.6, 2.2, INK); P('#fff', -26, -22.5, -24.5, -18, -22.5, -22.5);
  dot(-16, -33, 2.8, 2.2, '#ffd34d'); dot(-16.6, -33, 1.2, 1.9, INK); g.beginPath(); g.moveTo(-20, -37.5); g.lineTo(-13, -35.5); g.lineWidth = 2; g.stroke(); g.restore();
}

function drawToad(g, t, f) {   // 同上，毒蛙
  const h = f % 2 ? -5 : 0; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2.4;
  const dot = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); }, E = (...p) => { dot(...p); g.stroke(); };
  E(13, -5, 9, 5, '#3f7a3a'); E(-12, -3, 7, 3.2, '#5aa04a'); g.translate(0, h);
  E(2, -17, 19, 15, '#5aa04a'); dot(-3, -10, 13, 7, '#e6e8a0'); for (const [x, y, r] of [[12, -25, 3], [17, -17, 2.4], [6, -29, 2.2]]) dot(x, y, r, r, '#8f3fb0');
  for (const [x, y] of [[-12, -32], [2, -34]]) { E(x, y, 6.5, 6.5, '#5aa04a'); dot(x - .6, y - .5, 4, 4, '#ffe27a'); dot(x - 1.6, y - .5, 1.6, 3, INK); }
  g.beginPath(); g.moveTo(-18, -18); g.quadraticCurveTo(-8, -11, 8, -19); g.stroke(); g.beginPath(); g.moveTo(-13, -15.2); g.lineTo(-12, -8); g.lineTo(-8, -8); g.lineTo(-7, -14.4); g.closePath(); g.fillStyle = '#b05fd0'; g.fill(); g.stroke();
  g.restore();
}

function drawBoar(g, t, f) {   // 同上，山豬
  const sw = [0, 4, 0, -4][f], bob = f % 2 ? -1.5 : 0; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2.4;
  const fs = c => { g.fillStyle = c; g.fill(); g.stroke(); }, leg = (x, c) => { g.beginPath(); g.roundRect(x - 3, -10, 6.5, 10, 2.5); fs(c); }, dot = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); }, E = (...p) => { dot(...p); g.stroke(); };
  const P = (c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += p[i] === 'q' ? 5 : 2) p[i] === 'q' ? g.quadraticCurveTo(p[i + 1], p[i + 2], p[i + 3], p[i + 4]) : g.lineTo(p[i], p[i + 1]); g.closePath(); fs(c); };
  leg(12 - sw, '#4a2c1c'); leg(-7 + sw, '#4a2c1c'); g.translate(0, bob); g.beginPath(); g.moveTo(21, -26); g.quadraticCurveTo(29, -32, 25, -22); g.stroke();
  P('#3a2115', -12, -38, -7, -45, -3, -40, 2, -46, 6, -40, 11, -43, 14, -36, 18, -36, 18, -28, -10, -30); E(3, -21, 20, 14.5, '#8a5535'); dot(5, -13, 13, 4.5, '#a9714a');
  g.translate(0, -bob); leg(15 + sw, '#5f3a24'); leg(-2 - sw, '#5f3a24'); g.translate(0, bob);
  P('#8a5535', -8, -34, -6, -44, -15, -37); E(-14, -23, 13, 12.5, '#9c6340'); E(-25, -19, 6, 7, '#e0a08a'); dot(-27, -20.5, 1.2, 1.9, INK); dot(-23.2, -20.5, 1.2, 1.9, INK);
  P('#fff6df', -20, -13, 'q', -29, -10, -30, -20, 'q', -25, -15, -18, -17); dot(-15, -26, 2.2, 2.5, INK); dot(-15.8, -27, .8, .8, '#fff'); g.beginPath(); g.moveTo(-20, -31.5); g.lineTo(-12, -29); g.stroke();
  g.beginPath(); g.roundRect(-4, -36, 11, 6, 2.5); fs('#c9402c'); g.restore();
}

// 同上，蝙蝠、毒蜂、鐵甲龜（第 5 格是縮殼）、毒蜘蛛、巫師、殭屍、炸彈兵、骷髏兵、史萊姆
function drawMob(g, t, f) {
  const sw = [0, 4, 0, -4][f], bob = f % 2 ? -1.5 : 0;
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2.4;
  const fs = c => { g.fillStyle = c; g.fill(); g.stroke(); };
  const P = (c, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += p[i] === 'q' ? 5 : 2) p[i] === 'q' ? g.quadraticCurveTo(p[i + 1], p[i + 2], p[i + 3], p[i + 4]) : g.lineTo(p[i], p[i + 1]); g.closePath(); fs(c); };
  const E = (x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); fs(c); };
  const dot = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const RR = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(c); };
  const L = (w, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.stroke(); g.lineWidth = 2.4; };
  g.save();
  if (t === 'bat') {
    const w = [-14, -2, 8, -2][f]; g.translate(0, -22 + [0, -2, -4, -2][f]);
    for (const s of [-1, 1]) P('#6b3f94', s * 7, -8, 'q', s * 18, -20 + w, s * 33, -12 + w, 'q', s * 28, -6 + w * .6, s * 27, 2 + w * .4, 'q', s * 21, -4 + w * .4, s * 17, 5 + w * .2, 'q', s * 12, -1, s * 6, 4);
    P('#4b2a6b', -9, -14, -10, -25, -2, -18); P('#4b2a6b', 9, -14, 10, -25, 2, -18); E(0, -7, 11.5, 11, '#4b2a6b'); dot(0, -1.5, 6, 4, '#8a63b0');
    dot(-5.5, -9, 3.1, 3.4, '#ff5a4a'); dot(3.5, -9, 3.1, 3.4, '#ff5a4a'); dot(-6, -8.6, 1.3, 1.6, INK); dot(3, -8.6, 1.3, 1.6, INK); L(2, -9.5, -14, -3, -11.5); L(2, 7.5, -14, 1.5, -11.5);
    P('#fff', -4, -3, -2.8, 2, -1.4, -3); P('#fff', .4, -3, 1.6, 2, 3, -3);
  } else if (t === 'bee') {
    g.translate(0, -20 + [0, -3, -5, -2][f]); const w = f % 2 ? 1 : .55;
    P('#2f1d14', 15, -3, 24, 1, 15, 4); E(4, 0, 14, 10, '#ffc93a'); g.save(); g.beginPath(); g.ellipse(4, 0, 13, 9, 0, 0, 7); g.clip(); g.fillStyle = INK; g.fillRect(2, -12, 5, 24); g.fillRect(11, -12, 4, 24); g.restore();
    g.globalAlpha = .85; E(3, -14, 6, 12 * w, '#dff3ff', .35); E(10, -13, 5, 10 * w, '#dff3ff', .7); g.globalAlpha = 1;
    E(-10, -2, 9.5, 9, '#ffd968'); L(2, -13, -10, -17, -18); L(2, -8, -11, -9, -19); dot(-17, -18, 2, 2, INK); dot(-9, -19, 2, 2, INK); dot(-13, -2, 2.3, 3.2, INK); dot(-13.7, -3.2, .9, .9, '#fff'); L(2, -17, -8, -10, -6);
  } else if (t === 'shell') {
    if (f === 4) { E(1, -14, 20, 15, '#6f7f8c'); dot(1, -3, 17, 3.5, '#3f4a55'); dot(-13, -7, 5, 3.5, INK); dot(-15, -7.5, 1.4, 1.6, '#ffe27a'); dot(-11, -7.5, 1.4, 1.6, '#ffe27a'); }
    else { RR(9 - sw, -10, 7, 10, 3, '#5f9a5a'); RR(-10 + sw, -10, 7, 10, 3, '#5f9a5a'); P('#5f9a5a', 18, -9, 27, -6, 18, -5); E(-19, -15 + bob, 9.5, 9, '#7cb86a'); dot(-22.5, -17 + bob, 2, 2.8, INK); dot(-23.2, -18 + bob, .8, .8, '#fff'); L(2, -27, -21 + bob, -20, -20 + bob); L(2, -26, -11 + bob, -21, -11 + bob); g.translate(0, bob); P('#6f7f8c', -14, -10, 'q', -14, -34, 3, -34, 'q', 20, -34, 21, -10); RR(-15, -12, 37, 5, 2.5, '#a9b6c0'); }
    P('#a9b6c0', -2, -28, 8, -28, 12, -21, 8, -14, -2, -14, -6, -21); for (const [x, y] of [[-9, -20], [16, -20]]) dot(x, y, 1.8, 1.8, '#dfe7ee');
  } else if (t === 'spider') {
    const q = f % 2 ? 2 : -2; g.lineWidth = 5; for (const pass of [0, 1]) { g.strokeStyle = pass ? '#7a4a9a' : INK; g.lineWidth = pass ? 2.2 : 5.5; for (const [i, d] of [[-1, 1], [-.4, -1], [.4, 1], [1, -1]]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(2 + i * 5, -14); g.lineTo(2 + i * 12 + k * 8, -28 + d * q * k); g.lineTo(2 + i * 16 + k * 11, d * q * k * .4 - 1); g.stroke(); } } g.strokeStyle = INK; g.lineWidth = 2.4;
    E(8, -19, 14, 12.5, '#6a3f8a'); P('#ff7a5a', 5, -26, 13, -26, 7, -14, 13, -14); E(-10, -15, 10, 9, '#8a5ab0');
    for (const [x, y, r] of [[-14.5, -16, 3], [-7, -17, 3], [-12, -21, 1.7], [-8, -22, 1.5]]) { dot(x, y, r, r, '#fff'); dot(x - .7, y, r * .55, r * .65, INK); } P('#fff', -15, -9, -13.500, -3.5, -12, -8.5); P('#fff', -9, -8.5, -7.5, -3.500, -6, -9);
  } else if (t === 'shaman') {
    g.translate(0, bob); L(5, 0, -4, 0, 0); P('#3f6b4a', -11, -26, 10, -26, 15, 0, -15, 0); P('#e2c46a', -14, -5, 14.300, -5, 15, 0, -15, 0); E(-1, -31, 12, 11.5, '#cfe0a8');
    P('#2f4f3a', -15, -35, 'q', -4, -40, 13, -35, 'q', 14, -52, 1, -58, 'q', -8, -52, -15, -35); for (const [x, y, a] of [[-6, -43, -.4], [1, -46, 0], [8, -43, .4]]) E(x, y, 2.4, 6, '#ff9a4a', a);
    dot(-7.5, -30, 2, 2.8, INK); dot(0, -30, 2, 2.8, INK); P('#fff', -7, -25, -1, -25, -4, -21.5); dot(-11, -26, 2.2, 1.3, '#e08a7a'); dot(4, -26, 2.2, 1.3, '#e08a7a');
    L(5.5, -18, 0, -18, -38); g.strokeStyle = '#a8703b'; L(2.4, -18, 0, -18, -38); g.strokeStyle = INK; E(-18, -42, 6.5, 6.5, '#7dff9a'); dot(-20, -44, 2, 2, '#fff'); E(-16, -17, 3.6, 3.6, '#cfe0a8');
  } else if (t === 'jiang') {
    const h = [0, -2, -4, -2][f]; g.translate(0, h); RR(-8, -8, 7, 8, 2.5, '#22243a'); RR(2, -8, 7, 8, 2.5, '#22243a'); RR(-11, -26, 23, 20, 5, '#3a4a86'); L(2, 0, -25, 0, -7); E(0.5, -17, 4.5, 4.5, '#e2b23f');
    RR(-26, -24, 20, 7, 3, '#3a4a86'); E(-27, -20.500, 4, 3.6, '#9fc7a8'); L(1.6, -30, -21, -33, -21); E(-1, -35, 12, 11.5, '#a9d3b2');
    P('#22243a', -15, -40, 13, -40, 9, -49, 'q', -1, -55, -11, -49); E(-1, -53, 3, 2.500, '#d9463a'); dot(-8, -35, 2.4, 2, '#fff'); dot(2, -35, 2.400, 2, '#fff'); dot(-8.4, -35, 1.2, 1.6, INK); dot(1.600, -35, 1.2, 1.6, INK); P('#ffe27a', -6, -43, 1, -43, 0.5, -27, -5.500, -27); g.strokeStyle = '#c9302a'; L(1.6, -2.5, -40, -2.500, -30); L(1.6, -4.500, -36, -.5, -36); g.strokeStyle = INK; P('#fff', 3, -29, 4.500, -25, 6, -29);
  } else if (t === 'bomb') {
    RR(-9 + sw, -8, 7, 8, 2.5, '#6b3a22'); RR(3 - sw, -8, 7, 8, 2.500, '#6b3a22'); g.translate(0, bob); E(0, -23, 17.5, 17, '#3a3d4a'); dot(-7, -31, 4.5, 3, '#8a90a6'); RR(-5, -44, 10, 7, 2, '#8a90a6'); L(4, 0, -44, 3, -50, 9, -52); g.strokeStyle = '#d9b27a'; L(1.8, 0, -44, 3, -50, 9, -52); g.strokeStyle = INK;
    dot(10, -53, f % 2 ? 6 : 4.5, f % 2 ? 6 : 4.5, '#ff7a2e'); dot(10, -53, 2.6, 2.6, '#fff3b0'); RR(-17, -30, 33, 5.500, 2, '#c9402c'); dot(-9, -21, 3.4, 4, '#fff'); dot(1, -21, 3.4, 4, '#fff'); dot(-10, -20.5, 1.8, 2.4, INK); dot(0, -20.5, 1.8, 2.4, INK); P('#fff', -10, -14.500, 2, -14.5, -1, -10.5, -7, -10.5);
  } else if (t === 'skel') {
    for (const [x, s] of [[-5, sw], [5, -sw]]) { L(6, x, -11, x + s, -2); g.strokeStyle = '#efe6cf'; L(2.8, x, -11, x + s, -2); g.strokeStyle = INK; E(x - 2 + s, -2, 4.5, 2.6, '#efe6cf'); }
    g.translate(0, bob); P('#5d3b78', -9, -13, 9, -13, 11, -5, 6, -8, 2, -4, -3, -8, -8, -4, -11, -6); RR(-7, -26, 14, 13, 4, '#efe6cf'); L(1.8, -5, -22, 5, -22); L(1.8, -5, -18, 5, -18);
    E(-1, -36, 12.5, 11.5, '#f4ecd8'); RR(-7.5, -28, 11, 5, 2, '#f4ecd8'); L(1.5, -4, -27, -4, -24); L(1.5, 0, -27, 0, -24);
    dot(-7, -35, 3.6, 4.2, INK); dot(2.4, -35, 3.6, 4.2, INK); dot(-7.4, -34.6, 1.5, 1.8, '#63e6d0'); dot(2, -34.6, 1.5, 1.8, '#63e6d0');
    g.beginPath(); g.arc(-1, -37, 13.5, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); fs('#6f6a62'); P('#a3231f', -1, -50, 'q', 8, -60, 13, -51, 'q', 6, -50, 3, -48); L(1.6, 5, -46, 2, -41, 6, -39);
    P('#b9b3a4', -13, -15, -19, -38, -15, -41, -12, -35, -13.5, -31, -10, -26, -9, -15); E(-11, -15, 3.2, 3.2, '#efe6cf');
  } else {
    const q = [0, 2.5, 0, -2.5][f]; g.globalAlpha = .93;
    P('#3fb7b0', -20 - q, -3, 'q', -24 - q, -34 + q, 0, -36 + q, 'q', 24 + q, -34 + q, 20 + q, -3, 'q', 0, 3, -20 - q, -3); g.globalAlpha = 1;
    dot(3, -8, 14, 4.5, '#2c928d'); dot(8, -26 + q, 5, 3.4, '#b9f4ea'); dot(13, -20 + q, 2, 1.7, '#b9f4ea');
    E(6, -13, 3.4, 3.4, '#f4ecd8'); L(2, 0, -8, 11, -16);
    dot(-11, -19 + q, 3, 4, INK); dot(-1, -19 + q, 3, 4, INK); dot(-12, -20.5 + q, 1.1, 1.3, '#fff'); dot(-2, -20.5 + q, 1.1, 1.3, '#fff'); g.beginPath(); g.arc(-6, -13 + q, 3.6, .1, 3); fs('#c9402c');
    P('#8fe0b0', -3, -35 + q, 'q', -8, -47 + q, 2, -48 + q, 'q', 1, -41 + q, 4, -36 + q);
  }
  g.restore();
}

function buildStage(C, mob = []) {   // 每一關自己的小兵、地面、裝飾。mob 是這關的新小兵
  const A = { foe: {} }, R = 3;
  for (const t in ENEMIES) {
    if (ENEMIES[t].art || ENEMIES[t].mob && !mob.includes(t)) continue;
    A.foe[t] = { n: [], w: [] };
    for (let f = 0; f < (ENEMIES[t].shell ? 5 : 4); f++) {
      const c = mk(84 * R, 84 * R), g = c.getContext('2d');
      g.scale(R, R); g.translate(42, 76); ({ wolf: drawWolf, toad: drawToad, boar: drawBoar, bat: drawMob, skel: drawMob, slime: drawMob, bee: drawMob, shell: drawMob, spider: drawMob, shaman: drawMob, jiang: drawMob, bomb: drawMob }[t] || drawSoldier)(g, t, f, C);
      A.foe[t].n.push(c); A.foe[t].w.push(whiteOf(c));
    }
  }
  // 地面磚（512，四邊可接）
  const T = 512, c = A.ground = mk(T, T), g = c.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = C.base; g.fillRect(0, 0, T, T);
  const wrap = (x, y, r, fn) => { for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) if (x + ox > -r && x + ox < T + r && y + oy > -r && y + oy < T + r) { g.save(); g.translate(x + ox, y + oy); fn(); g.restore(); } };
  const blob = (r, col, a) => { const x = rnd() * T, y = rnd() * T, k = [...Array(9)].map(() => .75 + rnd() * .4); wrap(x, y, r * 1.3, () => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 9; i++) { const q = i / 9 * 6.283, m = (i + .5) / 9 * 6.283, z = r * k[i % 9]; const X = Math.cos(q) * z, Y = Math.sin(q) * z * .7; i ? g.quadraticCurveTo(Math.cos(m - .7) * z * 1.12, Math.sin(m - .7) * z * .8, X, Y) : g.moveTo(X, Y); } g.fill(); }); };
  for (let i = 0; i < 9; i++) blob(50 + rnd() * 50, C.dark, .55);
  for (let i = 0; i < 8; i++) blob(34 + rnd() * 40, C.lite, .55);
  for (let i = 0; i < 4; i++) { const q = s; blob(44 + rnd() * 26, C.path, .5); }
  for (let i = 0; i < 190; i++) { const x = rnd() * T, y = rnd() * T, l = 4 + rnd() * 5, d = rnd() < .5; wrap(x, y, 12, () => { g.strokeStyle = C.tuft[d ? 0 : 1]; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-4, -l * .7); g.moveTo(0, 0); g.lineTo(0, -l); g.moveTo(3, 0); g.lineTo(4.5, -l * .7); g.stroke(); }); }
  for (let i = 0; i < 22; i++) { const x = rnd() * T, y = rnd() * T, k = C.dot[i % 3]; wrap(x, y, 6, () => { g.fillStyle = k; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(Math.cos(j * 1.57) * 2, Math.sin(j * 1.57) * 2, 1.5, 0, 7); g.fill(); } }); }
  // 裝飾
  const deco = (w, h, fn) => { const c = mk(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2); g.translate(w / 2, h - 6); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2; fn(g); return { c, w, h }; };
  A.deco = [
    deco(64, 44, g => { g.fillStyle = '#8c8f86'; g.beginPath(); g.moveTo(-24, 0); g.lineTo(-20, -18); g.lineTo(-6, -29); g.lineTo(10, -24); g.lineTo(23, -8); g.lineTo(24, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#b4b7ab'; g.beginPath(); g.moveTo(-17, -17); g.lineTo(-6, -26); g.lineTo(6, -22); g.lineTo(-4, -13); g.closePath(); g.fill(); }),
    deco(60, 50, g => { for (const [x, y, r, k] of [[-13, -10, 12, C.bush[0]], [13, -10, 12, C.bush[0]], [0, -19, 15, C.bush[1]], [-4, -23, 8, C.bush[2]]]) { g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (r > 10) { g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1; } } }),
    deco(66, 96, g => { g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(5, -80); g.stroke(); g.strokeStyle = '#9b6a3a'; g.lineWidth = 3; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = C.flag; g.beginPath(); g.moveTo(5, -78); g.quadraticCurveTo(-10, -84, -25, -74); g.lineTo(-20, -60); g.lineTo(-27, -48); g.quadraticCurveTo(-10, -54, 3, -48); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff3cf'; g.font = '900 17px "Noto Serif TC",serif'; g.textAlign = 'center'; g.fillText(C.word, -10, -58); }),
    deco(50, 60, g => { g.lineWidth = 5; for (const [a, b] of [[-14, 10], [12, -12]]) { g.strokeStyle = INK; g.lineWidth = 5.5; g.beginPath(); g.moveTo(a, 0); g.lineTo(b, -46); g.stroke(); g.strokeStyle = '#a2764a'; g.lineWidth = 2.6; g.stroke(); } g.fillStyle = '#cfd5da'; g.strokeStyle = INK; g.lineWidth = 2; for (const [x, d] of [[10, 1], [-12, -1]]) { g.beginPath(); g.moveTo(x, -44); g.lineTo(x + d * 6, -53); g.lineTo(x + d * 7, -42); g.closePath(); g.fill(); g.stroke(); } }),
  ];
  return A;
}
function buildArt() {
  const A = {};
  const rad = (r, stops) => { const c = mk(r * 2, r * 2), g = c.getContext('2d'), q = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([p, k]) => q.addColorStop(p, k)); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); return c; };
  A.orb = rad(48, [[0, '#fffbe0'], [.35, '#ffe066'], [.6, '#f5a623'], [.72, 'rgba(245,150,30,.45)'], [1, 'rgba(245,150,30,0)']]);
  A.smoke = rad(64, [[0, 'rgba(238,240,244,.85)'], [.5, 'rgba(205,210,220,.6)'], [1, 'rgba(180,186,198,0)']]);
  A.shadow = rad(32, [[0, 'rgba(25,30,10,.42)'], [.6, 'rgba(25,30,10,.3)'], [1, 'rgba(25,30,10,0)']]);
  const gem = (a, b) => { const c = mk(36, 44), g = c.getContext('2d'); g.scale(2, 2); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(9, 2); g.lineTo(16, 10); g.lineTo(9, 20); g.lineTo(2, 10); g.closePath(); g.fillStyle = a; g.fill(); g.stroke(); g.fillStyle = b; g.beginPath(); g.moveTo(9, 4.5); g.lineTo(9, 16); g.lineTo(4.5, 10); g.closePath(); g.fill(); return c; };
  A.gem = [gem('#3fb8d6', '#b5f0fb'), gem('#58b85c', '#c8f5bd'), gem('#e2604a', '#ffc7ae')];
  A.meat = (() => { const c = mk(72, 72), g = c.getContext('2d'); g.scale(2, 2); g.strokeStyle = INK; g.lineWidth = 2.2; g.lineCap = 'round'; g.fillStyle = '#f7ecd2'; g.save(); g.translate(18, 18); g.rotate(-.75); g.beginPath(); g.roundRect(4, -2.5, 12, 5, 2); g.fill(); g.stroke(); for (const y of [-3, 3]) { g.beginPath(); g.arc(15.5, y, 3, 0, 7); g.fill(); g.stroke(); } g.fillStyle = '#c9702b'; g.beginPath(); g.ellipse(-4, 0, 11.5, 8.5, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#eda655'; g.beginPath(); g.ellipse(-7, -3, 4.5, 2.6, -.3, 0, 7); g.fill(); g.restore(); return c; })();
  A.magnet = (() => { const c = mk(72, 72), g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'butt'; for (const [w, k] of [[12, INK], [8, '#d9563e']]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(9, 29); g.lineTo(9, 17); g.arc(18, 17, 9, Math.PI, 0); g.lineTo(27, 29); g.stroke(); } g.fillStyle = '#eef1f3'; g.fillRect(5, 23, 8, 5); g.fillRect(23, 23, 8, 5); return c; })();
  // 主角丟出去的東西
  const item = (w, h, fn) => { const c = mk(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2); g.translate(w / 2, h / 2); g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = g.lineCap = 'round'; fn(g, k => { g.fillStyle = k; g.fill(); g.stroke(); }); return c; };
  A.who = item(200, 220, g => { g.translate(0, 104); g.fillStyle = '#62666d'; g.beginPath(); g.moveTo(-34, -92); g.quadraticCurveTo(-88, -40, -72, 0); g.quadraticCurveTo(0, 12, 72, 0); g.quadraticCurveTo(88, -40, 34, -92); g.fill(); g.beginPath(); g.arc(0, -124, 50, 0, 7); g.fill(); g.beginPath(); g.moveTo(-30, -160); g.quadraticCurveTo(4, -222, 58, -196); g.quadraticCurveTo(28, -186, 32, -154); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 124px "Noto Serif TC",serif'; g.textAlign = 'center'; g.fillText('？', 0, -58); });   // 隨機主角的神祕剪影
  const pads = (g, z) => { g.beginPath(); g.ellipse(0, 5 * z, 9 * z, 7.5 * z, 0, 0, 7); for (const [x, y] of [[-10, -4], [-4, -10], [4, -10], [10, -4]]) { g.moveTo(x * z + 4 * z, y * z); g.ellipse(x * z, y * z, 3.8 * z, 5 * z, x * .05, 0, 7); } };
  A.paw = item(36, 36, (g, fs) => { pads(g, 1); fs('#a9b2ff'); g.beginPath(); g.ellipse(0, 6, 5, 4, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); });
  A.pawprint = item(150, 150, g => { pads(g, 4.6); g.fillStyle = '#ffd86b'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#c4822a'; g.stroke(); });
  A.cheese = item(38, 34, (g, fs) => { g.beginPath(); g.moveTo(-16, 2); g.lineTo(12, -12); g.quadraticCurveTo(17, -6, 16, 2); g.closePath(); fs('#ffe27a'); g.beginPath(); g.rect(-16, 2, 32, 10); fs('#f5b92e'); g.fillStyle = '#d08c18'; for (const [x, y, r] of [[-8, 7, 2.6], [3, 8, 2], [10, 5, 2.4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  A.lantern = item(48, 56, (g, fs) => { const e = (x, w, c) => { g.beginPath(); g.ellipse(x, 0, w, 15, 0, 0, 7); fs(c); }; e(0, 19, '#d8342a'); e(0, 12, '#f0503c'); e(0, 5, '#ff7a55'); for (const [y, w] of [[-18, 9], [13, 9]]) { g.beginPath(); g.rect(-w, y, w * 2, 5); fs('#ffd257'); } g.beginPath(); g.rect(-3, 18, 6, 8); fs('#ffd257'); });   // 魚哥穿新年裝時丟的燈籠
  A.pumpkin = item(48, 46, (g, fs) => { g.beginPath(); g.ellipse(-9, 3, 11, 15, 0, 0, 7); fs('#e8761d'); g.beginPath(); g.ellipse(9, 3, 11, 15, 0, 0, 7); fs('#e8761d'); g.beginPath(); g.ellipse(0, 3, 10, 16, 0, 0, 7); fs('#ff9433'); g.beginPath(); g.moveTo(-2, -12); g.lineTo(1, -20); g.lineTo(5, -19); g.lineTo(4, -12); g.closePath(); fs('#5f8a3a'); g.fillStyle = '#4a1f0c'; g.beginPath(); g.moveTo(-10, 1); g.lineTo(-6, -6); g.lineTo(-2, 1); g.moveTo(2, 1); g.lineTo(6, -6); g.lineTo(10, 1); g.moveTo(-10, 6); g.lineTo(-4, 9); g.lineTo(0, 6); g.lineTo(4, 9); g.lineTo(10, 6); g.quadraticCurveTo(0, 18, -10, 6); g.fill(); });
  A.cup = item(30, 38, (g, fs) => { g.beginPath(); g.moveTo(3, -8); g.lineTo(7, -18); fs('#fff'); g.beginPath(); g.moveTo(-10, -8); g.lineTo(10, -8); g.lineTo(7, 16); g.lineTo(-7, 16); g.closePath(); fs('#d9b27a'); g.beginPath(); g.roundRect(-12, -11, 24, 5, 2); fs('#fff'); g.fillStyle = '#5a3420'; for (const [x, y] of [[-4, 12], [0, 9], [4, 12], [-2, 5], [4, 6]]) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } });
  A.candy = item(36, 36, (g, fs) => { for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 7, 0); g.lineTo(d * 16, -7); g.lineTo(d * 14, 0); g.lineTo(d * 16, 7); g.closePath(); fs('#ffc2d8'); } g.beginPath(); g.arc(0, 0, 9, 0, 7); fs('#ff7fab'); g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 4.5, .4, 5); g.stroke(); });
  A.bang = item(36, 36, (g, fs) => { g.beginPath(); g.moveTo(1, -9); g.quadraticCurveTo(4, -17, 10, -14); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = i % 2 ? 2.4 : 5.6; g.lineTo(11 + Math.cos(a) * r, -13 + Math.sin(a) * r); } g.closePath(); g.lineWidth = 1.4; fs('#ffd23f'); g.lineWidth = 2; for (const [x, r] of [[-8, -.22], [8, .22], [0, 0]]) { g.save(); g.translate(x, 4); g.rotate(r); g.beginPath(); g.roundRect(-5, -11, 10, 23, 2.5); fs('#e23b2e'); g.fillStyle = '#ffd257'; g.fillRect(-4, -8, 8, 3); g.fillRect(-4, 6, 8, 3); g.restore(); } });
  A.frost = item(36, 36, (g, fs) => { g.beginPath(); g.moveTo(-11, -4); g.lineTo(-3, -15); g.lineTo(9, -12); g.lineTo(14, 1); g.lineTo(6, 14); g.lineTo(-8, 13); g.lineTo(-14, 5); g.closePath(); fs('#a9e4ff'); g.fillStyle = '#e9faff'; g.beginPath(); g.moveTo(-11, -4); g.lineTo(-3, -15); g.lineTo(2, -3); g.lineTo(-6, 4); g.closePath(); g.fill(); g.fillStyle = '#5fb8ee'; g.beginPath(); g.moveTo(2, -3); g.lineTo(14, 1); g.lineTo(6, 14); g.lineTo(-1, 5); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, -2); g.lineTo(-3, -9); g.stroke(); });
  A.chili = item(36, 36, (g, fs) => { g.beginPath(); g.moveTo(-9, -9); g.quadraticCurveTo(3, -14, 9, -5); g.quadraticCurveTo(15, 8, 3, 16); g.quadraticCurveTo(4, 4, -9, 1); g.quadraticCurveTo(-14, -4, -9, -9); g.closePath(); fs('#ee3a24'); g.strokeStyle = '#ffb199'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-3, -7); g.quadraticCurveTo(6, -6, 8, 3); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(-13, -13, -3, -11); g.quadraticCurveTo(-7, -8, -7, -4); g.quadraticCurveTo(-11, -5, -14, -4); g.closePath(); fs('#4f9a3c'); g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-13, -14, -9, -17); g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#4f9a3c'; g.lineWidth = 2; g.stroke(); });
  A.red = item(36, 36, (g, fs) => { g.rotate(-.12); g.beginPath(); g.roundRect(-10, -15, 20, 30, 3); fs('#e0322a'); g.fillStyle = '#b92219'; g.beginPath(); g.moveTo(-9, -14); g.lineTo(9, -14); g.quadraticCurveTo(0, -3, -9, -14); g.fill(); g.beginPath(); g.arc(0, 0, 6.5, 0, 7); fs('#ffd257'); g.lineWidth = 1.6; g.strokeRect(-2, -2, 4, 4); });
  A.iceb = (() => { const c = mk(72, 84), g = c.getContext('2d'); g.scale(2, 2); g.beginPath(); g.roundRect(3, 4, 30, 35, 6); g.fillStyle = 'rgba(130,212,255,.5)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(235,250,255,.95)'; g.stroke(); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(9, 18); g.lineTo(15, 10); g.moveTo(10, 27); g.lineTo(21, 12); g.stroke(); return c; })();   // 凍住的小兵外面那塊冰
  A.sickle = item(60, 60, (g, fs) => { g.beginPath(); g.roundRect(-3, -2, 6, 30, 3); fs('#8a5833'); g.beginPath(); g.arc(4, 2, 25, Math.PI * .98, Math.PI * 1.95); g.quadraticCurveTo(12, -17, -14, 3); g.closePath(); fs('#e9eef6'); g.strokeStyle = '#a66bff'; g.lineWidth = 2.5; g.beginPath(); g.arc(4, 2, 21, Math.PI * 1.08, Math.PI * 1.85); g.stroke(); });
  A.lily = item(64, 56, g => {   // 彼岸花：六片往外捲的花瓣＋細長花蕊
    g.lineCap = 'round'; const petal = (a, w, c) => { g.strokeStyle = c; g.lineWidth = w; const x = Math.cos(a), y = Math.sin(a) * .8; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(x * 15, y * 15 - 7, x * 21, y * 17 + 3); g.stroke(); };
    const st = [...Array(9)].map((_, i) => -Math.PI + (i + .5) / 9 * Math.PI); for (const [w, c] of [[3.6, '#2f1d14'], [1.5, '#ff7a55']]) { g.strokeStyle = c; g.lineWidth = w; for (const a of st) { const x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(x * 26, y * 10 + 2, x * 27, y * 23); g.stroke(); } }
    for (const a of st) { g.fillStyle = '#2f1d14'; g.beginPath(); g.arc(Math.cos(a) * 27, Math.sin(a) * 23, 2.9, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(Math.cos(a) * 27, Math.sin(a) * 23, 1.7, 0, 7); g.fill(); }
    const L = [...Array(7)].map((_, i) => i / 7 * Math.PI * 2 + .22); for (const a of L) petal(a, 8, '#2f1d14'); for (const a of L) petal(a, 5, '#d3202c'); for (const a of L) petal(a, 1.8, '#ff6a5c'); });
  A.heart = item(24, 24, (g, fs) => { g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-15, -2, -7, -13, 0, -5); g.bezierCurveTo(7, -13, 15, -2, 0, 9); fs('#ff6f9f'); });
  A.hammer = item(230, 250, (g, fs) => { g.lineWidth = 6; g.beginPath(); g.roundRect(-10, -118, 20, 140, 8); fs('#b8791f'); g.beginPath(); g.roundRect(-100, 12, 200, 104, 14); fs('#f5b92e'); g.beginPath(); g.roundRect(-100, 12, 28, 104, 10); fs('#ffd86b'); g.beginPath(); g.roundRect(72, 12, 28, 104, 10); fs('#d9941c'); g.fillStyle = '#7a3a10'; g.font = '900 46px "Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.fillText('100T', 0, 81); });
  A.chest = (() => { const c = mk(104, 92), g = c.getContext('2d'); g.scale(2, 2); g.strokeStyle = INK; g.lineWidth = 2.6; g.lineJoin = 'round'; const b = (x, y, w, h, r, k) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = k; g.fill(); g.stroke(); }; b(5, 20, 42, 22, 3, '#b8472f'); b(3, 6, 46, 17, [9, 9, 2, 2], '#d9563e'); b(9, 7, 6, 35, 1, '#e3b34b'); b(37, 7, 6, 35, 1, '#e3b34b'); b(21, 16, 10, 12, 2, '#f3d27a'); g.fillStyle = INK; g.fillRect(25, 20, 2, 5); return c; })();
  return A;
}
