// src/rules/fouls.js — Faltas, cartões, reinícios, escanteios, jogadas livres e gols (Fase 5)
// Extraído de www/index.html mantendo assinatura e comportamento idênticos ao original.

import { faOffLine, faOffCheck } from './offside.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export const FAC = [
  [-18, 0.035],
  [-15, 0.04],
  [-8, 0.095],
  [0, 0.169],
  [8, 0.25],
  [15, 0.33],
  [18, 0.34],
];

export function ambRestart(dt, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const phys = (c0 && c0.phys) || globalThis.phys;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;

  const b = A.ball;
  const r = A.rs;
  if (!r.on) {
    phys(b, dt);
    if (A.t - r.t0 > 0.12) {
      r.on = 1;
      b.owner = null;
      b.x = r.x;
      b.y = r.y;
      b.z = 0;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      b.shot = false;
      b.intended = null;
    }
    return;
  }

  if (A.t - r.t0 > 0.5) {
    const q = r.p;
    const k = Math.min(1, dt * 2.5);
    q.x += (r.x - q.x) * k;
    q.y += (r.y - q.y) * k;
  }
  const got = hyp(r.p.x - r.x, r.p.y - r.y) < 1.1 || A.t - r.t0 > 1.6;
  if (r.thr) {
    if (!r.hold && got) {
      r.hold = A.t;
      r.p.thrIn = 1;
      r.p.x = r.x;
      r.p.y = r.y;
      r.p.thrY = r.y < 34 ? 1 : -1;
      b.thrHold = 1;
    }
    if (r.hold) {
      b.x = r.p.x;
      b.y = r.p.y;
      b.z = 2.2;
      if (A.t - r.hold > (M && M.fullTeam ? 3 : 0.25)) {
        ambThrow(A, r, c0);
      }
    }
    return;
  }
  if (got) {
    A.rs = null;
    ambGive(r.p, r.p.x, r.p.y);
  }
}

export function ambThrow(A, r, ctx) {
  const c0 = getCtx(ctx);
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const pick = (c0 && c0.pick) || globalThis.pick || ((arr) => arr[0]);
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const ambPass = (c0 && c0.ambPass) || globalThis.ambPass;

  const p = r.p;
  const b = A.ball;
  const ms = A.pl
    .filter((q) => q.team === p.team && q !== p && q.role !== 'gk')
    .map((q) => ({ q, d: hyp(q.x - p.x, q.y - p.y) }));
  const near = ms.filter((o) => o.d > 5 && o.d < 20);
  const m = (near.length ? pick(near) : ms.sort((a, c) => a.d - c.d)[0]).q;

  A.rs = null;
  b.thrHold = 0;
  p.thrIn = 0;
  p.thrArm = 0.3;
  p.thrY = 0;
  ambGive(p, p.x, p.y);
  A.noOffT = A.t + 0.2;
  const s = A.scr;
  const no = s && s.noOff;
  if (s) {
    s.noOff = 1;
    if (s.recT) s.recT = A.t;
  }
  ambPass(p, m, true);
  if (s) s.noOff = no;
  p.kick = 0;
  b.z = 2.1;
}

export function ambCard(p, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const setActivePlayer = (c0 && c0.setActivePlayer) || globalThis.setActivePlayer || (() => {});

  const rc = p.rec;
  if (!rc) return 0;
  const r = rand();
  let red = r < 0.015;
  if (!red && r >= 0.22) return 0;
  if (!red) {
    rc.yc++;
    if (rc.yc >= 2) red = true;
  }
  if (p.name) rc.name = p.name;
  const nm = rc.name || (rc.team === 0 ? 'Seu time' : 'Adversário') + ' ' + ((rc.slot % 11) + 1);
  M.reg = M.reg || [];
  M.reg[rc.slot] = rc;
  rc.log.push({ m: Math.floor(M.min || 0), c: red ? 'R' : 'Y' });
  if (red) rc.red = true;
  if (GS === 'match') {
    banner((red ? '🟥 ' : '🟨 ') + T(red ? 'cm_red' : 'cm_yellow', { a: nm }), '', 1.8);
    sfx('whistle2');
  }
  if (red) {
    A.pl = A.pl.filter((q) => q !== p);
    if (M.ftMe === p) {
      M.ftMe = null;
      let n = null;
      let nd = 1e9;
      for (const q of A.pl) {
        if (q.team !== 0 || q.role === 'gk') continue;
        const d = hyp(q.x - A.ball.x, q.y - A.ball.y);
        if (d < nd) {
          nd = d;
          n = q;
        }
      }
      if (n) setActivePlayer(n);
    }
    return 2;
  }
  return 1;
}

