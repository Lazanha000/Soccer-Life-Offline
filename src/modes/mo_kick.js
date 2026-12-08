// src/modes/mo_kick.js — Chutes, passes, filtrantes, estilos de chute, mira e bolas paradas (Fase 6)

import { clamp, hyp, pick, phys as corePhys, rand, rr } from '../core/index.js';

function rn() {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
import { sx } from '../input/touch.js';
import { gk2CrossStart, gk2K, gkAtk, gkInLes, gkRebNow } from './mo_gk.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX;
}

function stepPhys(b, h, c0) {
  if (c0 && typeof c0.phys === 'function') return c0.phys(b, h);
  return corePhys(b, h, { wx: c0 && c0.WX, g: (c0 && c0.G) || 9.8 });
}

export const FKH = {
  wz: [1.85, 1.85, 1.92, 1.95],
  wp: [0.4, 0.42, 0.49, 0.52],
  fk: [-0.7, -0.55, -0.3, -0.22],
  fs: [0.005, 0.005, 0.012, 0.012],
  he: [1.15, 1.3, 1.52, 1.6],
  hl: [0.25, 0.15, 0.03, 0],
};

export function HS(ctx) {
  const c0 = getCtx(ctx);
  const { S, MO, M } = c0;
  return !!(
    S &&
    S.diff === 2 &&
    MO &&
    !MO.ai &&
    !MO.mirror &&
    !MO.gkMode &&
    M &&
    !M.trial &&
    M.comp !== 'train' &&
    M.comp !== 'demo'
  );
}

export function SS(ctx) {
  const c0 = getCtx(ctx);
  const { S, MO, M } = c0;
  return !!(
    S &&
    S.diff === 3 &&
    MO &&
    !MO.ai &&
    !MO.mirror &&
    !MO.gkMode &&
    M &&
    !M.trial &&
    M.comp !== 'train' &&
    M.comp !== 'demo'
  );
}

export function fkh(k, ctx) {
  const c0 = getCtx(ctx);
  const { M, MO, S } = c0;
  return FKH[k][(M && M.trial) || (MO && MO.ai) ? 1 : S.diff == null ? 1 : S.diff];
}

export function windAim(b, T, ctx) {
  const c0 = getCtx(ctx);
  const WX = c0.WX;
  b.ln0 = null;
  if (!WX || WX.k !== 'wind' || !b.land) return;
  b.vx -= 0.2 * WX.ax * T;
  b.vy -= 0.2 * WX.ay * T;
  const c = {
    x: b.x,
    y: b.y,
    z: b.z,
    vx: b.vx,
    vy: b.vy,
    vz: b.vz,
    ca: b.ca || 0,
    cax: b.cax || 0,
  };
  for (let i = Math.round(T * 120); i > 0; i--) stepPhys(c, 1 / 120, c0);
  b.ln0 = { x: b.land.x, y: b.land.y };
  b.land = { x: clamp(c.x, 1, 104.5), y: clamp(c.y, 0.5, 67.5) };
  b.wT = T;
  if (b.intended) {
    b.tx = b.land.x;
    b.ty = b.land.y;
  }
}

export function landView(b) {
  const l = b.land;
  if (!b.ln0) return l;
  const e = clamp(b.kt / (b.wT * 0.6), 0, 1);
  const k = e * e * (3 - 2 * e);
  return {
    x: b.ln0.x + (l.x - b.ln0.x) * k,
    y: b.ln0.y + (l.y - b.ln0.y) * k,
    e: k,
  };
}

export function release(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  b.owner = null;
  b.thrP = null;
  b.dip = 0;
  if (p && p.me) MO.o2ret = 0;
  b.ca = 0;
  b.cax = 0;
  b.land = null;
  b.ln0 = null;
  b.kid = (b.kid || 0) + 1;
  b.kicker = p;
  b.kt = 0;
  b.chk = new Set();
  b.shot = false;
  b.intended = null;
  p.kick = 0.3;
  if (!MO.kicked) {
    MO.kickT = MO.t;
    if (MO.static && p === MO.me) MO.dbl = 1;
  }
  MO.kicked = true;
}

export function onsideX(ctx) {
  const c0 = getCtx(ctx);
  const xs = c0.MO.pl
    .filter((q) => q.team === 1)
    .map((q) => q.x)
    .sort((a, c) => c - a);
  return Math.max(52.5, (xs[1] !== undefined ? xs[1] : 105) - 0.4);
}

export function isOffside(r, b, ctx) {
  const c0 = getCtx(ctx);
  const { M, MO } = c0;
  if (M && M.trial) return false;
  if (r.x <= 52.5 || r.x <= b.x + 0.2) return false;
  const xs = MO.pl
    .filter((q) => q.team === 1)
    .map((q) => q.x)
    .sort((a, c) => c - a);
  const second = xs[1] !== undefined ? xs[1] : 105;
  return r.x > second + 0.3;
}

export function kickPass(p, tx, ty, recv, ctx) {
  const c0 = getCtx(ctx);
  const { MO, G } = c0;
  const b = MO.ball;
  const pas = p.me ? c0.stat('pas') : MO.str;
  const D = hyp(tx - b.x, ty - b.y);
  const e = (1.12 - pas / 100) * D * 0.055;
  tx += rn() * e;
  ty += rn() * e;
  const D2 = Math.max(0.5, hyp(tx - b.x, ty - b.y));
  const ux = (tx - b.x) / D2;
  const uy = (ty - b.y) / D2;
  let lob = D2 > 25;
  if (!lob) {
    for (const d of MO.pl) {
      if (d.team !== 1 || d.role === 'gk') continue;
      const rx = d.x - b.x;
      const ry = d.y - b.y;
      const pr = rx * ux + ry * uy;
      if (pr > 1 && pr < D2 - 1 && Math.abs(rx * uy - ry * ux) < 0.7 && p.me && false) {
        lob = true;
      }
    }
  }
  release(p, c0);
  if (lob) {
    const T = 0.7 + D2 / 26;
    b.vx = (ux * D2) / T;
    b.vy = (uy * D2) / T;
    b.vz = (G * T) / 2;
    b.land = { x: tx, y: ty };
  } else {
    const v0 = passV(Math.min(26, 5.5 + 0.75 * D2), D2, c0);
    b.vx = ux * v0;
    b.vy = uy * v0;
    b.vz = 0.4;
  }
  b.intended = recv || null;
  b.tx = tx;
  b.ty = ty;
  if (lob) windAim(b, 0.7 + D2 / 26, c0);
  b.lastPasser = p;
  c0.sfx('kick');
  if (p.team === 0 && recv && recv.team === 0 && isOffside(recv, b, c0)) {
    MO.offs = MO.t + 0.55;
  }
}

