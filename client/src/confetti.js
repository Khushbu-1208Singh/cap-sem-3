const COLORS = ['#FFE14D', '#7CF0C4', '#FF8AC8', '#B79CFF', '#7CC8FF', '#FFA45C'];

export function confetti({ x, y } = {}) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  Object.assign(c.style, { position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 300 });
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const ox = x ?? c.width / 2;
  const oy = y ?? c.height * 0.4;
  const bits = Array.from({ length: 110 }, () => ({
    x: ox, y: oy, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 3, r: Math.random() * 6 + 4,
    rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, color: COLORS[Math.floor(Math.random() * COLORS.length)], round: Math.random() < 0.3,
  }));
  let frame = 0;
  const tick = () => {
    ctx.clearRect(0, 0, c.width, c.height);
    frame++;
    bits.forEach((p) => {
      p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#1B1035';
      ctx.lineWidth = 2;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.r * 0.7, 0, 7); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.strokeRect(-p.r, -p.r / 2, p.r * 2, p.r); }
      ctx.restore();
    });
    if (frame < 120) requestAnimationFrame(tick); else c.remove();
  };
  tick();
}