export function ambApplyReds(ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  if (A) A.pl = A.pl.filter((q) => !(q.rec && q.rec.red));
}

export function ambCardsTxt(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  if (!M || !M.reg) return '';
  let o = '';
  for (const rc of M.reg) {
    if (!rc || !rc.log.length) continue;
    const nm = rc.name || (rc.team === 0 ? 'Seu time' : 'Adversário') + ' ' + ((rc.slot % 11) + 1);
    o +=
      '<br>' +
      rc.log.map((e) => (e.c === 'R' ? '🟥' : '🟨') + ' ' + e.m + "'").join(' ') +
      ' ' +
      esc(nm);
  }
  return o;
}

export function ambFoul(p, own, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  if (!(M && M.fullTeam) || A.scr || A.fkLock > A.t) return false;
  if (toU(own.team, own.x) > 88 && Math.abs(own.y - 34) < 21) return false;
  A.fkLock = A.t + 4;
  ambGive(own, own.x, own.y);
  A.fkP = own;
  A.fkT = A.t + 1.4;

  const gx = fromU(own.team, 105);
  const dx = gx - own.x;
  const dy = 34 - own.y;
  const dl = hyp(dx, dy) || 1;
  const ux = dx / dl;
  const uy = dy / dl;
  const near = toU(own.team, own.x) > 62;
  const O = A.pl
    .filter((q) => q.team !== own.team && q.role !== 'gk')
    .sort((a, c) => hyp(a.x - own.x, a.y - own.y) - hyp(c.x - own.x, c.y - own.y));

  O.forEach((q, i) => {
    const d = hyp(q.x - own.x, q.y - own.y);
    if (near && i < 3) {
      q.x = own.x + ux * 9.15 - uy * (i - 1) * 0.65;
      q.y = own.y + uy * 9.15 + ux * (i - 1) * 0.65;
      q.frz = A.t + 1.8;
    } else if (d < 9.15) {
      const a = Math.atan2(q.y - own.y, q.x - own.x);
      q.x = clamp(own.x + Math.cos(a) * 9.6, 0.5, 104.5);
      q.y = clamp(own.y + Math.sin(a) * 9.6, 0.5, 67.5);
      q.frz = A.t + 1.8;
    }
    q.aslide = null;
  });

  const cd = ambCard(p, c0);
  if (GS === 'match') {
    sfx('whistle1');
    if (!cd) banner(T('mt_fk'), '', 1.2);
  }
  return true;
}

