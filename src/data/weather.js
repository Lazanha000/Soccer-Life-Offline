// src/data/weather.js — Dados e utilitários de clima/meteo (Fase 5)
// Extraído de www/index.html mantendo probabilidades e efeitos idênticos.

export const WXP = {
  ID: [0.4, 0.0, 0.06],
  TH: [0.3, 0.0, 0.08],
  VN: [0.3, 0.005, 0.08],
  GR: [0.12, 0.03, 0.15],
  RS: [0.2, 0.1, 0.15],
  PL: [0.25, 0.12, 0.2],
  HR: [0.2, 0.05, 0.2],
  FI: [0.2, 0.1, 0.12],
  NO: [0.3, 0.1, 0.16],
  DK: [0.25, 0.05, 0.22],
  SE: [0.22, 0.08, 0.15],
  BE: [0.28, 0.07, 0.18],
  NL: [0.3, 0.07, 0.25],
  PY: [0.18, 0, 0.1],
  CR: [0.35, 0, 0.1],
  IT: [0.15, 0.05, 0.1],
  TR: [0.15, 0.06, 0.12],
  ES: [0.1, 0.02, 0.1],
  GB: [0.3, 0.07, 0.2],
  DE: [0.25, 0.1, 0.15],
  FR: [0.2, 0.05, 0.12],
  BR: [0.2, 0.01, 0.08],
  AR: [0.15, 0.04, 0.15],
  MX: [0.15, 0.01, 0.08],
  CO: [0.3, 0.01, 0.05],
  CL: [0.15, 0.05, 0.2],
  PE: [0.05, 0.01, 0.1],
  UY: [0.2, 0.02, 0.2],
  EC: [0.25, 0.01, 0.05],
  VE: [0.25, 0.005, 0.06],
  RU: [0.18, 0.2, 0.12],
  BO: [0.15, 0.04, 0.12],
  US: [0.15, 0.05, 0.12],
  PT: [0.15, 0.01, 0.12],
  JP: [0.22, 0.03, 0.1],
  KR: [0.2, 0.05, 0.1],
  CN: [0.15, 0.05, 0.12],
  SA: [0.03, 0.005, 0.15],
  MA: [0.1, 0.01, 0.15],
  EG: [0.03, 0.005, 0.15],
  NG: [0.25, 0.005, 0.08],
  AU: [0.12, 0.005, 0.15],
  NZ: [0.25, 0.03, 0.22],
};

export const WXK = ['rain', 'snow', 'wind'];
export const WXI = { clear: '☀️', rain: '🌧️', snow: '❄️', wind: '💨' };

export function wxRoll(nat, randFn = globalThis.rand || Math.random) {
  const pr = WXP[nat] || WXP.IT;
  let r = randFn();
  for (let i = 0; i < 3; i++) {
    if (r < pr[i]) return WXK[i];
    r -= pr[i];
  }
  return 'clear';
}

export function wxSeason(n, nat, randFn = globalThis.rand || Math.random) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(wxRoll(nat, randFn));
  for (const k of WXK) {
    if (!a.includes(k)) {
      const free = a.map((v, i) => (v === 'clear' ? i : -1)).filter((i) => i >= 0);
      if (free.length) a[free[Math.floor(randFn() * free.length)]] = k;
    }
  }
  return a;
}

export function mkWx(k, randFn = globalThis.rand || Math.random, rrFn = globalThis.rr) {
  if (!k || k === 'clear') return null;
  const w = { k };
  if (k === 'wind') {
    const an = randFn() * Math.PI * 2;
    const st = rrFn ? rrFn(2.2, 3.6) : 2.2 + randFn() * (3.6 - 2.2);
    w.ax = Math.cos(an) * st;
    w.ay = Math.sin(an) * st;
  }
  return w;
}

export function wxSpd(wx) {
  const w = wx !== undefined ? wx : (globalThis.__SL_CTX ? globalThis.__SL_CTX.WX : globalThis.WX);
  return w ? (w.k === 'snow' ? 0.9 : w.k === 'rain' ? 0.97 : 1) : 1;
}