export function kickCross(p, tx, ty, zt0, ctx) {
  const c0 = getCtx(ctx);
  const { MO, G, T } = c0;
  if (MO.gkLive && !zt0 && rand() < 0.55) {
    tx = rr(96.5, 100.5);
    ty = clamp(ty, 29.5, 38.5);
  }
  const b = MO.ball;
  const pas = MO.str;
  const e = (1.15 - pas / 100) * (zt0 ? 0.6 : 2.2);
  tx += rn() * e;
  ty += rn() * e;
  const D = Math.max(4, hyp(tx - b.x, ty - b.y));
  const T2 = 0.95 + D / 32;
  const zt = zt0 || rr(1.6, 2.1);
  release(p, c0);
  b.z = 0.05;
  b.vx = (tx - b.x) / T2;
  b.vy = (ty - b.y) / T2;
  b.vz = (zt - b.z + 0.5 * G * T2 * T2) / T2;
  b.lastPasser = p;
  b.kicker = p;
  b.kt = 0;
  b.land = { x: tx, y: ty };
  windAim(b, T2, c0);
  b.cross = true;
  c0.sfx('kick');
  c0.$('hint').textContent = T(MO.gk2 && MO.gk2.cr ? 'g2CrHint' : 'hintCross');
  if (MO.gkLive && MO.gk2 && !MO.res) {
    MO.gk2.cr = 1;
    gk2CrossStart(c0);
    c0.setHint();
  }
}

export function kickShot(p, Y, Z, pow, curl, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (MO && MO.gk2 && gkAtk(p, c0) && gkRebNow(c0)) {
    const ks = gk2K(c0).y;
    const far = Math.abs(ks - 34) < 0.4 ? (rand() < 0.5 ? -1 : 1) : ks < 34 ? 1 : -1;
    Y = far > 0 ? rr(35.6, 37.2) : rr(30.8, 32.4);
  }
  const b = MO.ball;
  const sho = p.me ? c0.stat('sho') : MO.str;
  const ms = p.me ? c0.musShot() : null;
  const spd = (16 + sho * 0.155) * (0.6 + 0.4 * pow) * (ms ? ms.spd : 1);
  const dist = hyp(105 - b.x, 34 - b.y);
  const sg =
    (1.15 - sho / 100) *
    (0.22 + dist / 30) *
    (ms ? c0.morF() * ms.err : 1.1) *
    (MO.type === 'pen' ? 0.9 : MO.type === 'fk' ? 1.15 : 1) *
    (MO.gk2 && MO.gk2.fk ? 0.4 : 1);
  const lq = gkInLes(c0) && !p.me ? 0.2 : 1;
  Y += rn() * sg * lq;
  Z = Math.max(0.12, Z + rn() * sg * 0.6 * lq);
  const v = c0.shotVel(b, Y, Z, spd, curl * (3 + sho * 0.05));
  release(p, c0);
  b.vx = v.vx;
  b.vy = v.vy;
  b.vz = v.vz;
  b.ca = v.ca;
  b.shot = true;
  b.shooter = p;
  MO.lastShooter = p;
  if (p.me) MO.shots++;
  for (const d of MO.pl) if (d.wall) d.jump = 0.6;
  c0.planGK();
  c0.sfx('shot');
}

export function canKick(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return MO && !MO.res && (MO.ball.owner === MO.me || !!MO.contact || (MO.static && !MO.kicked));
}

export function dragInfo(ctx) {
  const c0 = getCtx(ctx);
  const a = c0.MO.aim;
  if (!a || !a.p1) return null;
  const dx = a.p1.x - a.p0.x;
  const dy = a.p1.y - a.p0.y;
  const L = hyp(dx, dy);
  if (L < 12) return null;
  const w = c0.vecToWorld(dx, dy);
  const wl = hyp(w.x, w.y) || 1;
  return { dir: { x: w.x / wl, y: w.y / wl }, pow: clamp(L / 150, 0.05, 1) };
}

export function isShot(b, dir) {
  if (dir.x < 0.15) return false;
  const t = (105 - b.x) / dir.x;
  const y = b.y + dir.y * t;
  return y > 26 && y < 42 && t < 45;
}

export function kickParams(dir, pow, u, v, ctx) {
  const c0 = getCtx(ctx);
  const { MO, G } = c0;
  const b = MO.ball;
  const shot = isShot(b, dir);
  const sho = c0.stat('sho');
  const pas = c0.stat('pas');
  const spd =
    (shot ? (13 + sho * 0.19) * c0.musShot().spd : 8 + pas * 0.17) * (0.22 + 0.78 * pow);
  const th = clamp(0.16 + v * 0.44, -0.1, 0.74);
  const right = { x: -dir.y, y: dir.x };
  const kc = -u * (3.5 + sho * 0.055) * (0.35 + 0.65 * pow);
  if (shot) {
    const D = clamp((105 - b.x) / Math.max(0.15, dir.x), 3, 45);
    const T = D / spd;
    const Zg = clamp(0.2 + v * 3.4, 0.08, 3.6);
    const vz = Math.min(spd * 0.7, Math.max(0, (Zg - b.z + 0.5 * G * T * T) / T));
    return {
      shot,
      vx: dir.x * spd,
      vy: dir.y * spd,
      vz,
      cax: right.x * kc,
      ca: right.y * kc,
    };
  }
  const c = Math.cos(Math.max(0, th));
  return {
    shot,
    vx: dir.x * spd * c,
    vy: dir.y * spd * c,
    vz: th > 0 ? spd * Math.sin(th) : 0,
    cax: right.x * kc,
    ca: right.y * kc,
  };
}