export function ambTackleWin(p, own, ctx) {
  const c0 = getCtx(ctx);
  if (faFoul(p, own, c0)) return;
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const ambOv = (c0 && c0.ambOv) || globalThis.ambOv || (() => 60);
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const ambPass = (c0 && c0.ambPass) || globalThis.ambPass;
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});
  const mgrMatch = (c0 && c0.mgrMatch) || globalThis.mgrMatch || (() => false);
  const rate = (c0 && c0.rate) || globalThis.rate || (() => {});

  if (
    !(A.scr && A.scr.rec) &&
    rand() > clamp(0.62 + (ambOv(p) - ambOv(own)) / 70 - (own.drb > 0 ? 0.2 : 0), 0.2, 0.95)
  ) {
    ambTackleMiss(p, own, c0);
    return;
  }

  const dx = own.x - p.x;
  const dy = own.y - p.y;
  const dl = hyp(dx, dy) || 1;
  {
    const v = rand();
    const k = v < 0.35 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3;
    const sp = [7, 8.5, 4, 3.5][k];
    p.aslide = {
      t: 0,
      vx: (dx / dl) * sp,
      vy: (dy / dl) * sp,
      T: [0.55, 0.75, 0.4, 0.35][k],
      k: k > 1 ? k : 0,
    };
    if (GS === 'match' && c0) {
      c0.SHK = Math.max(c0.SHK || 0, k < 2 ? 0.25 : 0.12);
    }
    if (k === 3) {
      own.x = clamp(own.x + (dx / dl) * 0.5, 0, 105);
      own.y = clamp(own.y + (dy / dl) * 0.5, 0, 68);
    }
  }
  p.tkcd = 1.6;
  if (A.scr && A.scr.t === own.team && !A.scr.goal && !A.scr.shot) {
    A.scr.recT = A.t;
  }
  ambGive(p, p.x, p.y);

  let m = null;
  let md = 1e9;
  for (const q of A.pl) {
    if (q.team !== p.team || q === p || q.role === 'gk') continue;
    const d = hyp(q.x - p.x, q.y - p.y);
    const fw = toU(p.team, q.x) - toU(p.team, p.x);
    if (d < 5 || d > 28) continue;
    const sc = d - fw * 0.4;
    if (sc < md) {
      md = sc;
      m = q;
    }
  }
  if (m) ambPass(p, m, false);
  p.kick = 0.3;

  if (GS === 'match') {
    sfxQ('tackle');
    if (toU(own.team, own.x) > 80) sfxQ('ooh');
    if (mgrMatch() && M && M.ph === 'sim') {
      if (p.team === 0 && p.ref) rate(p.ref, 0.06);
      M.st2.tk = M.st2.tk || [0, 0];
      M.st2.tk[p.team]++;
    }
  }
}

export function ambTackleMiss(p, own, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const ambOv = (c0 && c0.ambOv) || globalThis.ambOv || (() => 60);
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const dx = own.x - p.x;
  const dy = own.y - p.y;
  const dl = hyp(dx, dy) || 1;
  p.aslide = { t: 0, vx: (dx / dl) * 8.5, vy: (dy / dl) * 8.5 };
  p.tkcd = 2.2;
  own.y = clamp(own.y + (dy > 0 ? 0.35 : -0.35), 1, 67);
  if (GS === 'match') sfxQ('whoosh');
  if (M && M.fullTeam && !A.scr && rand() < clamp(0.05 + (60 - ambOv(p)) / 500, 0.02, 0.1)) {
    ambFoul(p, own, c0);
  }
}

export function evGoal(t, ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const S = c0 ? c0.S : globalThis.S;
  const GS = c0 ? c0.GS : globalThis.GS;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const setupAmb = (c0 && c0.setupAmb) || globalThis.setupAmb || (() => {});
  const tifoGoal = (c0 && c0.tifoGoal) || globalThis.tifoGoal || (() => {});
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const crowdRoar = (c0 && c0.crowdRoar) || globalThis.crowdRoar || (() => {});
  const toast = (c0 && c0.toast) || globalThis.toast || (() => {});
  const playsMoments = (c0 && c0.playsMoments) || globalThis.playsMoments || (() => false);
  const tlAdd = (c0 && c0.tlAdd) || globalThis.tlAdd || (() => {});
  const updSB = (c0 && c0.updSB) || globalThis.updSB || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  let am = null;
  if (GS === 'match' && c0) c0.SHK = 0.7;
  M.sc[t]++;
  setupAmb(M.k0, M.k1, 1 - t);
  if (t === 0) {
    tifoGoal();
    if (c0) c0.EXC = 0.8;
    sfx('goal');
    crowdRoar();
    toast(T('scores', { t: M.usName }));
    if (
      playsMoments() &&
      S &&
      S.pos !== 'GK' &&
      !M.out &&
      !M.injDone &&
      !(M.bench && !M.bench.in) &&
      !M.fullTeam &&
      rand() < 0.14
    ) {
      M.st.a++;
      am = 'a';
      toast(T('youAssist'));
    }
  } else {
    sfx('ooh');
    toast(T('scores', { t: M.oppName }));
  }
  tlAdd(t, am);
  M.wait = 1;
  updSB();
}

export function faAdv(t, ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  if (!M) return 0;
  const d = clamp((M.us || 60) - (M.oppStr || 60), -18, 18);
  return t === 0 ? d : -d;
}

