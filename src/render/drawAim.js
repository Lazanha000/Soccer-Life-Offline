// src/render/drawAim.js — Desenha a mira de chute (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais: MO, dragInfo, headParams, kickParams, assistDir, simPath, P3,
// drawShotTarget, stat, morF, musShot, rand, rr, clamp, hyp, snowHalo, TT.
export function drawAim(g) {
  if (!MO || !MO.aim || MO.aim.st === 'xh') return;
  const a = MO.aim;
  const b = MO.ball;
  let dir, pow, u = 0, v = 0;
  if (a.st === 'drag') {
    const d = dragInfo();
    if (!d) return;
    dir = d.dir; pow = d.pow;
  } else {
    dir = a.dir; pow = a.pow; u = a.u; v = a.v;
  }
  const kp = MO.contact && MO.contact.type === 'header' ? headParams(dir, pow) : kickParams(assistDir(dir, pow), pow, u, v);
  const path = simPath(kp, a.st === 'spot' ? 110 : 80);
  const sh = kp.shot;
  g.fillStyle = sh ? '#ffd23a' : '#7dffa8';
  for (let i = 0; i < path.length; i += 3) {
    const q = P3(path[i].x, path[i].y, path[i].z + 0.11);
    g.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3);
  }
  for (let i = 0; i < path.length; i += 6) {
    const q = P3(path[i].x, path[i].y, 0);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(Math.round(q.x) - 1, Math.round(q.y), 2, 1);
  }
  if (sh && !(MO.contact && MO.contact.type === 'header')) drawShotTarget(path, a.st === 'spot');
  if (a.st === 'drag') {
    const q = P3(b.x, b.y, 0.2);
    const e = { x: q.x + (a.p1.x - a.p0.x) * 0.6, y: q.y + (a.p1.y - a.p0.y) * 0.6 };
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(q.x, q.y);
    g.lineTo(e.x, e.y);
    g.stroke();
    const pc = Math.round(pow * 100);
    const bx = e.x + 8, by = e.y - 18;
    g.fillStyle = 'rgba(4,8,20,0.8)';
    g.fillRect(bx, by, 46, 16);
    g.fillStyle = pc > 85 ? '#e5484d' : pc > 55 ? '#ffc83d' : '#2fb35a';
    g.fillRect(bx + 2, by + 12, Math.round(42 * pow), 2);
    g.fillStyle = '#fff';
    g.font = 'bold 11px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(pc + '%', bx + 4, by + 1);
  }
}