export function simPath(kp, n, ctx) {
  const c0 = getCtx(ctx);
  const b = c0.MO.ball;
  const c = {
    x: b.x,
    y: b.y,
    z: Math.max(0.01, b.z),
    vx: kp.vx,
    vy: kp.vy,
    vz: kp.vz,
    ca: kp.ca,
    cax: kp.cax,
  };
  const out = [];
  for (let k = 0; k < n; k++) {
    stepPhys(c, 1 / 60, c0);
    out.push({ x: c.x, y: c.y, z: c.z });
    if (c.x > 105.3 || hyp(c.vx, c.vy) < 0.6) break;
  }
  return out;
}

export function thrOn(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return p && p.thr && MO.t < p.thr.t && MO.ball.intended !== p;
}

export function thrFr(ctx) {
  const c0 = getCtx(ctx);
  const WX = c0.WX;
  return WX ? (WX.k === 'rain' ? 0.55 : WX.k === 'snow' ? 1.15 : 0.75) : 0.75;
}

export function passV(v0, D, ctx) {
  const k = thrFr(ctx);
  if (k === 0.75) return v0;
  const x = (0.75 * D) / v0;
  if (x >= 0.98) return v0;
  const T = -Math.log(1 - x) / 0.75;
  return Math.min(32, (D * k) / (1 - Math.exp(-k * T)));
}

export function thrLead(p, b, ctx) {
  const c0 = getCtx(ctx);
  const r = p.thr;
  const dx = r.x - p.x;
  const dy = r.y - p.y;
  const l = hyp(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const s = c0.mateSpd() * 1.08;
  const line = onsideX(c0);
  let T = Math.max(0.7, ux > 0.15 ? (line + 3 - p.x) / (ux * s) : 0.7);
  T = Math.min(T, 2.2);
  const x = Math.min(p.x + ux * s * T, 101);
  const y = clamp(p.y + uy * s * T, 4, 64);
  return { x, y, T };
}

export function thrTick(dt, own, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, S, T } = c0;
  if (own !== MO.me || MO.static || MO.auto || MO.ai || MO.gkMode || MO.trial || MO.pso || MO.res) {
    return;
  }
  MO.thrCd = (MO.thrCd === undefined ? rr(0.6, 1.4) : MO.thrCd) - dt;
  if (MO.thrCd > 0) return;
  const line = onsideX(c0);
  const ms = MO.pl.filter(
    (p) =>
      p.team === 0 &&
      p.role === 'mate' &&
      !thrOn(p, c0) &&
      p.x > MO.me.x - 6 &&
      p.x <= line + 0.2 &&
      line - p.x < 16 &&
      p.stun <= 0
  );
  if (!ms.length || line > 97) {
    MO.thrCd = 0.5;
    return;
  }
  const p = pick(ms);
  const tx = Math.min(line + rr(10, 15), 100);
  p.thr = {
    x: tx,
    y: clamp(p.y + (34 - p.y) * 0.35 + rr(-3, 3), 4, 64),
    t: MO.t + Math.max(2.6, (tx - p.x) / (c0.mateSpd() * 1.08) + 0.4),
  };
  MO.thrCd = rr(3.2, 4.5);
  if (!S.thrH) {
    S.thrH = 1;
    c0.save();
    c0.toast(T('thrHint'));
    clearTimeout(c0.TOT);
    c0.TOT = setTimeout(() => {
      c0.$('toast').style.opacity = 0;
    }, 4200);
  }
}

export function o2Done(ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, S, cam } = c0;
  c0.setDrl('o2Ok', true);
  if (!(MO.slow > 0)) MO.zS = cam.S;
  MO.slowK = 0.5;
  MO.slow = 0.5;
  if (!M.trial && M.comp !== 'train') {
    const n = Math.round(Math.max(3, c0.fbase() * 0.0005));
    S.fans += n;
    c0.toast('👥 +' + n);
  }
  c0.fa('one_two', {});
}

export function thrDone(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  c0.setDrl('thrOk', true);
  p.thrGo = MO.t + 3.5;
  MO.thrOk = (MO.thrOk || 0) + 1;
}

export function drawThr(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, TT } = c0;
  if (MO.ball.owner !== MO.me) return;
  for (const p of MO.pl) {
    if (!thrOn(p, c0)) continue;
    const off = isOffside(p, MO.ball, c0);
    const col = off ? 'rgba(255,74,58,0.9)' : 'rgba(255,210,58,0.9)';
    const a = c0.P3(p.x, p.y, 0);
    const e = c0.P3(p.thr.x, p.thr.y, 0);
    g.save();
    g.strokeStyle = col;
    g.lineWidth = Math.max(2, a.s * 0.14);
    g.setLineDash([a.s * 0.5, a.s * 0.35]);
    g.lineDashOffset = -TT * a.s * 2;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(e.x, e.y);
    g.stroke();
    g.setLineDash([]);
    const dx = e.x - a.x;
    const dy = e.y - a.y;
    const dl = hyp(dx, dy) || 1;
    const ux = dx / dl;
    const uy = dy / dl;
    const h = a.s * 0.7;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(e.x + ux * h * 0.4, e.y + uy * h * 0.4);
    g.lineTo(e.x - ux * h - uy * h * 0.6, e.y - uy * h + ux * h * 0.6);
    g.lineTo(e.x - ux * h + uy * h * 0.6, e.y - uy * h - ux * h * 0.6);
    g.fill();
    g.lineWidth = Math.max(2, a.s * 0.12);
    g.beginPath();
    g.ellipse(a.x, a.y, a.s * 0.8, a.s * 0.4, 0, 0, 7);
    g.stroke();
    g.restore();
  }
}

export const SH_R = 0.15;

export function shZones(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (!MO || MO.ai || MO.gkMode) return [];
  if (MO.type === 'pen') return [{ k: 'cucchiaio', u: 0, v: 0.86 }];
  if (MO.type === 'fk') {
    return [
      { k: 'foglia', u: 0, v: 0.86 },
      { k: 'trivela', u: -0.86, v: 0 },
      { k: 'trivela', u: 0.86, v: 0 },
    ];
  }
  if (MO.static) return [];
  return [
    { k: 'rabona', u: 0, v: -0.86 },
    { k: 'trivela', u: -0.86, v: 0 },
    { k: 'trivela', u: 0.86, v: 0 },
  ];
}

export function shMid(dir, ctx) {
  const c0 = getCtx(ctx);
  const b = c0.MO.ball;
  if (!dir || dir.x <= 0.05) return false;
  return Math.abs(b.y + (dir.y * (105 - b.x)) / dir.x - 34) <= 1.3;
}