export function faAim(gk, d, t, ctx) {
  const c0 = getCtx(ctx);
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const att = Math.exp(faAdv(t, c0) / 16);
  const Y0 = gk && gk.y > 34 ? rr(30.9, 32.6) : rr(35.4, 37.1);
  const sd = (0.45 + d * 0.055) / att;
  return Y0 + (rand() + rand() + rand() - 1.5) * sd * 1.6;
}

export function faZ(d, t, ctx) {
  const c0 = getCtx(ctx);
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const att = Math.exp(faAdv(t, c0) / 25);
  return clamp(rr(0.25, 1.9) + ((rand() - 0.4) * (0.3 + d * 0.04)) / att, 0.1, 3.4);
}

export function faReach(t, tg, z, ctx) {
  const c0 = getCtx(ctx);
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const gs = 60 - faAdv(1 - t, c0);
  return clamp((1.15 + (gs - 60) * 0.012) * (0.75 + tg * 0.9) - (z > 1.8 ? 0.35 : 0), 0.6, 2.2);
}

export function faHdr(A, t) {
  return A.pl
    .filter((q) => q.team === t && q.role !== 'gk' && q.line === 'f')
    .sort((a, c) => Math.abs(a.y - 34) - Math.abs(c.y - 34))[0];
}

export function faHeader(h, t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const G = (c0 && c0.G) || 9.8;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});

  const b = A.ball;
  b.hdr = null;
  let d = null;
  let dd = 1.8;
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk') continue;
    const e = hyp(q.x - h.x, q.y - h.y);
    if (e < dd) {
      dd = e;
      d = q;
    }
  }
  if (d && rand() < 0.5 * Math.exp(-faAdv(t, c0) / 20)) {
    d.jump = 0.45;
    b.vx = (fromU(t, 60) - b.x) / 1.2;
    b.vy = rr(-8, 8);
    b.vz = 4;
    b.kicker = d;
    b.kt = 0;
    b.intended = null;
    b.chk = new Set();
    A.scr.recT = A.t;
    if (GS === 'match') sfx('header');
    return;
  }

  const gk = A.pl.find((q) => q.team !== t && q.role === 'gk');
  const Y = 34 + (faAim(gk, 8, t, c0) - 34) * 1.05;
  const gx = fromU(t, 105.3);
  const D = hyp(gx - b.x, Y - b.y);
  const T = D / 15;
  const zt = clamp(rr(0.3, 1.6) + (rand() - 0.4) * 0.6, 0.1, 3);

  b.owner = null;
  b.kicker = h;
  b.kt = 0;
  b.chk = new Set();
  b.intended = null;
  b.vx = (gx - b.x) / T;
  b.vy = (Y - b.y) / T;
  b.vz = (zt - b.z + 0.5 * G * T * T) / T;
  b.shot = true;
  b.shotTeam = t;
  b.shotY = Y;
  b.gkDove = false;
  b.sg = false;
  b.free = 1;
  b.head = 1;
  h.kick = 0.3;
  h.jump = 0.45;
  A.scr.shot = A.t;
  if (GS === 'match') sfx('header');
}

export function faDead(A) {
  const b = A.ball;
  const o = b.owner;
  return (
    !b.shot &&
    (A.rs || (o && (o.role === 'gk' || o.team !== A.scr.t)) || A.t - A.scr.shot > 6) &&
    !A.scr.ck &&
    !A.scr.fkk
  );
}

export function faLive(A, ctx) {
  const c0 = getCtx(ctx);
  const toU = (c0 && c0.toU) || globalThis.toU;
  const b = A.ball;
  const o = b.owner;
  return !!(
    b.shot ||
    A.scr.ck ||
    A.scr.fkk ||
    b.hdr ||
    (o && o.team === A.scr.t && 105 - toU(o.team, o.x) < 32)
  );
}

