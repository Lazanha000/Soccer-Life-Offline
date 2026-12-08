// src/ai/ambAi.js — Decisão tática, apoio, marcação e interceptação da IA (Fase 5)
// Extraído de www/index.html em formato legível mantendo exatamente a lógica original.

import { faOffLine } from '../rules/offside.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function ambIcpt(p, sp, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const G = (c0 && c0.G) || 9.8;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;

  const b = A.ball;
  const ft = b.z > 0.05 || b.vz > 0 ? (b.vz + Math.sqrt(b.vz * b.vz + 2 * G * b.z)) / G : 0;
  let bx = b.x;
  let by = b.y;
  for (let k = 1; k <= 30; k++) {
    const T = k * 0.1;
    let x;
    let y;
    if (T <= ft) {
      x = b.x + b.vx * T;
      y = b.y + b.vy * T;
    } else {
      const r = T - ft;
      const f = ((1 - Math.exp(-0.75 * r)) / 0.75) * 0.7;
      x = b.x + b.vx * ft + b.vx * f;
      y = b.y + b.vy * ft + b.vy * f;
    }
    bx = x;
    by = y;
    if (hyp(x - p.x, y - p.y) / sp <= T) break;
  }
  return { x: clamp(bx, 0.5, 104.5), y: clamp(by, 0.5, 67.5) };
}

export function ambSupport(p, tx, ty, dt, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const offLineFn = (c0 && c0.faOffLine) || ((team) => faOffLine(team, c0));

  const t = p.team;
  const o = A.ball.owner;
  if (!o) return p.sup || null;
  p.supT = (p.supT || 0) - dt;
  if (p.supT > 0 && p.sup) return p.sup;
  p.supT = 0.3 + rand() * 0.15;

  const u0 = toU(t, o.x);
  const off = offLineFn(t);
  const bu0 = toU(t, tx);
  let best = null;
  let bs = -1e9;

  for (let k = 0, N = 16; k < N; k++) {
    const cx = k ? clamp(bu0 + rr(-9, 10), 6, 99) : bu0;
    const cy = k ? clamp(ty + rr(-12, 12), 3, 65) : ty;
    const X = fromU(t, cx);

    let open = 9;
    for (const q of A.pl) {
      if (q.team !== t && q.role !== 'gk') {
        open = Math.min(open, hyp(q.x - X, q.y - cy));
      }
    }

    const D = hyp(X - o.x, cy - o.y);
    let lane = 9;
    if (D > 1) {
      const ux = (X - o.x) / D;
      const uy = (cy - o.y) / D;
      for (const q of A.pl) {
        if (q.team === t || q.role === 'gk') continue;
        const rx = q.x - o.x;
        const ry = q.y - o.y;
        const pp = rx * ux + ry * uy;
        if (pp > 1 && pp < D - 1) {
          lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
        }
      }
    }

    let sc =
      Math.min(open, 8) * 1.2 +
      Math.min(lane, 3) * 1.6 +
      Math.max(0, cx - u0) * 0.1 -
      hyp(cx - bu0, cy - ty) * 0.1 -
      (D < 6 || D > 30 ? 3 : 0);

    if (p.line === 'f') {
      if (cx <= off - 0.5 && cx > off - 8) sc += 2;
      if (cx > off) sc -= 4;
    }
    for (const m of A.pl) {
      if (m.team === t && m !== p && m !== o && hyp(m.x - X, m.y - cy) < 8) {
        sc -= 2;
      }
    }
    if (sc > bs) {
      bs = sc;
      best = { x: X, y: cy };
    }
  }
  p.sup = best;
  return best;
}

