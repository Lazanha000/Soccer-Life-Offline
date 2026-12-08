// src/ai/sampling.js — Decisão por amostragem de lances e fadiga (Fase 5)
// Extraído de www/index.html preservando exatamente pesos, fatores e fadiga acumulada.

import { MOW } from '../data/formations.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function moFat(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  if (!M || M.comp === 'train' || M.comp === 'demo' || M.trial) return 0;
  const from = M.bench && M.bench.sub ? M.bench.sub : 0;
  const pm = (M.min || 0) - from;
  return pm <= 35 ? 0 : Math.min(1.2, (pm - 35) / 55);
}

export function staMax(f) {
  return 1 - 0.25 * f;
}

export function moCtx(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  if (!M || !M.sc || M.comp === 'train' || M.comp === 'demo' || M.trial) return null;
  const d = M.sc[0] - M.sc[1];
  const u = clamp((M.min - 55) / 35, 0, 1);
  if (u <= 0) return null;
  const k = u * (Math.abs(d) >= 2 ? 1.3 : 1);
  return { d, u, k };
}

export const MO_CHASE = {
  cross: 1,
  corner: 1,
  wing: 1,
  fk: 0.7,
  rebound: 0.8,
  edge: 0.5,
  pen: 0.4,
};

export const MO_COUNTER = {
  break: 1,
  break2: 1,
  run: 0.8,
  press: 0.8,
};

export const MO_GKW = {
  gkcross: 1,
  save: 0.5,
};

export function moAdj(w, ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : globalThis.S;
  const c = moCtx(c0);
  if (!c) return w;
  const o = {};
  const g = S && S.pos === 'GK';
  for (const k in w) {
    let m = 1;
    if (g) {
      if (c.d > 0) m = 1 + (MO_GKW[k] || 0) * 0.9 * c.k;
      else if (c.d < 0 && k === 'onev') m = 1 + 1.2 * c.k;
    } else if (c.d < 0) {
      if (MO_CHASE[k]) m = 1 + 1.4 * c.k * MO_CHASE[k];
      else if (MO_COUNTER[k]) m = 1 - 0.3 * c.k * MO_COUNTER[k];
    } else if (c.d > 0) {
      if (MO_COUNTER[k]) m = 1 + 1.2 * c.k * MO_COUNTER[k];
      else if (MO_CHASE[k]) m = 1 - 0.4 * c.k * Math.min(1, MO_CHASE[k]);
    } else if (MO_CHASE[k] && c.u > 0.6) {
      m = 1 + 0.3 * c.u * MO_CHASE[k];
    }
    o[k] = w[k] * m;
  }
  return o;
}

export function pickMo(ctx) {
  if (typeof window !== 'undefined' && window.MO_FORCE) return window.MO_FORCE;
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : globalThis.S;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const w = moAdj(MOW[S.pos], c0);
  let tot = 0;
  for (const k in w) tot += w[k];
  let r = rand() * tot;
  for (const k in w) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'edge';
}