export function faCorner(t, y, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  const sd = y < 34 ? 0.6 : 67.4;
  const hdr = faHdr(A, t);
  const cx = fromU(t, 104.4);
  const tk = A.pl
    .filter((q) => q.team === t && q.role !== 'gk' && q !== hdr)
    .sort((a, c) => hyp(a.x - cx, a.y - sd) - hyp(c.x - cx, c.y - sd))[0];
  if (!tk) return;

  ambGive(tk, cx, sd);
  A.scr.shot = 0;
  A.scr.ck = { t0: A.t, p: tk };
  A.scr.ckRun = 1;
  A.scr.crossed = 1;
  A.scr.t0 = Math.max(A.scr.t0, A.t - 6);
  const h = faHdr(A, t);
  if (h) {
    h.x = fromU(t, rr(92, 94));
    h.y = 34 + rr(-3, 3);
  }
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk' || q.line !== 'd') continue;
    q.x = fromU(t, rr(94, 98.5));
    q.y = 34 + rr(-6, 6);
  }
  if (GS === 'match') {
    banner(T('r_corner'), '', 1.2);
    sfx('whistle1');
  }
}

export function faBlock(p, t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk') continue;
    const rx = q.x - p.x;
    const ry = q.y - p.y;
    const d = hyp(rx, ry);
    if (d > 2.6 || d < 0.3) continue;
    const v = hyp(b.vx, b.vy) || 1;
    if ((rx * b.vx + ry * b.vy) / v < d * 0.7) continue;

    if (rand() < 0.6 * Math.exp(-faAdv(t, c0) / 20)) {
      q.kick = 0.3;
      b.free = 0;
      b.shot = false;
      b.kicker = q;
      b.kt = 0;
      b.chk = new Set();
      if (GS === 'match') sfxQ('tackle');
      if (rand() < 0.45) {
        faCorner(t, q.y, c0);
      } else {
        b.vx = -b.vx * 0.25 + rr(-2, 2);
        b.vy = rr(-7, 7);
        b.vz = rr(1, 4);
      }
    }
    return;
  }
}

export function faFoul(p, own, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const ambGive = (c0 && c0.ambGive) || globalThis.ambGive;
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  if (!A.scr || !A.scr.free || own.team !== A.scr.t || A.scr.shot || A.scr.fkk || A.scr.recT) {
    return false;
  }
  const d = 105 - toU(own.team, own.x);
  if (d < 16.6 || d > 32 || Math.abs(own.y - 34) > 18 || rand() > 0.6) return false;

  p.aslide = { t: 0, vx: (own.x - p.x) * 3, vy: (own.y - p.y) * 3 };
  p.tkcd = 2;
  own.stun = 0.8;
  ambGive(own, own.x, own.y);
  A.scr.fkk = { t0: A.t, p: own };
  A.scr.t0 = Math.max(A.scr.t0, A.t - 6);

  const gx = fromU(own.team, 105);
  const dx = gx - own.x;
  const dy = 34 - own.y;
  const dl = hyp(dx, dy) || 1;
  const ux = dx / dl;
  const uy = dy / dl;
  const W = A.pl
    .filter((q) => q.team !== own.team && q.role !== 'gk')
    .sort((a, c) => hyp(a.x - own.x, a.y - own.y) - hyp(c.x - own.x, c.y - own.y))
    .slice(0, 3);

  W.forEach((q, i) => {
    q.x = own.x + ux * 9.15 - uy * (i - 1) * 0.65;
    q.y = own.y + uy * 9.15 + ux * (i - 1) * 0.65;
    q.wallT = A.t + 2.6;
    q.aslide = null;
  });
  for (const q of A.pl) {
    if (q.team === own.team && q !== own && hyp(q.x - own.x, q.y - own.y) < 9) {
      q.x = own.x + ux * rr(10, 14);
    }
  }
  if (GS === 'match') {
    sfx('whistle1');
    banner(T('mt_fk'), '', 1.2);
  }
  return true;
}