export function ambMark(p, tx, ty, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;

  const t = p.team;
  const o = A.ball.owner;
  let q0 = null;
  let qd = 13;

  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk' || q === o) continue;
    const d = hyp(q.x - tx, q.y - ty);
    if (d < qd) {
      let mine = true;
      for (const m of A.pl) {
        if (m.team !== t || m === p || m.role === 'gk' || m.line === 'f') continue;
        if (hyp(m.x - q.x, m.y - q.y) < hyp(p.x - q.x, p.y - q.y) - 0.5) {
          mine = false;
          break;
        }
      }
      if (mine) {
        qd = d;
        q0 = q;
      }
    }
  }
  if (!q0) return null;

  const gx = fromU(t, 0);
  const dx = gx - q0.x;
  const dy = 34 - q0.y;
  const l = hyp(dx, dy) || 1;
  const ft = true;
  const bl = (ft && hyp(A.ball.x - q0.x, A.ball.y - q0.y)) || 1;
  const k = ft ? 1.1 : 0;
  const mx = q0.x + (dx / l) * (ft ? 1.5 : 2) + ((A.ball.x - q0.x) / bl) * k;
  const my = q0.y + (dy / l) * (ft ? 1.5 : 2) + ((A.ball.y - q0.y) / bl) * k;
  const w = ft ? 0.85 : 0.7;

  return { x: tx + (mx - tx) * w, y: ty + (my - ty) * w };
}

export function ambBotShot(p, dG, ov, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const G = (c0 && c0.G) || 9.8;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const rn = (c0 && c0.rn) || globalThis.rn || (() => {
    let u = 0;
    let v = 0;
    while (!u) u = rand();
    while (!v) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  });
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});
  const ambShot = (c0 && c0.ambShot) || globalThis.ambShot || (() => {});
  const mgrMatch = (c0 && c0.mgrMatch) || globalThis.mgrMatch || (() => false);

  const b = A.ball;
  const t = p.team;
  const gk = A.pl.find((q) => q.team !== t && q.role === 'gk');
  const gx = fromU(t, 105.3);

  let Y =
    gk && Math.abs(gk.y - 34) > 0.8
      ? gk.y > 34
        ? 34 - rr(1.4, 3.1)
        : 34 + rr(1.4, 3.1)
      : 34 + (rand() < 0.5 ? -1 : 1) * rr(1.4, 3.1);
  Y += rn() * (dG / 16) * Math.max(0.25, 1.4 - ov / 80) * 1.1;

  const D = hyp(gx - b.x, Y - b.y);
  const T = D / (19 + ov * 0.08);
  const zt = clamp(rr(0.3, 1.5) + rn() * dG * 0.03, 0.1, 3.2);

  b.owner = null;
  b.kicker = p;
  b.kt = 0;
  b.chk = new Set();
  b.intended = null;
  b.vx = (gx - b.x) / T;
  b.vy = (Y - b.y) / T;
  b.vz = (zt + 0.5 * G * T * T) / T;
  b.shot = true;
  b.shotTeam = t;
  b.shotY = Y;
  b.free = 0;
  b.gkDove = false;
  p.kick = 0.3;
  p.hold = 0;
  b.sg = false;

  if (GS === 'match') {
    sfxQ('shot');
    if (mgrMatch() && M && M.ph === 'sim') ambShot(p, t);
  }
}