export function shStyle(a, dir, ctx) {
  if (!a.touch && !a.u && !a.v) return null;
  let best = null;
  let bd = SH_R;
  for (const z of shZones(ctx)) {
    const d = hyp(a.u - z.u, a.v - z.v);
    if (d < bd) {
      bd = d;
      best = z.k;
    }
  }
  if (best === 'cucchiaio' && !shMid(dir, ctx)) return null;
  return best;
}

export function shApply(st, kp, dir, a, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const me = MO.me;
  if (st === 'cucchiaio') {
    const yG = clamp(b.y + (dir.y * (105 - b.x)) / Math.max(0.15, dir.x), 32.6, 35.4);
    const v = c0.shotVel(b, yG + rn() * 0.3, rr(1.35, 1.85), 11.5, 0);
    kp.vx = v.vx;
    kp.vy = v.vy;
    kp.vz = v.vz;
    kp.ca = 0;
    kp.cax = 0;
  }
  if (st === 'rabona') {
    const an = Math.atan2(kp.vy, kp.vx) + rn() * 0.035;
    const sp = hyp(kp.vx, kp.vy);
    kp.vx = Math.cos(an) * sp;
    kp.vy = Math.sin(an) * sp;
  }
  if (st === 'foglia') {
    const zt = Math.max(0.5, clamp(0.2 + (a.v - 0.24) * 3.4, 0.08, 3.6) * 0.8);
    let lo = kp.vz * 0.4;
    let hi = kp.vz * 2.2;
    for (let it = 0; it < 18; it++) {
      const m = (lo + hi) / 2;
      const c = {
        x: b.x,
        y: b.y,
        z: Math.max(0.01, b.z),
        vx: kp.vx,
        vy: kp.vy,
        vz: m,
        ca: kp.ca,
        cax: kp.cax,
        dip: 1,
      };
      let z = null;
      for (let k = 0; k < 400; k++) {
        stepPhys(c, 1 / 60, c0);
        if (c.x >= 105) {
          z = c.z;
          break;
        }
        if (c.z <= 0 && c.vz <= 0) break;
      }
      if (z === null || z < zt) lo = m;
      else hi = m;
    }
    kp.vz = (lo + hi) / 2;
  }
  me.skill = { k: st === 'rabona' ? 'rabona' : 'shot', t: 0, d: 0.4 };
}

export function shShow(st, ctx) {
  const c0 = getCtx(ctx);
  const { MO, cam } = c0;
  const k = MO.gk;
  if (st === 'cucchiaio' && k && k.plan) {
    const stay = rand() < 0.3;
    const sd = rand() < 0.5 ? -1 : 1;
    Object.assign(
      k.plan,
      stay ? { save: true, dy: 0, y: k.y } : { save: false, dy: sd * 2.6, y: k.y + sd * 2.6 }
    );
  }
  if (!(MO.slow > 0)) MO.zS = cam.S;
  MO.slowK = 0.35;
  MO.slow = 0.9;
  c0.setDrl('sh_' + st, true);
  if (c0.DRL) c0.DRL.t = c0.TT + MO.slow + 0.7;
  c0.EXC = Math.max(c0.EXC, 0.7);
  c0.crowdRoar();
  c0.fa('shot_style', { k: st });
}

export function passTarget(dir, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  if (isShot(b, dir)) return null;
  let best = null;
  let ba = 0.4;
  for (const p of MO.pl) {
    if (p.team !== 0 || p.me || p.role === 'gk') continue;
    const tr = thrOn(p, c0);
    const L = tr ? thrLead(p, b, c0) : null;
    const lx = tr ? L.x : p.x + p.vx * 0.6;
    const ly = tr ? L.y : p.y + p.vy * 0.6;
    const dx = lx - b.x;
    const dy = ly - b.y;
    const d = hyp(dx, dy);
    if (d > 40 || d < 1.5) continue;
    const ang = Math.acos(clamp((dx * dir.x + dy * dir.y) / d, -1, 1)) - (tr ? 0.12 : 0);
    if (ang < ba) {
      ba = ang;
      best = { p, x: lx, y: ly, d, thr: tr, T: tr ? L.T : 0 };
    }
  }
  return best;
}

export function assistDir(dir, pow, ctx) {
  const c0 = getCtx(ctx);
  const t = passTarget(dir, c0);
  if (!t) return dir;
  return { x: (t.x - c0.MO.ball.x) / t.d, y: (t.y - c0.MO.ball.y) / t.d };
}

export function passMe(t, pow, ctx) {
  const c0 = getCtx(ctx);
  const { MO, G } = c0;
  const me = MO.me;
  const b = MO.ball;
  if (MO.static && !MO.kicked) b.owner = me;
  if (t.p && isOffside(t.p, b, c0)) MO.offs = MO.t + 0.55;
  const pas = c0.stat('pas');
  const e = (1.12 - pas / 100) * t.d * 0.04;
  const tx = t.x + rn() * e;
  const ty = t.y + rn() * e;
  const D = Math.max(0.5, hyp(tx - b.x, ty - b.y));
  const ux = (tx - b.x) / D;
  const uy = (ty - b.y) / D;
  let lane = 9;
  for (const r of MO.pl) {
    if (r.team !== 1 || r.role === 'gk') continue;
    const rx = r.x - b.x;
    const ry = r.y - b.y;
    const pp = rx * ux + ry * uy;
    if (pp > 1 && pp < D - 1) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
  }
  const lob = t.thr ? pow > 0.85 || (lane < 1.2 && D > 8) : pow > 0.7 || (lane < 1.2 && D > 8);
  MO.lastKick = { type: 'foot', dist: hyp(105 - b.x, 34 - b.y), curl: false };
  release(me, c0);
  if (t.thr) {
    const k = thrFr(c0);
    const Ta = Math.max(0.5, (t.T || 1) + 0.1);
    if (lob) {
      const T = Math.min(Ta, 0.8 + D / 26);
      const D2 = Math.max(1, D - 2.5);
      b.vx = (ux * D2) / T;
      b.vy = (uy * D2) / T;
      b.vz = (G * T) / 2;
      b.land = { x: b.x + ux * D2, y: b.y + uy * D2 };
    } else {
      const v0 = clamp((D * k) / (1 - Math.exp(-k * Ta)), 7, 27);
      b.vx = ux * v0;
      b.vy = uy * v0;
      b.vz = 0.2;
    }
  } else if (lob) {
    const T = 0.65 + D / 28;
    b.vx = (ux * D) / T;
    b.vy = (uy * D) / T;
    b.vz = (G * T) / 2;
    b.land = { x: tx, y: ty };
  } else {
    const v0 = passV(Math.min(26, 6 + 0.8 * D), D, c0);
    b.vx = ux * v0;
    b.vy = uy * v0;
    b.vz = 0.3;
  }
  b.intended = t.p;
  b.tx = tx;
  b.ty = ty;
  b.thrP = t.thr ? t.p : null;
  MO.o2 = { p: t.p, t: MO.t };
  if (t.thr && t.p) t.p.thr = null;
  if (lob) windAim(b, 0.65 + D / 28, c0);
  b.lastPasser = me;
  b.z = Math.max(0.01, b.z);
  MO.contact = null;
  MO.aim = null;
  MO.meT = null;
  c0.sfx('kick');
  c0.setHint();
}