export function faFk(p, t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const G = (c0 && c0.G) || 9.8;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  const gk = A.pl.find((q) => q.team !== t && q.role === 'gk');
  const dG = 105 - toU(t, p.x);
  const Y = 34 + (faAim(gk, dG, t, c0) - 34) * 1.1;
  const gx = fromU(t, 105.3);
  const D = hyp(gx - b.x, Y - b.y);
  const T = D / 21;
  const zt = clamp(rr(1.3, 2.3) + (rand() - 0.5) * 0.5, 0.4, 3);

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
  b.gkDove = false;
  b.sg = false;
  b.free = 1;
  p.kick = 0.3;
  A.scr.shot = A.t;
  if (GS === 'match') sfxQ('shot');

  if (rand() < 0.22 * Math.exp(-faAdv(t, c0) / 20)) {
    const w = A.pl
      .filter((q) => q.wallT > A.t && q.team !== t)
      .sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y))[0];
    if (w) {
      const d = hyp(w.x - b.x, w.y - b.y);
      const tw = Math.max(0.2, d / 21);
      b.vx = (w.x - b.x) / tw;
      b.vy = (w.y - b.y) / tw;
      b.vz = (1.5 + 0.5 * G * tw * tw) / tw;
      b.gkDove = true;
      b.wallB = { w, t, d };
    }
  }
}

export function faWall(A, ctx) {
  const c0 = getCtx(ctx);
  const GS = c0 ? c0.GS : globalThis.GS;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  const W = b.wallB;
  if (b.owner || !b.shot) {
    b.wallB = null;
    return;
  }
  const w = W.w;
  const d = hyp(w.x - b.x, w.y - b.y);
  if (d < 3 && !w.jump) w.jump = 0.4;
  if (d > 0.6 && !(d > W.d && d < 3)) {
    W.d = d;
    return;
  }
  b.wallB = null;
  b.free = 0;
  b.shot = false;
  b.vx = -b.vx * 0.2;
  b.vy = rr(-6, 6);
  b.vz = rr(2, 4);
  b.kicker = w;
  b.kt = 0;
  b.chk = new Set();
  if (GS === 'match') sfxQ('tackle');
  if (rand() < 0.4) faCorner(W.t, w.y, c0);
}

export function faFF(ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const M = c0 ? c0.M : globalThis.M;
  const GS = c0 ? c0.GS : globalThis.GS;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const toast = (c0 && c0.toast) || globalThis.toast || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  const s = A && A.scr;
  if (!s || !s.free || s.hot || !M || M.ph !== 'sim') return 1;
  const b = A.ball;
  const o = b.owner;
  if (
    b.shot ||
    s.shot ||
    s.ck ||
    s.fkk ||
    b.hdr ||
    s.crossed ||
    s.reb ||
    (o && o.team === s.t && 105 - toU(o.team, o.x) < 35)
  ) {
    s.hot = 1;
    return 1;
  }
  if (s.recT && !s.recToast && GS === 'match') {
    s.recToast = 1;
    toast('🛡️ ' + T('faRec', { t: s.t ? M.usName : M.oppName }));
  }
  return 1;
}

export function faThrough(p, t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  const u = toU(t, p.x);
  if (u < 36 || u > 80 || rand() > 0.13) return false;
  const L = faOffLine(t, c0);
  const f = A.pl
    .filter((q) => q.team === t && q.line === 'f' && q !== p && toU(t, q.x) <= L && toU(t, q.x) > L - 5)
    .sort((a, c) => Math.abs(a.y - 34) - Math.abs(c.y - 34))[0];
  if (!f) return false;

  const tu = Math.min(L + rr(6, 10), 96);
  const tx = fromU(t, tu);
  const ty = clamp(f.y + (34 - f.y) * 0.25, 8, 60);
  const D = Math.max(1, hyp(tx - b.x, ty - b.y));
  const v = Math.min(24, 6 + 0.7 * D);

  b.owner = null;
  b.kicker = p;
  b.kt = 0;
  b.chk = new Set();
  b.intended = f;
  b.tx = tx;
  b.ty = ty;
  b.shot = false;
  b.hdr = null;
  p.kick = 0.3;
  p.hold = 0;
  b.vx = ((tx - b.x) / D) * v;
  b.vy = ((ty - b.y) / D) * v;
  b.vz = 0;
  if (GS === 'match') sfxQ('kick');
  return true;
}

