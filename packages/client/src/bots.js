// The bots: small drawn people who blink, sway and talk in the camera cards.
export const BOTS = {
  marisol: {
    name: 'Marisol',
    age: 11,
    col: '#3ec5ff',
    skin: '#d99a6c',
    hair: '#2a1a16',
    style: 'long',
    shirt: '#ffb400',
    room: ['#ffb98a', '#8a3f5c'],
  },
  teo: { name: 'Teo', age: 8, col: '#5be37d', skin: '#c98a5e', hair: '#1d1512', style: 'curly', shirt: '#3a86ff', room: ['#8fd6c8', '#2d5d6b'] },
  aiko: {
    name: 'Aiko',
    age: 36,
    col: '#ff9f1c',
    skin: '#f2c9a5',
    hair: '#1b1b26',
    style: 'bob',
    shirt: '#e8e2ff',
    room: ['#cdb6ff', '#51408c'],
    glasses: 1,
  },
  beck: {
    name: 'Beck',
    age: 14,
    col: '#b48cff',
    skin: '#f3cdb0',
    hair: '#c8743a',
    style: 'short',
    shirt: '#5a2f78',
    room: ['#6d7fa8', '#27304f'],
    cap: 1,
  },
  juno: { name: 'Juno', age: 6, col: '#ffe14d', skin: '#8d5a3c', hair: '#1a100c', style: 'buns', shirt: '#ff5fa2', room: ['#ffd98a', '#c26a4a'] },
};
const ell = (x, a, b, c, d, f) => {
  x.fillStyle = f;
  x.beginPath();
  x.ellipse(a, b, c, d, 0, 0, 7);
  x.fill();
};
export function drawPerson(x, p, X, Y, w, h, t, talk, mood = 0) {
  x.save();
  x.beginPath();
  x.rect(X, Y, w, h);
  x.clip();
  const s = h / 100,
    k = p.age * 1.7;
  x.translate(X + w / 2, Y);
  const g = x.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, p.room[0]);
  g.addColorStop(1, p.room[1]);
  x.fillStyle = g;
  x.fillRect(-w / 2, 0, w, h);
  x.scale(s, s);
  x.globalAlpha = 0.28;
  x.fillStyle = '#fff';
  x.fillRect(28, 12, 24, 30);
  x.globalAlpha = 0.22;
  x.fillStyle = '#1b1230';
  x.fillRect(-60, 26, 30, 3);
  for (let i = 0; i < 5; i++) x.fillRect(-58 + i * 5.4, 26 - 8 - ((i * 7) % 6), 4, 8 + ((i * 7) % 6));
  x.globalAlpha = 1;
  const sw = Math.sin(t * 0.8 + k) * 2,
    bob = Math.sin(t * 1.7 + k) * 0.8 + (mood > 0 ? Math.abs(Math.sin(t * 9)) * -4 : 0);
  x.translate(sw, bob);
  if (p.style === 'long') {
    x.fillStyle = p.hair;
    x.beginPath();
    x.roundRect(-25, 24, 50, 62, 20);
    x.fill();
  }
  if (p.style === 'bob') {
    x.fillStyle = p.hair;
    x.beginPath();
    x.roundRect(-26, 20, 52, 46, 20);
    x.fill();
  }
  x.fillStyle = p.shirt;
  x.beginPath();
  x.moveTo(-42, 116);
  x.quadraticCurveTo(-40, 80, -10, 78);
  x.lineTo(10, 78);
  x.quadraticCurveTo(40, 80, 42, 116);
  x.fill();
  x.fillStyle = p.skin;
  x.fillRect(-7, 66, 14, 15);
  ell(x, 0, 80, 7, 5, p.skin);
  x.fillStyle = 'rgba(0,0,0,.13)';
  x.fillRect(-7, 68, 14, 4);
  x.rotate(Math.sin(t * 0.9 + k * 2) * 0.035);
  ell(x, -21, 50, 4, 6, p.skin);
  ell(x, 21, 50, 4, 6, p.skin);
  ell(x, 0, 48, 21, 25, p.skin);
  if (p.beard) {
    x.fillStyle = p.hair;
    x.beginPath();
    x.moveTo(-20.5, 50);
    x.quadraticCurveTo(-20, 75, 0, 75);
    x.quadraticCurveTo(20, 75, 20.5, 50);
    x.quadraticCurveTo(12, 60, 0, 58);
    x.quadraticCurveTo(-12, 60, -20.5, 50);
    x.fill();
  }
  x.fillStyle = p.hair;
  x.beginPath();
  if (p.style === 'curly')
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      x.moveTo(0, 0);
      x.arc(Math.cos(a) * 19, 38 + Math.sin(a) * 17, 8, 0, 7);
    }
  else {
    x.moveTo(-22, 46);
    x.quadraticCurveTo(-25, 20, 0, 20);
    x.quadraticCurveTo(25, 20, 22, 46);
    x.quadraticCurveTo(14, 33, p.style === 'bob' ? 0 : -6, 34);
    x.quadraticCurveTo(-16, 34, -22, 46);
  }
  x.fill();
  if (p.style === 'buns') {
    ell(x, -18, 22, 9, 9, p.hair);
    ell(x, 18, 22, 9, 9, p.hair);
  }
  if (p.cap) {
    x.fillStyle = '#c6ff3d';
    x.beginPath();
    x.moveTo(-23, 36);
    x.quadraticCurveTo(-22, 16, 0, 16);
    x.quadraticCurveTo(22, 16, 23, 36);
    x.fill();
    x.beginPath();
    x.roundRect(-26, 33, 52, 6, 3);
    x.fill();
  }
  const blink = (t * 0.37 + k) % 1 < 0.035 ? 0.1 : 1;
  for (const e of [-8.5, 8.5]) {
    ell(x, e, 47, 3.1, 3.6 * blink, '#1b1230');
    if (blink === 1) ell(x, e + 1, 45.8, 1, 1, '#fff');
    x.fillStyle = p.beard || p.style !== 'curly' ? p.hair : '#1b1230';
    x.fillRect(e - 4.5, 39.5 + (mood < 0 ? 1.5 : 0), 9, 1.8);
  }
  if (p.glasses) {
    x.strokeStyle = '#1b1230';
    x.lineWidth = 1.6;
    for (const e of [-8.5, 8.5]) {
      x.beginPath();
      x.arc(e, 47, 7, 0, 7);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(-1.5, 47);
    x.lineTo(1.5, 47);
    x.stroke();
  }
  const open = talk ? 1.6 + Math.abs(Math.sin(t * 11 + k) + Math.sin(t * 17)) * 2.3 : mood > 0 ? 4 : 0;
  if (open) {
    ell(x, 0, 62, 6.5, open, '#5a1830');
    ell(x, 0, 62 + open * 0.45, 3.6, open * 0.4, '#ff7a8a');
  } else {
    x.strokeStyle = '#5a1830';
    x.lineWidth = 2;
    x.lineCap = 'round';
    x.beginPath();
    mood < 0 ? x.arc(0, 67, 6, Math.PI * 1.2, Math.PI * 1.8) : x.arc(0, 57, 6.5, 0.5, Math.PI - 0.5);
    x.stroke();
  }
  x.restore();
}