export function shotCtx(me, b, a, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const D = hyp(105 - b.x, 34 - b.y);
  const sp = Math.min(8, hyp(me.vx || 0, me.vy || 0));
  let pr = 0;
  for (const d of MO.pl) {
    if (d.team !== 1 || d.role === 'gk') continue;
    const e = hyp(d.x - me.x, d.y - me.y);
    if (e < 3.2) pr = Math.max(pr, 1 - e / 3.2);
  }
  const pw = 0.65 + 0.75 * a.pow * a.pow;
  const f = clamp(
    (0.3 + D / 20) * pw * (1 + sp * 0.05) * (1 + pr * 0.8) * (b.z > 0.3 ? 1.25 : 1),
    0.4,
    3.5
  );
  return { f, D, pr, sp };
}

export function shotNoise(kp, sc, sk, a) {
  const sp = hyp(kp.vx, kp.vy);
  if (sp < 0.1) return;
  const bo = 1 + 0.07 * clamp((a.pow - 0.8) / 0.2, 0, 1);
  kp.vx *= bo;
  kp.vy *= bo;
  const mk =
    clamp(0.012 + (sc.f - 0.8) * 0.03, 0, 0.16) *
    clamp(1.35 - sk / 100, 0.4, 1.2) *
    (a.perf ? 0.3 : 1);
  let rot = 0;
  if (rand() < mk) {
    rot = (rand() < 0.5 ? -1 : 1) * rr(0.12, 0.34);
    if (rand() < 0.5) kp.vz += rr(0.6, 2.4);
  }
  kp.vz = Math.max(0, kp.vz + rn() * sp * 0.025 * Math.max(0, sc.f - 0.5));
  const c = Math.cos(rot);
  const n = Math.sin(rot);
  const x = kp.vx;
  const y = kp.vy;
  kp.vx = x * c - y * n;
  kp.vy = x * n + y * c;
  kp.ca += rn() * 0.35 * sc.f;
  kp.cax += rn() * 0.35 * sc.f;
}

export function kickMe(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  if (MO.bkSw) return;
  if (MO.contact && MO.contact.type === 'bike' && !MO.bkGo && MO.me) {
    MO.bkSw = { t: 0, a: MO.aim };
    MO.aim = null;
    MO.me.bike = { t: 0, st: 'swing' };
    c0.sfx('whoosh');
    return;
  }
  const a = MO.aim;
  const me = MO.me;
  const b = MO.ball;
  if (MO.static && !MO.kicked) b.owner = me;
  let sc = null;
  const dir0 = assistDir(a.dir, a.pow, c0);
  const vol = !!MO.contact;
  const bike = vol && MO.contact.type === 'bike';
  const shot = isShot(b, dir0);
  const sk = shot ? c0.stat('sho') : c0.stat('pas');
  const err =
    (1.12 - sk / 100) *
    0.08 *
    (shot ? c0.morF() * c0.musShot().err : 1) *
    (MO.type === 'pen' ? 0.8 : 1) *
    (vol ? 1.6 : 1) *
    (bike ? 1.35 : 1) *
    (a.xh ? clamp(0.3 + (hyp(105 - b.x, 34 - b.y) - 18) * 0.035, 0.3, 1.2) : 1) *
    (a.perf ? 0.55 : 1) *
    (shot ? (sc = shotCtx(me, b, a, c0)).f : 1);
  const ang = Math.atan2(dir0.y, dir0.x) + rn() * err;
  const dir = { x: Math.cos(ang), y: Math.sin(ang) };
  if (bike) {
    me.bike = { t: 0, st: 'kick' };
    MO.slow = 1.3;
    MO.slowK = 0.3;
  }
  const st = shot && !vol ? shStyle(a, dir0, c0) : null;
  MO.lastKick = {
    type: bike ? 'bike' : vol ? 'volley' : 'foot',
    dist: hyp(105 - b.x, 34 - b.y),
    curl: Math.abs(a.u) > 0.35,
    st,
  };
  const kp = kickParams(
    dir,
    Math.min(1, a.pow * (1 + rn() * 0.03) * (vol ? 0.92 : 1) * (a.perf ? 1.05 : 1)),
    a.u,
    a.v,
    c0
  );
  if (st) shApply(st, kp, dir0, a, c0);
  else if (kp.shot && !vol && sc) shotNoise(kp, sc, sk, a);
  const z0 = Math.max(0.01, b.z);
  if (vol) c0.IMP = { x: b.x, y: b.y, z: z0, t: 0.25 };
  if (!vol && !MO.static && b.owner === me) {
    b.x = me.x + dir.x * 0.4 + 0.2;
    b.y = me.y + dir.y * 0.4 + 0.3;
  } else if (vol && !bike && hyp(b.x - me.x, b.y - me.y) < 1.6) {
    me.x = b.x - dir.x * 0.5;
    me.y = b.y - dir.y * 0.5;
  }
  release(me, c0);
  b.vx = kp.vx;
  b.vy = kp.vy;
  b.vz = kp.vz;
  b.ca = kp.ca;
  b.cax = kp.cax;
  b.z = z0;
  b.lastPasser = me;
  MO.contact = null;
  if (kp.shot) {
    b.shot = true;
    b.shooter = me;
    MO.lastShooter = me;
    MO.shots++;
    b.dip = st === 'foglia' ? 1 : 0;
    try {
      c0.banner(a.perf ? T('bPerf') : '', Math.round(hyp(kp.vx, kp.vy, kp.vz) * 3.6) + ' km/h', 1);
      if (a.perf) c0.sfx('level');
    } catch (e) {}
    for (const d of MO.pl) if (d.wall) d.jump = 0.6;
    c0.planGK();
    if (st) shShow(st, c0);
    c0.sfx('shot');
    try {
      if (!st && MO.type !== 'pen' && !vol) {
        const end = (pa) => {
          for (const q of pa) if (q.x >= 105) return q;
          return null;
        };
        const kI = kickParams(dir0, a.pow, a.u, a.v, c0);
        const qa = end(simPath(kI, 240, c0));
        const qr = end(simPath(kp, 240, c0));
        if (
          qa &&
          qr &&
          Math.abs(qa.y - 34) > 2.3 &&
          Math.abs(qa.y - 34) < 3.7 &&
          qa.z < 2.44 &&
          Math.abs(qr.y - 34) < Math.abs(qa.y - 34) - 0.6
        ) {
          MO.imp = 1;
          c0.toastShot(T('shotImp', { n: c0.stat('sho') }));
        }
      }
    } catch (e) {}
  } else {
    const path = simPath(kp, 150, c0);
    let best = null;
    let bd = 6;
    for (const p of MO.pl) {
      if (p.team !== 0 || p.me) continue;
      for (let i = 0; i < path.length; i += 3) {
        const q = path[i];
        if (q.z > 2.2) continue;
        const d = hyp(q.x - p.x, q.y - p.y) - (i / 60) * 5;
        if (d < bd) {
          bd = d;
          best = { p, q };
        }
      }
    }
    if (best) {
      b.intended = best.p;
      b.tx = best.q.x;
      b.ty = best.q.y;
    }
    c0.sfx('kick');
  }
  MO.aim = null;
  MO.meT = null;
  c0.setHint();
}

