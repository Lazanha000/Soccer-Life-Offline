// src/ui/minimap.js — Minimapa 11v11 e indicador do stick virtual (Fase 4)
// Extrai drawMinimap mantendo exatamente a geometria, cores e posições da Fase 0.

import { hyp } from '../core/index.js';

export function drawMinimap(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const g = c.g;
  const AMB = c.AMB;
  const M = c.M;
  if (!g || !AMB || !M) return;

  const W = c.W || 640;
  const FTJ = c.FTJ;
  const mw = 120;
  const mh = 80;
  const mx = W - mw - 20;
  const my = 20;

  g.fillStyle = 'rgba(0,50,0,0.7)';
  g.fillRect(mx, my, mw, mh);
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.strokeRect(mx, my, mw, mh);

  const sx = mw / 105;
  const sy = mh / 68;
  for (const p of AMB.pl) {
    if (p === M.ftMe) {
      g.fillStyle = '#ffff00';
      g.beginPath();
      g.arc(mx + p.x * sx, my + p.y * sy, 3, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = p.team === 0 ? '#00ff00' : '#ff0000';
      g.fillRect(mx + p.x * sx - 1.5, my + p.y * sy - 1.5, 3, 3);
    }
  }

  const b = AMB.ball;
  if (b) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(mx + b.x * sx, my + b.y * sy, 2, 0, Math.PI * 2);
    g.fill();
  }

  if (FTJ) {
    const dx = FTJ.x - FTJ.x0;
    const dy = FTJ.y - FTJ.y0;
    const l = hyp(dx, dy) || 1;
    const k = Math.min(1, 45 / l);
    g.save();
    g.globalAlpha = 0.35;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(FTJ.x0, FTJ.y0, 45, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.75;
    g.fillStyle = '#ffe63c';
    g.beginPath();
    g.arc(FTJ.x0 + dx * k, FTJ.y0 + dy * k, 18, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}