export function ambBrain(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const ambOv = (c0 && c0.ambOv) || globalThis.ambOv || (() => 60);
  const ambPass = (c0 && c0.ambPass) || globalThis.ambPass;
  const offLineFn = (c0 && c0.faOffLine) || ((team) => faOffLine(team, c0));

  const t = p.team;
  if (A.fkT > A.t && A.fkP === p) return { x: p.x, y: p.y, s: 0 };

  const u = toU(t, p.x);
  const dG = 105 - u;
  const ov = ambOv(p);
  const gxx = fromU(t, 105);
  const th0 = Math.atan2(34 - p.y, gxx - p.x);

  p.hold += dt;
  if (p.drb > 0) p.drb -= dt;

  const opp = [];
  let dp = 99;
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk') continue;
    opp.push(q);
    const d = hyp(q.x - p.x, q.y - p.y);
    if (d < dp) dp = d;
  }

  p.brT = (p.brT || 0) - dt;
  if (p.hold > 0.3 && p.brT <= 0) {
    p.brT = 0.2 + rand() * 0.12;
    const gl = hyp(gxx - p.x, 34 - p.y) || 1;
    const ux = (gxx - p.x) / gl;
    const uy = (34 - p.y) / gl;

    let sv =
      Math.max(0, 1 - Math.abs(p.y - 34) / (dG * 0.75 + 5)) *
      Math.pow(Math.max(0, 1 - dG / 34), 1.3) *
      (0.8 + ov / 150);

    for (const q of opp) {
      const rx = q.x - p.x;
      const ry = q.y - p.y;
      const pp = rx * ux + ry * uy;
      if (pp > 1 && pp < dG && Math.abs(rx * uy - ry * ux) < 1.4) sv *= 0.6;
    }

    if (
      sv > 0.3 ||
      (sv > 0.16 && dp < 2.4) ||
      (dG < 13 && sv > 0.1) ||
      (dG < 28 && dp < 1.6 && sv > 0.1 && rand() < 0.3)
    ) {
      ambBotShot(p, dG, ov, c0);
      return { x: p.x, y: p.y, s: 5 };
    }

    let best = null;
    let bs = -1e9;
    let bD = 0;
    let bL = 9;
    for (const m of A.pl) {
      if (m.team !== t || m === p || m.role === 'gk') continue;
      const D = hyp(m.x - p.x, m.y - p.y);
      if (D < 5 || D > 40) continue;

      let open = 9;
      for (const q of opp) open = Math.min(open, hyp(q.x - m.x, q.y - m.y));

      let lane = 9;
      const mx = (m.x - p.x) / D;
      const my = (m.y - p.y) / D;
      for (const q of opp) {
        const rx = q.x - p.x;
        const ry = q.y - p.y;
        const pp = rx * mx + ry * my;
        if (pp > 1 && pp < D - 1) lane = Math.min(lane, Math.abs(rx * my - ry * mx));
      }

      const prog = toU(t, m.x) - u;
      const sc =
        prog * 0.28 +
        Math.min(open, 6) * 1.3 +
        Math.min(lane, 3) * 2.2 -
        D * 0.05 +
        ambOv(m) * 0.03 -
        (lane < 1 ? 6 : 0) -
        (prog < -8 ? 2 : 0) -
        (toU(t, m.x) > offLineFn(t) + 0.4 ? 8 : 0) +
        rr(0, 1.2);
      if (sc > bs) {
        bs = sc;
        best = m;
        bD = D;
        bL = lane;
      }
    }

    let bestA = th0;
    let bv = -1e9;
    for (const o of [-1.2, -0.7, -0.35, 0, 0.35, 0.7, 1.2]) {
      const a = th0 + o;
      const px = p.x + Math.cos(a) * 4.5;
      const py = p.y + Math.sin(a) * 4.5;
      if (px < 1 || px > 104 || py < 1.5 || py > 66.5) continue;
      let sp = 7;
      for (const q of opp) {
        const d = hyp(q.x - px, q.y - py);
        if (d < sp) sp = d;
      }
      const v = Math.cos(o) * 2.4 + Math.min(sp, 7) * 0.9 - (py < 5 || py > 63 ? 2 : 0) - (sp < 1.8 ? 4 : 0);
      if (v > bv) {
        bv = v;
        bestA = a;
      }
    }

    const pressed = dp < 2.6;
    if (dG > 82 && pressed && (!best || bs < 2)) {
      let fw = null;
      for (const m of A.pl) {
        if (m.team !== t || m === p || m.role === 'gk') continue;
        if (!fw || toU(t, m.x) > toU(t, fw.x)) fw = m;
      }
      if (fw) {
        ambPass(p, fw, true);
        return { x: p.x, y: p.y, s: 5 };
      }
    }

    if (best && ((pressed && bs > 3.5) || bs > 9 || p.hold > 3.4 || (bv < -1 && bs > 0))) {
      ambPass(p, best, bD > 28 || (bL < 1.2 && bD > 14));
      return { x: p.x, y: p.y, s: 5 };
    }

    p.brA = bestA;
    if (pressed && dp < 2.2) p.drb = 0.5;
  }

  const a = p.brA != null ? p.brA : th0;
  return { x: p.x + Math.cos(a) * 6, y: p.y + Math.sin(a) * 6, s: p.drb > 0 ? 7.0 : 6.4 };
}