export function headParams(dir, pow, ctx) {
  const c0 = getCtx(ctx);
  const sho = c0.stat('sho');
  const spd = (9.5 + sho * 0.14) * (0.5 + 0.5 * pow) * c0.musShot().spd;
  return {
    shot: isShot(c0.MO.ball, dir),
    vx: dir.x * spd,
    vy: dir.y * spd,
    vz: 1.4 - 3 * pow,
    ca: 0,
    cax: 0,
  };
}

export function kickHead(dir, pow, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  MO.headed = true;
  MO.lastKick = { type: 'head', dist: hyp(105 - MO.ball.x, 34 - MO.ball.y), curl: false };
  const b = MO.ball;
  const me = MO.me;
  const sho = c0.stat('sho');
  const err = (1.15 - sho / 100) * 0.11 * c0.morF() * c0.musShot().err * fkh('he', c0);
  const ang = Math.atan2(dir.y, dir.x) + rn() * err;
  const d = { x: Math.cos(ang), y: Math.sin(ang) };
  const kp = headParams(d, pow, c0);
  const z0 = Math.max(1.2, b.z);
  release(me, c0);
  me.kick = 0;
  if (me.jump <= 0) me.jump = 0.3;
  me.head = 1;
  c0.IMP = { x: b.x, y: b.y, z: z0, t: 0.3 };
  c0.sfx('header');
  b.vx = kp.vx;
  b.vy = kp.vy;
  b.vz = kp.vz;
  b.z = z0;
  b.lastPasser = me;
  MO.contact = null;
  MO.aim = null;
  if (kp.shot) {
    b.shot = true;
    b.shooter = me;
    MO.lastShooter = me;
    MO.shots++;
    c0.planGK();
    c0.sfx('shot');
  } else {
    c0.sfx('kick');
  }
  c0.setHint();
}

export function snowHalo(f, ctx) {
  const c0 = getCtx(ctx);
  const { WX, g } = c0;
  if (!(WX && WX.k === 'snow')) return f();
  g.save();
  g.shadowColor = 'rgba(6,10,30,0.95)';
  g.shadowBlur = 5;
  try {
    f();
  } finally {
    g.restore();
  }
}

export function drawAim(ctx) {
  snowHalo(() => drawAim0(ctx), ctx);
}

export function drawAim0(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g } = c0;
  if (!MO || !MO.aim || MO.aim.st === 'xh') return;
  const a = MO.aim;
  const b = MO.ball;
  let dir;
  let pow;
  let u = 0;
  let v = 0;
  if (a.st === 'drag') {
    const d = dragInfo(c0);
    if (!d) return;
    dir = d.dir;
    pow = d.pow;
  } else {
    dir = a.dir;
    pow = a.pow;
    u = a.u;
    v = a.v;
  }
  const kp =
    MO.contact && MO.contact.type === 'header'
      ? headParams(dir, pow, c0)
      : kickParams(assistDir(dir, pow, c0), pow, u, v, c0);
  const path = simPath(kp, a.st === 'spot' ? 110 : 80, c0);
  const sh = kp.shot;
  g.fillStyle = sh ? '#ffd23a' : '#7dffa8';
  for (let i = 0; i < path.length; i += 3) {
    const q = c0.P3(path[i].x, path[i].y, path[i].z + 0.11);
    g.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3);
  }
  for (let i = 0; i < path.length; i += 6) {
    const q = c0.P3(path[i].x, path[i].y, 0);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(Math.round(q.x) - 1, Math.round(q.y), 2, 1);
  }
  if (sh && !(MO.contact && MO.contact.type === 'header')) {
    drawShotTarget(path, a.st === 'spot', c0);
  }
  if (a.st === 'drag') {
    const q = c0.P3(b.x, b.y, 0.2);
    const e = {
      x: q.x + (a.p1.x - a.p0.x) * 0.6,
      y: q.y + (a.p1.y - a.p0.y) * 0.6,
    };
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(q.x, q.y);
    g.lineTo(e.x, e.y);
    g.stroke();
    const pc = Math.round(pow * 100);
    const bx = e.x + 8;
    const by = e.y - 18;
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

export function drawShotTarget(path, live, ctx) {
  const c0 = getCtx(ctx);
  const { MO, g } = c0;
  const b = MO.ball;
  const k = path.findIndex((p) => p.x >= 105);
  if (k < 0) return;
  const p0 = path[Math.max(0, k - 1)];
  const p1 = path[k];
  const f = p1.x > p0.x ? (105 - p0.x) / (p1.x - p0.x) : 0;
  const y = p0.y + (p1.y - p0.y) * f;
  const z = Math.max(0, p0.z + (p1.z - p0.z) * f);
  const vol = !!MO.contact;
  const err =
    (1.12 - c0.stat('sho') / 100) *
    0.08 *
    c0.morF() *
    c0.musShot().err *
    (MO.type === 'pen' ? 0.8 : 1) *
    (vol ? 1.6 : 1);
  const r = clamp(err * hyp(105 - b.x, y - b.y), 0.25, 2.5);
  const on = y > 30.6 && y < 37.4 && z < 2.3;
  const col = on ? 'rgba(255,210,58,' : 'rgba(229,72,77,';
  g.fillStyle = col + '0.18)';
  g.strokeStyle = col + (live ? '0.95)' : '0.7)');
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const an = (i / 24) * Math.PI * 2;
    const q = c0.P3(105, y + Math.cos(an) * r, Math.max(0, z + Math.sin(an) * r * 0.45));
    if (i) g.lineTo(q.x, q.y);
    else g.moveTo(q.x, q.y);
  }
  g.closePath();
  g.fill();
  g.stroke();
  const c = c0.P3(105, y, z);
  g.fillStyle = col + '1)';
  g.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 2, 4, 4);
}

