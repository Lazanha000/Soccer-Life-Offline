// src/rules/offside.js — Regras de impedimento e linha de offside (Fase 5)
// Extraído de www/index.html mantendo comportamento idêntico ao original.

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function faOffLine(t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const us = A.pl
    .filter((q) => q.team !== t)
    .map((q) => toU(t, q.x))
    .sort((a, c) => c - a);
  return Math.max(us.length > 1 ? us[1] : 105, toU(t, A.ball.x), 52.5);
}

export function faOffCheck(own, m, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  if (!A || !A.scr || !A.scr.free || own.team !== A.scr.t || A.scr.noOff || A.scr.shot || m.team !== own.team) {
    return false;
  }
  if (toU(own.team, m.x) <= faOffLine(own.team, c0) + 0.4) return false;

  const b = A.ball;
  let d = null;
  let dd = 1e9;
  for (const q of A.pl) {
    if (q.team === own.team || q.role === 'gk') continue;
    const e = hyp(q.x - m.x, q.y - m.y);
    if (e < dd) {
      dd = e;
      d = q;
    }
  }
  if (d) ambGive(d, b.x, b.y);
  A.scr.recT = A.t - 1.1;
  A.scr.off = 1;
  if (GS === 'match') {
    sfx('whistle1');
    banner(T('r_offside'), '', 1.1);
  }
  return true;
}

export function ambOffside(m, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  const t = m.team;
  let d = null;
  let dd = 1e9;
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk') continue;
    const e = hyp(q.x - m.x, q.y - m.y);
    if (e < dd) {
      dd = e;
      d = q;
    }
  }
  if (!d) return;

  const x = clamp(m.x, 1, 104);
  const y = clamp(m.y, 1, 67);
  ambGive(d, x, y);
  A.fkP = d;
  A.fkT = A.t + 1.2;

  for (const q of A.pl) {
    if (q.team !== t || q.role === 'gk') continue;
    if (hyp(q.x - x, q.y - y) < 9.15) {
      const a = Math.atan2(q.y - y, q.x - x);
      q.x = clamp(x + Math.cos(a) * 9.6, 0.5, 104.5);
      q.y = clamp(y + Math.sin(a) * 9.6, 0.5, 67.5);
      q.frz = A.t + 1.8;
    }
  }
  if (GS === 'match') {
    sfx('whistle1');
    banner(T('r_offside'), '', 1.2);
  }
}