export function faCross(p, h, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const G = (c0 && c0.G) || 9.8;
  const toU = (c0 && c0.toU) || globalThis.toU;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  const t = p.team;
  if (toU(t, h.x) > faOffLine(t, c0) + 0.4) {
    faOffCheck(p, h, c0);
    return;
  }

  const tx = fromU(t, rr(92.5, 95.5));
  const ty = 34 + rr(-3, 3);
  const dx0 = tx - b.x;
  const dy0 = ty - b.y;
  const d0 = Math.max(1, hyp(dx0, dy0));
  const lx = tx + (dx0 / d0) * rr(2, 3.5);
  const ly = ty + (dy0 / d0) * rr(2, 3.5);
  const D = hyp(lx - b.x, ly - b.y);
  const T = 0.8 + D / 28;

  b.owner = null;
  b.kicker = p;
  b.kt = 0;
  b.chk = new Set();
  b.intended = h;
  b.tx = tx;
  b.ty = ty;
  b.shot = false;
  b.hdr = h;
  p.kick = 0.3;
  p.hold = 0;
  b.vx = (lx - b.x) / T;
  b.vy = (ly - b.y) / T;
  b.vz = (G * T) / 2;

  if (rand() < 0.33) {
    const L2 = hyp(tx - b.x, ty - b.y) + 0.8;
    const T2 = 0.35 + L2 / 24;
    const dxy = hyp(tx - b.x, ty - b.y) || 1;
    b.vx = ((tx - b.x) / dxy) * (L2 / T2);
    b.vy = ((ty - b.y) / dxy) * (L2 / T2);
    b.vz = ((G * T2) / 2) * 0.55;
  }
  if (GS === 'match') sfxQ('kick');
}

export function faVolley(h, t, ctx) {
  const c0 = getCtx(ctx);
  const A = c0 ? c0.AMB : globalThis.AMB;
  const GS = c0 ? c0.GS : globalThis.GS;
  const G = (c0 && c0.G) || 9.8;
  const fromU = (c0 && c0.fromU) || globalThis.fromU;
  const hyp = (c0 && c0.hyp) || globalThis.hyp || Math.hypot;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const rr = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + rand() * (b - a));
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const sfxQ = (c0 && c0.sfxQ) || globalThis.sfxQ || (() => {});

  const b = A.ball;
  b.hdr = null;
  let d = null;
  let dd = 1.5;
  for (const q of A.pl) {
    if (q.team === t || q.role === 'gk') continue;
    const e = hyp(q.x - h.x, q.y - h.y);
    if (e < dd) {
      dd = e;
      d = q;
    }
  }
  if (d && rand() < 0.35 * Math.exp(-faAdv(t, c0) / 20)) {
    d.kick = 0.3;
    b.vx = (fromU(t, 60) - b.x) / 1.1;
    b.vy = rr(-8, 8);
    b.vz = 2;
    b.kicker = d;
    b.kt = 0;
    b.intended = null;
    b.chk = new Set();
    A.scr.recT = A.t;
    if (GS === 'match') sfxQ('tackle');
    return;
  }

  const gk = A.pl.find((q) => q.team !== t && q.role === 'gk');
  const Y = 34 + (faAim(gk, 10, t, c0) - 34) * 1.15;
  const gx = fromU(t, 105.3);
  const D = hyp(gx - b.x, Y - b.y);
  const T = D / 21;
  const zt = clamp(rr(0.2, 1.7) + (rand() - 0.4) * 0.7, 0.1, 3.2);

  b.owner = null;
  b.kicker = h;
  b.kt = 0;
  b.chk = new Set();
  b.intended = null;
  b.vx = (gx - b.x) / T;
  b.vy = (Y - b.y) / T;
  b.vz = (zt - b.z + 0.5 * G * T * T) / T;
  b.shot = true;
  b.shotTeam = t;
  b.shotY = Y;
  b.gkDove = false;
  b.sg = false;
  b.free = 1;
  b.volley = 1;
  h.kick = 0.3;
  A.scr.shot = A.t;
  if (GS === 'match') sfxQ('shot');
}

export function faConv(adv) {
  const F = FAC;
  const v = Math.max(-18, Math.min(18, adv));
  for (let i = 1; i < F.length; i++) {
    if (v <= F[i][0]) {
      const [a0, c0] = F[i - 1];
      const [a1, c1] = F[i];
      return c0 + ((c1 - c0) * (v - a0)) / (a1 - a0);
    }
  }
  return F[F.length - 1][1];
}