export const HGS = 5;

export function hgPend(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  return (
    !MO.res &&
    !MO.rp &&
    !MO.injS &&
    !MO.cel &&
    ((MO.contact && MO.contact.type !== 'save') ||
      !!MO.aim ||
      (MO.static && !MO.kicked && !(b.owner && b.owner !== MO.me)))
  );
}

export function hgTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (!SS(c0)) {
    MO.hg = 0;
    return;
  }
  if (hgPend(c0)) {
    MO.hg = (MO.hg || 0) + rdt;
    const s = Math.ceil(HGS - MO.hg);
    if (s !== MO.hgS) {
      MO.hgS = s;
      if (s <= 3 && s > 0) c0.sfx('tick');
    }
    if (MO.hg >= HGS) hgFire(c0);
  } else if (MO.ball.owner !== MO.me) {
    MO.hg = 0;
    MO.hgS = 0;
  }
}

export function hgFire(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const b = MO.ball;
  MO.hg = 0;
  MO.hgS = 0;
  c0.PD = null;
  c0.JSH = null;
  c0.toast('⌛ ' + T('hgLate'));
  c0.fa('hourglass_miss', { mt: MO.type });
  const sd = rand() < 0.5 ? -1 : 1;
  const Y = 34 + sd * rr(5.5, 9);
  const dx = 105 - b.x;
  const dy = Y - b.y;
  const l = hyp(dx, dy) || 1;
  let dir = { x: dx / l, y: dy / l };
  let pow = 1;
  if (MO.contact && MO.contact.type === 'header') {
    MO.aim = null;
    kickHead(dir, 0.8, c0);
    return;
  }
  if (!isShot(b, dir)) {
    const tx = rr(84, 88);
    const ty = 34 + (b.y < 34 ? -1 : 1) * rr(12, 18);
    const ex = tx - b.x;
    const ey = ty - b.y;
    const el = hyp(ex, ey) || 1;
    dir = { x: ex / el, y: ey / el };
    pow = 0.35;
  }
  MO.aim = { st: 'spot', dir, pow, u: 0, v: 0, touch: false };
  kickMe(c0);
}

export function drawHG(ctx) {
  const c0 = getCtx(ctx);
  const { MO, W, H, g } = c0;
  if (!MO || !SS(c0) || !hgPend(c0)) return;
  const left = Math.max(0, HGS - (MO.hg || 0));
  const f = left / HGS;
  const x = W / 2;
  const y = Math.round(H * 0.2);
  const r = 26;
  g.save();
  g.fillStyle = 'rgba(4,8,20,0.78)';
  g.beginPath();
  g.arc(x, y, r + 6, 0, 7);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = f < 0.4 ? '#e5484d' : '#ffd23a';
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
  g.stroke();
  g.font = 'bold 22px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText('⌛' + Math.ceil(left), x, y + 1);
  g.restore();
}

export function xhPos(a) {
  const t = a.el * a.w * a.dr;
  let Y;
  let Z;
  if (a.k === 'h') {
    Y = 34 + 4.2 * Math.sin(t + a.ph);
    Z = 1.3 + 0.75 * Math.sin(t * 0.37 + a.ph2);
  } else if (a.k === 'v') {
    Z = 1.45 + 1.38 * Math.sin(t + a.ph);
    Y = 34 + 3.3 * Math.sin(t * 0.33 + a.ph2);
  } else if (a.k === 'd') {
    const u = Math.sin(t + a.ph);
    Y = 34 + 4.2 * u;
    Z = 1.45 + 1.3 * u * a.sg + 0.08 * Math.sin(t * 2.1);
  } else {
    Y = 34 + 4.2 * Math.sin(t + a.ph);
    Z = 1.45 + 1.32 * Math.sin(t * 1.6 + a.ph2);
  }
  if (a.head) Z = 1.2;
  return { Y, Z: Math.max(0.1, Z) };
}

export function xhFire(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const a = MO.aim;
  if (!a || a.st !== 'xh') return;
  const { Y, Z } = xhPos(a);
  const b = MO.ball;
  const dx = 105 - b.x;
  const dy = Y - b.y;
  const l = hyp(dx, dy) || 1;
  const dir = { x: dx / l, y: dy / l };
  c0.sfx('click');
  if (a.head) {
    MO.aim = null;
    kickHead(dir, a.pow, c0);
    return;
  }
  MO.aim = {
    st: 'spot',
    dir,
    pow: a.pow,
    u: 0,
    v: (Z - 0.05) / 3.4,
    touch: false,
    xh: true,
    perf: a.perf,
  };
  kickMe(c0);
}

