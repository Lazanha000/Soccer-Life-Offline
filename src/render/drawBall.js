// src/render/drawBall.js — Desenha a bola no campo (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais já expostas: P3, M, DM, TT, rand, clamp, rr, ballShadow, ballDraw, ballAx, ballHeld.
export function drawBall(g, b0) {
  const DM = M && M.demo && M.demo.pow ? M.demo : null;
  if (DM && DM.tgt && !DM.kt) {
    const p = P3(105.2, DM.tgt.y, DM.tgt.z);
    const r = Math.max(6, p.s * 0.5) * (1 + 0.25 * Math.sin(TT * 10));
    g.strokeStyle = '#ffd23a';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(p.x, p.y, r, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(p.x - r * 1.5, p.y);
    g.lineTo(p.x + r * 1.5, p.y);
    g.moveTo(p.x, p.y - r * 1.5);
    g.lineTo(p.x, p.y + r * 1.5);
    g.stroke();
  }
  if (DM && DM.ftr && b0.shot && !b0.inNet) {
    DM.ftr.push([b0.x, b0.y, b0.z]);
    if (DM.ftr.length > 26) DM.ftr.shift();
  }
  if (DM && DM.ftr && DM.ftr.length > 1) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    DM.ftr.forEach((t, i) => {
      const u = (i + 1) / DM.ftr.length;
      const p = P3(t[0], t[1], t[2] + 0.11);
      const r = Math.max(6, p.s * 0.9 * u);
      const gl = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gl.addColorStop(0, 'rgba(255,245,190,' + (0.9 * u) + ')');
      gl.addColorStop(0.5, 'rgba(255,140,30,' + (0.6 * u) + ')');
      gl.addColorStop(1, 'rgba(255,60,20,0)');
      g.fillStyle = gl;
      g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
      if (i % 3 === 0) {
        g.fillStyle = 'rgba(255,230,140,' + u + ')';
        g.fillRect(Math.round(p.x + rr(-r, r) * 0.8), Math.round(p.y + rr(-r, r) * 0.8), 2, 2);
      }
    });
    g.restore();
    if (b0.inNet && rand() < 0.3) DM.ftr.shift();
  }
  let b = b0;
  const tw = b0.tw;
  if (tw) {
    const u = clamp((tw.t - (tw.h || 0)) / Math.max(1e-3, tw.d - (tw.h || 0)), 0, 1);
    const e = u * u * (3 - 2 * u);
    const side = tw.k === 'elastic' ? Math.sin(u * Math.PI * 2) * 0.5 : 0;
    b = {
      x: tw.x0 + (b0.x - tw.x0) * e,
      y: tw.y0 + (b0.y - tw.y0) * e + side,
      z: b0.z + Math.sin(u * Math.PI) * tw.z,
      rot: (b0.rot || 0) + u * 9
    };
    if (tw.trl) {
      tw.trl.push([b.x, b.y, b.z]);
      if (tw.trl.length > 14) tw.trl.shift();
      tw.trl.forEach((t, i) => {
        const p = P3(t[0], t[1], t[2] + 0.11);
        const r = Math.max(1.5, p.s * 0.12 * (i + 1) / tw.trl.length);
        g.globalAlpha = 0.5 * (i + 1) / tw.trl.length;
        g.fillStyle = '#ffffff';
        g.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), Math.round(r), Math.round(r));
      });
      g.globalAlpha = 1;
    }
  }
  const sh = P3(b.x, b.y, 0);
  ballShadow(g, sh.x, sh.y, sh.s, b.z);
  if (!tw && ballHeld(b0) && b0.owner && !b0.owner.hide) return;
  const q = P3(b.x, b.y, b.z + 0.11);
  ballDraw(g, q.x, q.y, q.s, b.rot || 0, ballAx(b0));
}