export function slideHelpDeck(next, ctx) {
  const c0 = getCtx(ctx);
  try {
    localStorage.setItem('ps_slhelp', '1');
  } catch (e) {}
  c0.fa('slide_help', {});
  return {
    pause: true,
    closable: false,
    cards: [
      {
        art: 'item',
        data: { em: '👆' },
        cls: 'jh',
        title: sx('helpT', c0),
        raw: true,
        text: '<p>' + sx('helpD', c0).split('|').map(c0.esc).join('<br>') + '</p>',
        btns: [
          {
            l: '👍 ' + sx('ok', c0),
            cls: 'hot',
            fn: () => (next ? { deck: typeof next === 'function' ? next() : next } : null),
          },
        ],
      },
    ],
  };
}

export function spotGeom(ctx) {
  const c0 = getCtx(ctx);
  return { x: 96, y: c0.H / 2 + 20, r: 60 };
}

export function drawSpot(ctx) {
  snowHalo(() => drawSpot0(ctx), ctx);
}

export function drawSpot0(ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, W, g, TT, T } = c0;
  const c = spotGeom(c0);
  const a = MO.aim;
  g.fillStyle = 'rgba(15,26,51,0.95)';
  g.beginPath();
  g.arc(c.x, c.y, c.r + 16, 0, 7);
  g.fill();
  const gr = g.createRadialGradient(c.x - c.r * 0.35, c.y - c.r * 0.4, c.r * 0.1, c.x, c.y, c.r);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, '#c9ccd6');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(c.x, c.y, c.r, 0, 7);
  g.fill();
  g.fillStyle = '#1d2030';
  const pent = (px, py, s) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const an = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      g.lineTo(px + Math.cos(an) * s, py + Math.sin(an) * s);
    }
    g.fill();
  };
  pent(c.x, c.y, c.r * 0.24);
  for (let i = 0; i < 5; i++) {
    const an = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    pent(c.x + Math.cos(an) * c.r * 0.78, c.y + Math.sin(an) * c.r * 0.78, c.r * 0.17);
  }
  g.strokeStyle = 'rgba(0,0,0,0.15)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(c.x - c.r, c.y);
  g.lineTo(c.x + c.r, c.y);
  g.moveTo(c.x, c.y - c.r);
  g.lineTo(c.x, c.y + c.r);
  g.stroke();
  for (const z of shZones(c0)) {
    const zx = c.x + z.u * c.r;
    const zy = c.y + z.v * c.r;
    const pu = 0.55 + Math.abs(Math.sin(TT * 3)) * 0.35;
    const on =
      a.touch && hyp(a.u - z.u, a.v - z.v) < SH_R && (z.k !== 'cucchiaio' || shMid(a.dir, c0));
    g.fillStyle = on ? 'rgba(255,210,58,0.95)' : 'rgba(255,210,58,' + pu * 0.6 + ')';
    g.beginPath();
    g.arc(zx, zy, c.r * SH_R, 0, 7);
    g.fill();
    g.strokeStyle = '#15171c';
    g.lineWidth = 2;
    g.stroke();
    if (z.u < -0.3) continue;
    const lb = T('sh_' + z.k)
      .replace(/[!！ ]+$/, '')
      .toUpperCase();
    const lx = c.x + Math.sqrt(Math.max(0, 1 - z.v * z.v)) * c.r + 18;
    const ly = zy;
    g.font = 'bold 12px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(4,8,20,0.95)';
    g.strokeText('★ ' + lb, lx, ly);
    g.fillStyle = '#ffd23a';
    g.fillText('★ ' + lb, lx, ly);
  }
  g.fillStyle = '#fff';
  g.font = 'bold 10px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('▲ ' + T('lowShot'), c.x, c.y - c.r - 9);
  g.fillText('▼ ' + T('highShot'), c.x, c.y + c.r + 9);
  const shot = isShot(MO.ball, a.dir);
  if (!shZones(c0).length) g.fillText('◀ ▶ ' + T('curlL'), c.x + c.r + 40, c.y);
  if (shot && !MO.aim.touch && M && M.trial) {
    const rv = 0.12;
    const qx = c.x;
    const qy = c.y + rv * c.r;
    const pu = 0.6 + Math.abs(Math.sin(TT * 4)) * 0.4;
    g.fillStyle = 'rgba(47,179,90,' + pu + ')';
    g.beginPath();
    g.arc(qx, qy, 9, 0, 7);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(qx, qy, 9, 0, 7);
    g.stroke();
    const w2 = Math.min(W * 0.34, 260);
    const x0 = c.x + c.r + 22;
    const words = T('shotTip').split(' ');
    const lines = [];
    g.font = 'bold 11px sans-serif';
    let line = '';
    for (const wd of words) {
      if (g.measureText(line + wd).width > w2 && line) {
        lines.push(line);
        line = '';
      }
      line += wd + ' ';
    }
    lines.push(line);
    const hh = lines.length * 14 + 10;
    const y0 = Math.max(48, c.y - c.r - hh + 4);
    g.fillStyle = 'rgba(4,8,20,0.78)';
    g.fillRect(x0 - 6, y0 - 4, w2 + 12, hh);
    g.strokeStyle = 'rgba(47,179,90,0.9)';
    g.lineWidth = 1.5;
    g.strokeRect(x0 - 6, y0 - 4, w2 + 12, hh);
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    lines.forEach((l, i) => g.fillText(l, x0, y0 + 3 + i * 14));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
  }
  const px = c.x + a.u * c.r;
  const py = c.y + a.v * c.r;
  g.strokeStyle = '#e5484d';
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(px, py, 7, 0, 7);
  g.stroke();
  g.beginPath();
  g.moveTo(px - 11, py);
  g.lineTo(px + 11, py);
  g.moveTo(px, py - 11);
  g.lineTo(px, py + 11);
  g.stroke();
  const pc = Math.round(a.pow * 100);
  g.fillStyle = '#ffc83d';
  g.font = 'bold 12px sans-serif';
  g.fillText(pc + '%', c.x, c.y + c.r + 24);
}

export function setContact(p, ctx) {
  const c0 = getCtx(ctx);
  const c = spotGeom(c0);
  let u = (p.x - c.x) / c.r;
  let v = (p.y - c.y) / c.r;
  const l = hyp(u, v);
  if (l > 0.92) {
    u *= 0.92 / l;
    v *= 0.92 / l;
  }
  c0.MO.aim.u = u;
  c0.MO.aim.v = v;
}
