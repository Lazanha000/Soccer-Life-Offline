// src/modes/mo_core.js — Orquestração dos Momentos: setup, IA de campo, dribles, replay e ciclo de vida (Fase 6)

import { clamp, hyp, pick, phys as corePhys, rand, ri, rr } from '../core/index.js';

function rn() {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
import { SLX, sx } from '../input/touch.js';
import {
  HS,
  SS,
  fkh,
  hgTick,
  isOffside,
  kickCross,
  kickMe,
  kickPass,
  kickShot,
  landView,
  o2Done,
  onsideX,
  release,
  slideHelpDeck,
  thrDone,
  thrLead,
  thrOn,
  thrTick,
  windAim,
  xhFire,
} from './mo_kick.js';
import {
  GKT,
  gk2Init,
  gk2K,
  gk2LiveShot,
  gk2LiveUpd,
  gk2On,
  gk2Resolve,
  gk2Apply,
  gk2RvStart,
  gk2Ts,
  gkClaimOn,
  gkHold,
  gkLesOut,
  gkLiveStart,
  gkMateUpd,
  gkMates,
  gkMeUpd,
  gkOppUpd,
  gkRebNow,
  gkShotInfo,
  gkStat,
  gkXhTick,
  gkRvAimTick,
  uxOther,
  uxStep,
  uxTick,
  uxTs,
} from './mo_gk.js';
import { ambAttack, chanceResult, mgrMatch, myAdd, pmCredit, tlAdd } from './amb.js';

const GWIN = typeof window !== 'undefined' ? window : globalThis;

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX;
}

function stepPhys(b, h, c0) {
  if (c0 && typeof c0.phys === 'function') return c0.phys(b, h);
  return corePhys(b, h, { wx: c0 && c0.WX, g: (c0 && c0.G) || 9.8 });
}

export function mk(role, team, x, y, kit, o) {
  return Object.assign(
    {
      role,
      team,
      x,
      y,
      vx: 0,
      vy: 0,
      ph: rand() * 6,
      stun: 0,
      tcd: 0.4,
      kick: 0,
      hold: 0,
      sx: x,
      sy: y,
      jump: 0,
      kit,
    },
    o || {}
  );
}

export function mateNum(n, ctx) {
  const c0 = getCtx(ctx);
  const m = c0.myNum();
  if (String(n) !== m) return n;
  for (let k = 12; k < 99; k++) if (String(k) !== m) return k;
  return 99;
}

export function fixLook(base, num, seed, ctx) {
  const c0 = getCtx(ctx);
  const { SKIN, HAIR, hash } = c0;
  return Object.assign({}, base, {
    skin: SKIN[Math.floor(hash(seed, 11) * SKIN.length)],
    hair: HAIR[Math.floor(hash(seed, 23) * HAIR.length)],
    num: String(num),
  });
}

export function strSeed(s) {
  let h = 7;
  for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function randLook(base, num, ctx) {
  const c0 = getCtx(ctx);
  const { SKIN, HAIR } = c0;
  return Object.assign({}, base, {
    skin: pick(SKIN),
    hair: pick(HAIR),
    num: String(num),
  });
}

export const cy = (y) => clamp(y, 4, 64);

export function setupMoment(type, ctx2, ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  const k0 = ctx2.k0;
  const k1 = ctx2.k1;
  const gkK = ctx2.kg;
  const pl = [];
  const myKit = ctx2.mirror
    ? randLook(k0, mateNum(ri(2, 23), c0), c0)
    : M && M.demo
      ? Object.assign({}, k0, M.demo.kit)
      : Object.assign({}, k0, c0.myLook(), { num: c0.myNum() });
  const me = mk('me', 0, 60, 34, myKit, { me: true });
  pl.push(me);
  let nm0 = 0;
  const add = (role, team, x, y, o) => {
    const p = mk(
      role,
      team,
      x,
      y,
      role === 'gk'
        ? randLook(gkK, team ? 1 : mateNum(1, c0), c0)
        : randLook(team ? k1 : k0, team ? ri(2, 23) : mateNum(ri(2, 23), c0), c0),
      o
    );
    if (role === 'mate') p.mrole = nm0++;
    pl.push(p);
    return p;
  };
  const gk = add('gk', 1, 103.6, 34);
  let st = false;
  let bx = 0;
  let by = 0;
  const D = [];
  if (type === 'run') {
    me.x = rr(58, 63);
    me.y = rr(20, 48);
    add('mate', 0, me.x + 9, cy(me.y - 16), { adv: 5 });
    add('mate', 0, me.x + 10, cy(me.y + 16), { adv: 5 });
    for (const y of [16, 28, 40, 52]) D.push(add('def', 1, rr(82, 85), y, { zx: 84, zy: y }));
    D.push(add('def', 1, me.x + 9, me.y + rr(-2, 2), { zx: me.x + 14, zy: me.y }));
  } else if (type === 'edge') {
    me.x = rr(79, 83);
    me.y = rr(24, 44);
    add('mate', 0, rr(89, 92), rr(18, 24), { adv: 3 });
    add('mate', 0, rr(89, 92), rr(44, 50), { adv: 3 });
    D.push(
      add('def', 1, 89, 28, { zx: 91, zy: 29 }),
      add('def', 1, 89, 40, { zx: 91, zy: 39 }),
      add('def', 1, me.x + 5, me.y + rr(-2, 2), { zx: me.x + 7, zy: me.y }),
      add('def', 1, 95, 34, { zx: 96, zy: 34 })
    );
  } else if (type === 'wing') {
    const sd = rand() < 0.5 ? 7 : 61;
    me.x = rr(82, 86);
    me.y = sd;
    add('mate', 0, rr(94, 97), rr(29, 33), { adv: 2 });
    add('mate', 0, rr(91, 94), rr(37, 41), { adv: 2 });
    D.push(
      add('def', 1, 96, 32, { zx: 97, zy: 32 }),
      add('def', 1, 95, 38, { zx: 96, zy: 38 }),
      add('def', 1, me.x + 5, sd + (sd < 34 ? 3 : -3), { zx: me.x + 6, zy: sd }),
      add('def', 1, 90, 34, { zx: 91, zy: 34 })
    );
  } else if (type === 'break') {
    me.x = rr(64, 68);
    me.y = rr(24, 44);
    add('mate', 0, me.x - 6, cy(me.y + (me.y < 34 ? 14 : -14)), { adv: -2 });
    D.push(add('def', 1, me.x - 3, me.y + rr(-1.5, 1.5), { zx: me.x, zy: me.y }));
  } else if (type === 'fk') {
    bx = rr(77, 85);
    by = rr(20, 48);
    me.x = bx - 1.1;
    me.y = by - 1.1;
    st = true;
    const npy = by < 34 ? 30.34 + 0.9 : 37.66 - 0.9;
    const wx = 105 - bx;
    const wy = npy - by;
    const wd = hyp(wx, wy);
    const vx = wx / wd;
    const vy = wy / wd;
    for (let k = 0; k < 4; k++) {
      D.push(
        add('def', 1, bx + vx * 9.15 + -vy * (k - 1.5) * 0.62, by + vy * 9.15 + vx * (k - 1.5) * 0.62, {
          wall: true,
          zx: 96,
          zy: 34,
        })
      );
    }
    gk.y = 34 + (by < 34 ? 0.3 : -0.3);
    gk.x = 104.4;
    add('mate', 0, 96, rr(27, 31), { adv: 0 });
    add('mate', 0, 96, rr(37, 41), { adv: 0 });
    D.push(add('def', 1, 97, 29, { zx: 98, zy: 30 }), add('def', 1, 97, 40, { zx: 98, zy: 39 }));
  } else if (type === 'pen') {
    bx = 94;
    by = 34;
    me.x = 92.8;
    me.y = 32.8;
    st = true;
    gk.x = 104.9;
    gk.y = 34;
    add('mate', 0, 88.4, 20, { adv: 0 });
    add('mate', 0, 88.4, 48, { adv: 0 });
    D.push(
      add('def', 1, 88.2, 23, { zx: 88.2, zy: 23, still: true }),
      add('def', 1, 88.2, 45, { zx: 88.2, zy: 45, still: true })
    );
  }
  let owner0 = st ? null : me;
  let auto = null;
  if (type === 'corner') {
    const sd = rand() < 0.5 ? 0.7 : 67.3;
    const tk = add('mate', 0, 104.5, sd, { adv: 0 });
    me.x = rr(91, 95);
    me.y = sd < 34 ? rr(36, 42) : rr(26, 32);
    add('mate', 0, rr(94, 97), sd < 34 ? rr(27, 31) : rr(37, 41), { adv: 0 });
    add('mate', 0, rr(88, 90), rr(30, 38), { adv: 0 });
    D.push(
      add('def', 1, me.x + 1, me.y + (34 - me.y) * 0.05, { markMe: true, zx: me.x + 1, zy: me.y }),
      add('def', 1, 100, 31, { zx: 100, zy: 31 }),
      add('def', 1, 100, 37, { zx: 100, zy: 37 }),
      add('def', 1, 97, 34, { zx: 97, zy: 34 }),
      add('def', 1, 103.5, sd < 34 ? 31 : 37, { zx: 103.5, zy: sd < 34 ? 31 : 37, still: true })
    );
    gk.x = 104.2;
    gk.y = 34 + (sd < 34 ? -0.8 : 0.8);
    owner0 = tk;
    bx = tk.x;
    by = tk.y;
    auto = { t: 1.5 };
  } else if (type === 'cross') {
    const sd = rand() < 0.5 ? 5 : 63;
    const wg = add('mate', 0, rr(86, 90), sd, { adv: 0 });
    me.x = rr(85, 89);
    me.y = sd < 34 ? rr(36, 42) : rr(26, 32);
    add('mate', 0, rr(90, 93), sd < 34 ? rr(28, 32) : rr(36, 40), { adv: 2 });
    D.push(
      add('def', 1, me.x + 1.4, me.y, { markMe: true, zx: me.x + 1.5, zy: me.y }),
      add('def', 1, 98, 31, { zx: 98, zy: 31 }),
      add('def', 1, 98, 37, { zx: 98, zy: 37 }),
      add('def', 1, wg.x + 3, sd < 34 ? sd + 2 : sd - 2, { zx: wg.x + 3, zy: sd })
    );
    owner0 = wg;
    bx = wg.x;
    by = wg.y;
    auto = { t: rr(0.9, 1.3) };
  } else if (type === 'rebound') {
    const sh = add('mate', 0, rr(82, 85), rr(25, 43), { adv: 0 });
    me.x = rr(93, 96);
    me.y = sh.y < 34 ? rr(34, 40) : rr(28, 34);
    D.push(
      add('def', 1, me.x + 2.4, me.y + rr(-1, 1), { zx: me.x + 2.4, zy: me.y }),
      add('def', 1, 97, 30, { zx: 97, zy: 30 }),
      add('def', 1, 97, 38, { zx: 97, zy: 38 }),
      add('def', 1, sh.x + 1.5, sh.y + (sh.y < 34 ? -3.5 : 3.5), {
        zx: sh.x + 1.5,
        zy: sh.y + (sh.y < 34 ? -3.5 : 3.5),
      })
    );
    owner0 = sh;
    bx = sh.x;
    by = sh.y;
  } else if (type === 'bike') {
    const sd = rand() < 0.5 ? 7 : 61;
    const wg = add('mate', 0, rr(101, 102.5), sd, { adv: 0 });
    me.x = rr(92.5, 95.5);
    me.y = 34 + rr(-3, 3);
    add('mate', 0, rr(88, 90), 34 + (sd < 34 ? 6 : -6), { adv: 1 });
    D.push(
      add('def', 1, me.x + 1.6, me.y + (sd < 34 ? 1.2 : -1.2), { markMe: true, zx: me.x + 1.6, zy: me.y }),
      add('def', 1, 99, 31, { zx: 99, zy: 31 }),
      add('def', 1, 99, 37, { zx: 99, zy: 37 }),
      add('def', 1, wg.x - 3, sd < 34 ? sd + 2.5 : sd - 2.5, { zx: wg.x - 3, zy: sd })
    );
    owner0 = wg;
    bx = wg.x;
    by = wg.y;
    auto = { t: rr(0.8, 1.1) };
  } else if (type === 'build') {
    const ys = rand() < 0.5 ? 1 : -1;
    const hold = add('mate', 0, rr(52, 57), 34 + ys * rr(2, 6), { adv: 2 });
    const pos = S.pos;
    if (pos === 'ST') {
      me.x = rr(76, 79);
      me.y = 34 + rr(-4, 4);
    } else if (pos === 'W') {
      me.x = rr(71, 75);
      me.y = 34 - ys * rr(21, 25);
    } else if (pos === 'CAM') {
      me.x = rr(66, 70);
      me.y = 34 + rr(-6, 6);
    } else {
      me.x = rr(60, 63);
      me.y = 34 - ys * rr(4, 8);
    }
    for (const [x, y] of [
      [72, 34 + ys * 23],
      [77, 34],
      [72, 34 - ys * 23],
      [65, 34 - ys * 9],
      [63, 34 + ys * 15],
    ]) {
      if (hyp(x - me.x, y - me.y) < 7) continue;
      if (pl.filter((q) => q.role === 'mate').length >= 5) break;
      add('mate', 0, x + rr(-1.5, 1.5), cy(y + rr(-2, 2)), { adv: 3 });
    }
    for (const y of [16, 28, 40, 52]) D.push(add('def', 1, rr(83, 86), y + rr(-1.5, 1.5), { zx: 85, zy: y }));
    D.push(
      add('def', 1, rr(66, 70), 34 + rr(-6, 6), { zx: 70, zy: 34 }),
      add('def', 1, rr(70, 74), 34 + ys * rr(10, 14), { zx: 73, zy: 34 + ys * 12 })
    );
    owner0 = hold;
    bx = hold.x;
    by = hold.y;
  } else if (type === 'break2') {
    me.x = rr(63, 67);
    me.y = rr(26, 32);
    add('mate', 0, me.x + 1, me.y + rr(8, 11), { adv: 2 });
    D.push(
      add('def', 1, me.x + 13, (me.y + me.y + 10) / 2, { zx: me.x + 16, zy: 34 }),
      add('def', 1, me.x - 4, me.y + 2, { zx: me.x, zy: me.y })
    );
  }
  if (type === 'press') {
    me.x = rr(76, 80);
    me.y = rr(26, 42);
    add('mate', 0, me.x - 2, cy(me.y - 15), { adv: 3 });
    add('mate', 0, me.x - 1, cy(me.y + 15), { adv: 3 });
    const O = [
      [rr(90, 93), rr(15, 21)],
      [rr(90, 93), rr(47, 53)],
      [rr(95, 97), rr(28, 32)],
      [rr(95, 97), rr(36, 40)],
      [rr(84, 87), rr(30, 38)],
    ];
    for (const o of O) D.push(add('def', 1, o[0], o[1], { zx: Math.max(o[0], 92), zy: o[1], opp: true }));
    const h = D[Math.floor(rand() * 2)];
    owner0 = h;
    bx = h.x;
    by = h.y;
    me.x = h.x - rr(7, 8.5);
    me.y = h.y + (34 - h.y) * 0.4;
    const ms = pl.filter((q) => q.role === 'mate');
    ms[0].x = me.x - 1;
    ms[0].y = cy(34 - (h.y < 34 ? -14 : 14));
    ms[1].x = me.x + 3;
    ms[1].y = 34;
  }
  if (type === 'defend') {
    me.x = rr(84, 88);
    me.y = rr(26, 42);
    me.faceDir = -1;
    const c = add('def', 1, me.x - 18, cy(me.y + rr(-4, 4)), { carrier: true, faceDir: 1, opp: true });
    D.push(
      c,
      add('def', 1, me.x - 12, cy(me.y - 12), { faceDir: 1, opp: true }),
      add('def', 1, me.x - 12, cy(me.y + 12), { faceDir: 1, opp: true })
    );
    add('mate', 0, me.x + 2, cy(me.y - 9), { adv: 0 });
    add('mate', 0, me.x + 2, cy(me.y + 9), { adv: 0 });
    owner0 = c;
    bx = c.x;
    by = c.y;
    c.hold = 0;
  }
  let gkVar = null;
  if (GKT.includes(type)) {
    gk.x = -60;
    gk.y = 34;
    gk.hide = true;
    me.x = 104.3;
    me.y = 34;
    me.faceDir = -1;
    me.kit = Object.assign({}, gkK, c0.myLook(), { num: '1' });
    gkVar =
      type === 'save'
        ? GWIN.MO_GKVAR || pick(gk2On(c0) ? ['far', 'angle', 'header', 'fk', 'far', 'angle'] : ['far', 'near', 'angle', 'header', 'far'])
        : type;
    const sx =
      gkVar === 'fk'
        ? rr(79, 85)
        : type === 'penk'
          ? 93
          : type === 'onev'
            ? rr(68, 74)
            : gkVar === 'near'
              ? rr(78, 83)
              : gkVar === 'angle'
                ? rr(89, 95)
                : gkVar === 'header'
                  ? rr(90, 95)
                  : rr(84, 89);
    const sy =
      gkVar === 'fk'
        ? rr(21, 47)
        : type === 'penk'
          ? 34
          : gkVar === 'angle'
            ? rand() < 0.5
              ? rr(12, 20)
              : rr(48, 56)
            : gkVar === 'header'
              ? rand() < 0.5
                ? rr(5, 11)
                : rr(57, 63)
              : rr(22, 46);
    const sh = add('def', 1, sx, sy, { shooter: true, still: true, faceDir: 1, zx: sx, zy: sy });
    if (gkVar === 'header') {
      const hm = add('def', 1, rr(93, 97), 34 + rr(-4, 4), { header: true, faceDir: 1 });
      hm.zx = hm.x;
      hm.zy = hm.y;
      add('mate', 0, hm.x + 1.5, cy(hm.y + (hm.y < 34 ? 2 : -2)), { adv: 0, mark: hm });
      add('mate', 0, sx + 2, cy(sy + (sy < 34 ? 3 : -3)), { adv: 0, mark: sh });
    } else if (gkVar === 'fk') {
      for (let k = 0; k < 5; k++) add('mate', 0, sx + 9, sy, { adv: 0, wall: true });
    } else {
      add('mate', 0, Math.min(sx + 5, 99), cy(sy - rr(3, 6)), { adv: 0, mark: sh });
      add('mate', 0, Math.min(sx + 6, 99), cy(sy + rr(3, 6)), { adv: 0, mark: sh });
    }
    if (type !== 'penk' && gkVar !== 'header') {
      D.push(add('def', 1, sx - 6, cy(sy + rr(8, 12)), { zx: sx - 6, zy: sy, still: true }));
    }
    owner0 = sh;
    bx = sh.x;
    by = sh.y;
    sh.hold = 0;
    sh.holdT =
      gkVar === 'fk'
        ? 1e9
        : type === 'penk'
          ? 1.4
          : type === 'onev' || gkVar === 'near'
            ? 9
            : gkVar === 'header'
              ? rr(0.7, 1.0)
              : rr(0.9, 1.5);
  }
  for (const p of pl) if (p.team === 0 && !p.me) p.num = '';
  const ball = c0.newBall(
    owner0 && owner0 !== me ? bx : st ? bx : me.x + 0.5,
    owner0 && owner0 !== me ? by : st ? by : me.y
  );
  ball.owner = owner0;
  if (owner0 && owner0 !== me) owner0.hold = 0;
  return {
    type,
    pl,
    me,
    gk,
    ball,
    t: 0,
    tW: 0,
    won: type !== 'press' && type !== 'defend',
    gkMode: GKT.includes(type),
    gkVar,
    static: st,
    auto,
    str: ctx2.str,
    gkStr: ctx2.str + 3,
    meT: null,
    aim: null,
    res: null,
    pend: null,
    pendT: 0,
    endAt: 0,
    shots: 0,
    sot: 0,
    lost: 0,
    lastShooter: null,
    fresh: true,
    kicked: false,
  };
}

export function pressCall(ctx) {
  const c0 = getCtx(ctx);
  const { MO, S, T } = c0;
  if (!MO || MO.res || MO.cpCd > 0 || MO.won) return;
  const o = MO.ball.owner;
  if (!o || o.team !== 1 || !o.opp) return;
  let best = null;
  let bd = 1e9;
  for (const p of MO.pl) {
    if (p.team !== 0 || p.role !== 'mate' || p.stun > 0) continue;
    const d = hyp(p.x - o.x, p.y - o.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  if (!best) return;
  MO.cp = { p: best, t: MO.t + 4 };
  MO.cpCd = 7;
  c0.sfx('tick');
  c0.banner(T('cpOn'), '', 0.9);
  if (!S.cpH) {
    S.cpH = 1;
    c0.save();
    c0.toast(T('cpHint'));
  }
}

export function chaser0(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  let best = null;
  let bd = 1e9;
  for (const p of MO.pl) {
    if (p.team !== 0 || p.role === 'gk' || p.stun > 0) continue;
    if (p.role === 'me' && !(hyp(p.vx, p.vy) >= 1.5 && p.vx * (b.x - p.x) + p.vy * (b.y - p.y) > 0)) continue;
    const d = hyp(p.x - b.x, p.y - b.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

export function chaser(team, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  let best = null;
  let bd = 1e9;
  for (const p of MO.pl) {
    if (p.team !== team || p.role === 'gk' || p.stun > 0) continue;
    const d = hyp(p.x - b.x, p.y - b.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

export function moveTo(p, tx, ty, spd, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = hyp(dx, dy);
  let vx = 0;
  let vy = 0;
  if (d > 0.08) {
    const v = spd * Math.min(1, d / 0.7);
    vx = (dx / d) * v;
    vy = (dy / d) * v;
  }
  const a = Math.min(1, dt * 7);
  p.vx += (vx - p.vx) * a;
  p.vy += (vy - p.vy) * a;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.ph += hyp(p.vx, p.vy) * dt * 2.4;
}

export const meSpd = (ctx) => {
  const c0 = getCtx(ctx);
  return c0.wxSpd() * (5.4 + c0.stat('pac') * 0.032);
};

export const dribF = (ctx) => {
  const c0 = getCtx(ctx);
  return 0.78 + c0.stat('dri') * 0.0012;
};

export const defSpd = (ctx) => {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return c0.wxSpd() * (5.5 + MO.str * 0.021) * (MO.ai ? 1 : MO.dsp || 1);
};

export const mateSpd = (ctx) => {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return c0.wxSpd() * (6.4 + ((MO.str0 != null ? MO.str0 : MO.str) - 60) * 0.02);
};

export function planGK(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const k = MO.gk;
  const c = Object.assign({}, b);
  if (MO.gkMode) {
    k.plan = null;
    return;
  }
  if (MO.gkLive) {
    k.plan = null;
    if (b.vx > 0 && MO.gk2) gk2LiveShot(c0);
    return;
  }
  let t = 0;
  let px = null;
  const h = 1 / 120;
  while (t < 6) {
    stepPhys(c, h, c0);
    t += h;
    if (px === null && c.x >= k.x) px = { y: c.y, z: c.z, t };
    if (c.x >= 105 || (c.z === 0 && hyp(c.vx, c.vy) < 1)) break;
  }
  const on = c.x >= 105 && c.y > 30.45 && c.y < 37.55 && c.z < 2.33;
  if (!px) px = { y: c.y, z: c.z, t };
  const down = !!k.dive;
  const gs = MO.gkStr;
  const react = Math.max(0.12, 0.29 - (gs - 50) * 0.002) + (down ? 0.55 : 0);
  const dsp = 4.3 + (gs - 50) * 0.03;
  let cover =
    Math.min(
      clamp(2.4 + (gs - 50) * 0.012, 2.1, 2.9) + Math.max(0, px.t - 0.75) * 1.6,
      0.75 * Math.min(1, 0.45 + (px.t / react) * 0.55) + Math.max(0, px.t - react) * dsp
    ) -
    (px.z > 1.9 ? (px.z - 1.9) * 0.9 : 0) +
    (px.z < 0.45 ? 0.12 : 0) -
    (MO.lastShooter && MO.lastShooter.head && px.z < 0.9 ? (MO.lastShooter.me ? fkh('hl', c0) : 0.4) : 0);
  const dy = px.y - k.y;
  if (MO.type === 'fk') {
    cover += MO.lastShooter && MO.lastShooter.me ? fkh('fk', c0) - (c0.stat('sho') - 60) * fkh('fs', c0) : 0.35;
  }
  {
    const gd2 = hyp(b.x - k.x, b.y - k.y);
    if (gd2 < 7 && MO.type !== 'pen' && Math.abs(dy) < 1) cover += (7 - gd2) * 0.13;
  }
  if (b.dip) cover -= 0.28;
  if (MO.type === 'pen' && !MO.kicked2) {
    MO.kicked2 = 1;
    cover = rand() < 0.42 ? Math.min(2.9, cover + 1.4) : 0.55;
  }
  if (SS(c0) && (MO.type === 'corner' || MO.type === 'rebound')) cover += 0.3;
  if (MO.ai) cover *= MO.big ? 0.7 : 0.97;
  else cover *= MO.gkMul || 1;
  const pa = down ? k.dive.a || 0 : 0;
  const save =
    (on || Math.abs(dy) < 1.3) &&
    px.z < 2.65 &&
    Math.abs(dy) <= cover * (0.82 + rand() * 0.28) &&
    b.x < k.x &&
    (px.t >= react || Math.abs(dy) < 0.85) &&
    !(pa && Math.sign(dy) !== Math.sign(pa) && Math.abs(dy) > 0.5);
  k.plan = { t0: MO.t, t: px.t, y: px.y, z: px.z, save, react, dy, cover, sy: k.y, on, down };
}

export function deflect(b, res, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  b.vx = -Math.abs(b.vx) * 0.25 - 1.5;
  b.vy = rr(-7, 7);
  b.vz = rr(1.5, 5);
  if (MO.type === 'build' && !MO.chain && b.x > 82 && rand() < 0.35) {
    const T2 = rr(0.7, 1.1);
    b.vx = Math.min(26, (106.5 - b.x) / T2);
    b.vy = rr(-6, 6);
    b.vz = rr(2, 4.5);
    b.ca = 0;
    b.cax = 0;
  }
  b.ca = 0;
  b.cax = 0;
  b.shot = false;
  b.kt = 0;
  b.kicker = null;
  b.chk = new Set();
  if (!MO.pend && !MO.res) {
    MO.pend = res;
    MO.pendT = MO.t;
  }
}

export function endMo(res, delay, ctx) {
  const c0 = getCtx(ctx);
  const { $, M, MO, T, VIBM } = c0;
  if (MO.res || MO.ctry) return;
  if (
    res === 'gksave' &&
    MO.gk2 &&
    !MO.gk2.rv &&
    !MO.gk2.pen &&
    !MO.lesNoRv &&
    M.comp !== 'demo' &&
    !MO.gkLive &&
    !MO.pso &&
    !MO.ai &&
    !MO.mirror &&
    MO.ball.owner === MO.me &&
    GWIN.GK2RV !== 0
  ) {
    gk2RvStart(c0);
    return;
  }
  if (
    res === 'gksave' &&
    MO.gkMode &&
    !MO.ai &&
    !MO.mirror &&
    !MO.pso &&
    !MO.lesNoRv &&
    !(MO.gk2 && MO.gk2.rv) &&
    gkMates(c0).length
  ) {
    MO.dist = { t0: MO.t };
    delay = Math.max(delay || 1.3, 2.8);
    setTimeout(() => {
      if (c0.MO && c0.MO.dist && !c0.MO.dist.done) {
        $('hint').textContent = T('hintGKdist');
        $('hint').classList.remove('hidden');
      }
    }, 500);
  }
  if (MO.mirror) {
    if (res === 'lost' || res === 'cleared' || res === 'blocked' || res === 'time') res = 'recovered';
    else if (res === 'saved') res = 'gksave';
  }
  MO.res = res;
  MO.contact = null;
  MO.aim = null;
  c0.PD = null;
  MO.endAt = MO.t + (delay || 1.3);
  const good = res === 'goal' || res === 'assist' || res === 'aigoal';
  const ok = res === 'mategoal' || res === 'recovered' || res === 'ok';
  if ((good || res === 'mategoal') && !MO.mirror) c0.tifoGoal();
  if (res === 'goal' && !MO.mirror && !MO.pso && M && M.comp !== 'demo') {
    if (!(MO.slow > 0)) {
      MO.slowK = 0.4;
      MO.slow = 0.6;
    }
    c0.SHK = Math.max(c0.SHK, 0.45);
  }
  if (!MO.uxQuiet) c0.banner(T('r_' + res), '', good ? 2.6 : 1.8);
  if (good || ok) {
    c0.sfx('goal');
    c0.EXC = 1;
    c0.FLASH = good ? 1 : 0.5;
    c0.crowdRoar();
  } else if (res === 'gksave') {
    c0.sfx('save');
    c0.EXC = 0.7;
    c0.crowdRoar();
    c0.vib(VIBM.save);
  } else if (res === 'saved' || res === 'post' || res === 'miss' || res === 'blocked' || res === 'conceded') {
    c0.sfx('ooh');
  } else if (res === 'corner') {
    c0.sfx('whistle1');
  } else {
    c0.sfx('bad');
  }
}

export const CELS = [
  'up',
  'plane',
  'kneel',
  'flip',
  'dance',
  'point',
  'heart',
  'fist',
  'jump',
  'zen',
  'arms',
  'calm',
  'dive',
  'corner',
  'cradle',
  'badge',
  'shh',
  'call',
  'shirt',
  'shaka',
];

export function myCel(ctx) {
  const c0 = getCtx(ctx);
  const { CEL_RENT, IAP, CEL_BASE, CEL_PACK, S } = c0;
  if (CEL_RENT) return CEL_RENT;
  const av = IAP.cel ? CEL_BASE.concat(CEL_PACK) : CEL_BASE;
  const c = S && S.style && S.style.cel;
  return c && c !== 'rand' && av.includes(c) ? c : pick(av);
}

export function bigGoal(ctx) {
  const c0 = getCtx(ctx);
  const { M, MO } = c0;
  if (!M || M.comp === 'train' || M.comp === 'demo' || M.trial) return false;
  if (MO && MO.pso) return !!(M.pso && M.pso.mode === 'A' && !M.pso.gk);
  if (M.et) return true;
  const us = M.sc[0] + 1;
  const th = M.sc[1];
  return M.min >= 80 && (us === th || us === th + 1);
}

export function demoGkSave(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const K = MO.me;
  if (K) {
    K.y = b.y;
    K.x = Math.min(K.x, 104.2);
    if (K.dv) {
      K.dv.ty = b.y;
      K.dv.tz = b.z;
    }
  }
  b.inNet = false;
  b.x = Math.min(b.x, 103.6);
  b.vx = -Math.max(4, Math.abs(b.vx) * 0.35);
  b.vy *= 0.4;
  b.vz = Math.max(2.5, Math.abs(b.vz) * 0.4);
  b.shot = false;
  c0.sfx('save');
  c0.EXC = 0.7;
  c0.crowdRoar();
  endMo('gksave', 1.6, c0);
}

export function goalScored(ctx) {
  const c0 = getCtx(ctx);
  const { $, M, MO, S, T } = c0;
  if (M && M.comp === 'demo' && M.demo && M.demo.gk && MO.gkMode) {
    demoGkSave(c0);
    return;
  }
  const b = MO.ball;
  const sh = MO.lastShooter;
  b.inNet = true;
  b.vx *= 0.35;
  b.vy *= 0.35;
  c0.NETS = 1;
  c0.NETY = b.y;
  c0.NETZ = clamp(b.z, 0.2, 2);
  c0.NETG = b.x > 52 ? 1 : -1;
  let res = 'mategoal';
  if (MO.gkMode || (sh && sh.team === 1) || MO.mirror) res = 'conceded';
  else if (MO.ai) res = 'aigoal';
  else if (sh && sh.me) {
    res = 'goal';
    MO.sot++;
    if (bigGoal(c0)) {
      MO.bigG = MO.t;
      c0.vib([70, 50, 140, 60, 220]);
    }
    if ((M.comp === 'demo' || (c0.idolHere() && M.home !== false && !M.trial && M.comp !== 'intl' && M.comp !== 'nq')) && !MO.mirror) {
      MO.idolCel = MO.t;
      if (M.comp === 'demo') MO.rpDone = true;
    }
    MO.goalInfo = Object.assign({}, MO.lastKick || {}, { min: Math.round(M.min), mt: MO.type, beat: MO.beat || 0 });
    if (MO.lastKick && MO.lastKick.st && !M.trial && M.comp !== 'train' && M.comp !== 'demo') {
      const n = Math.round(Math.max(5, c0.fbase() * 0.0008));
      S.fans += n;
      const tt = '👥 +' + n + ' · ' + T('sh_' + MO.goalInfo.st);
      setTimeout(() => c0.toast(tt), 900);
    }
    if (!M.trial && M.comp !== 'demo' && c0.playsMoments() && !c0.isMgr()) {
      MO.goalInfo.wk = c0.wkMatch(MO.goalInfo, (M.st.g || 0) + 1);
    }
  } else if (sh && sh.fromMe) res = 'assist';
  endMo(res, MO.idolCel != null ? 7 : 3.2, c0);
  c0.sfx('net');
  $('hint').classList.add('hidden');
  const who = sh || MO.me;
  const ty = who.y < 34 ? 3 : 65;
  const dx = clamp(who.x + 3, 80, 103) - who.x;
  const dy = ty - who.y;
  const dd = hyp(dx, dy) || 1;
  const L2 = Math.min(9, dd);
  MO.goalT = MO.t;
  MO.cel = {
    who,
    type: who.me ? myCel(c0) : pick(['up', 'plane', 'point', 'fist']),
    t0: MO.t,
    tx: who.x + (dx / dd) * L2,
    ty: who.y + (dy / dd) * L2,
  };
  who.celeb = true;
  if (MO.cel.type === 'corner') {
    const cy0 = who.y < 34 ? 0 : 68;
    Object.assign(MO.cel, { fx: 105, fy: cy0, tx: 104.2, ty: cy0 + 0.8 });
    MO.endAt = Math.max(MO.endAt, MO.t + hyp(104.2 - who.x, cy0 + 0.8 - who.y) / 9 + 2.6);
  }
  if ((MO.idolCel != null || (MO.bigG != null && M && M.home !== false && !MO.pso)) && who.me) {
    Object.assign(MO.cel, { idol: 1, type: 'up', tx: 108.8, ty: 34 + (who.y < 34 ? -1 : 1) * rr(6.5, 10) });
  }
}

export const CEL_CLOSE = typeof location !== 'undefined' && /[?&]primo=0/.test(location.search) ? 0 : 1;

export function celebMove(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const c = MO.cel;
  const el = MO.t - c.t0;
  if (c.idol && p.x > 106.6 && !c.jmp) {
    c.jmp = 1;
    p.jump = 0.55;
    c0.sfx('whoosh');
  }
  if (p.bike || p.lying > 0 || p.stun > 0) {
    moveTo(p, p.x, p.y, 0, dt);
    return;
  }
  if (el < 0.3) {
    moveTo(p, p.x, p.y, 0, dt);
    return;
  }
  const d = hyp(c.tx - p.x, c.ty - p.y);
  if (d > 0.5 && !(p.arrT && (c.type === 'calm' || c.type === 'corner'))) {
    p.pose =
      c.type === 'kneel'
        ? d < 3.2
          ? 'kneel'
          : null
        : c.type === 'dive'
          ? d < 3.6 || p.dvT != null
            ? 'dive'
            : null
          : c.type === 'plane' || c.type === 'up' || c.type === 'point' || c.type === 'fist'
            ? c.type
            : null;
    p.poseT = el;
    if (p.pose === 'dive' && p.dvT == null) {
      p.dvT = MO.t;
      p.dvd = p.vx + p.vy >= 0 ? 1 : -1;
      c0.sfx('whoosh');
    }
    moveTo(
      p,
      c.tx,
      c.ty,
      c.type === 'kneel' && d < 3.2
        ? Math.max(2, d * 2)
        : p.pose === 'dive'
          ? Math.max(1.2, d * 2.2)
          : c.type === 'corner'
            ? 9
            : 6.8,
      dt
    );
  } else {
    p.pose = c.type;
    p.poseT = (p.poseT || 0) + dt;
    if (!p.arrT) {
      p.arrT = MO.t;
      p.poseT = 0.01;
    }
    if (((c.type === 'jump' && p.poseT > 0.6) || (c.type === 'zen' && p.poseT > 1.8)) && !c.roar) {
      c.roar = 1;
      c0.crowdRoar();
    }
    if (c.type === 'calm') moveTo(p, c.tx - 1.4, c.ty + 1.4, 1.1, dt);
    else if (c.type === 'corner' && c.fx) {
      const a = Math.PI * 0.75 + Math.sin(p.poseT * 2.2) * 1.1;
      moveTo(p, c.fx + Math.cos(a) * 1.1, c.fy + Math.sin(a) * 1.1, 2.6, dt);
    } else moveTo(p, p.x, p.y, 0, dt * (c.type === 'kneel' || c.type === 'dive' ? 0.3 : 1));
  }
}

export function recTry(ctx) {
  const c0 = getCtx(ctx);
  const { M, MO, T } = c0;
  const b = MO.ball;
  const o = b.owner;
  if (
    !MO ||
    MO.res ||
    MO.ai ||
    MO.mirror ||
    MO.gkMode ||
    MO.gk2 ||
    MO.pend ||
    MO.static ||
    MO.trial ||
    MO.les ||
    MO.ctry ||
    MO.rcvX ||
    MO.won === false ||
    (MO.rcvN || 0) >= 2 ||
    MO.type === 'defend' ||
    MO.type === 'press'
  ) {
    return false;
  }
  if (!o || o.team !== 1 || o.role !== 'def') return false;
  MO.rcvN = (MO.rcvN || 0) + 1;
  MO.won = false;
  MO.rcv = { end: MO.t + 4.2 };
  MO.tOff = MO.t;
  MO.meT = null;
  for (const q of MO.pl) {
    if (q.team === 1 && q.role === 'def' && !q.wall) {
      q.opp = true;
      q.hold = 0;
      q.holdT = rr(0.9, 1.6);
    }
  }
  c0.banner(T('bRcv'), '', 1.4);
  c0.sfx('ooh');
  setHint(c0);
  return true;
}

export function loseBall(by, ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  if (recTry(c0)) return;
  if (MO.gk2 && MO.gk2.rv) {
    MO.gk2.rv.ph = 'end';
    MO.gk2.rv.lost = 1;
    c0.banner(T('g3Lost'), '', 1.5);
    c0.sfx('ooh');
    endMo('gksave', 1.8, c0);
    return;
  }
  if (MO.pend) {
    endMo(MO.pend, 1, c0);
  } else {
    if (MO.type !== 'build' || MO.why === 'intme' || MO.lossMe) MO.lost++;
    endMo('lost', 1, c0);
  }
}

export function twPos(p) {
  const tw = p.tw;
  if (!tw) return [p.x, p.y];
  const u = clamp((tw.t - (tw.h || 0)) / Math.max(1e-3, tw.d - (tw.h || 0)), 0, 1);
  const e = u * u * (3 - 2 * u);
  const cb = Math.sin(u * Math.PI);
  return [tw.x0 + (p.x - tw.x0) * e + (tw.cx || 0) * cb, tw.y0 + (p.y - tw.y0) * e + (tw.cy || 0) * cb];
}

export function twBall(b, ctx) {
  const c0 = getCtx(ctx);
  const tw = b.tw;
  if (!tw) return [b.x, b.y, b.z];
  const u = clamp((tw.t - (tw.h || 0)) / Math.max(1e-3, tw.d - (tw.h || 0)), 0, 1);
  const e = u * u * (3 - 2 * u);
  const side = tw.ex ? 0 : tw.k === 'elastic' ? Math.sin(u * Math.PI * 2) * 0.5 : 0;
  const uu = clamp(tw.t / tw.d, 0, 1);
  const bo = tw.ex ? c0.kfBall(tw.k, uu) : 0;
  const bf = tw.ex && tw.fw ? c0.kfBall(tw.k, uu, 2) : 0;
  const cb = tw.cx != null ? Math.sin(u * Math.PI) : 0;
  return [
    tw.x0 + (b.x - tw.x0) * e + (tw.ex ? tw.ex.x * bo + (tw.fw ? tw.fw.x * bf : 0) : 0) + (tw.cx || 0) * cb,
    tw.y0 + (b.y - tw.y0) * e + side + (tw.ex ? tw.ex.y * bo + (tw.fw ? tw.fw.y * bf : 0) : 0) + (tw.cy || 0) * cb,
    b.z + Math.sin(u * Math.PI) * tw.z,
  ];
}

export function recFrame(ctx) {
  const c0 = getCtx(ctx);
  const { MO, DRL, TT } = c0;
  const b = MO.ball;
  if (!MO.rec) MO.rec = [];
  const last = MO.rec[MO.rec.length - 1];
  if (last && MO.t - last.t < 1 / 30) return;
  const bp = twBall(b, c0);
  const rf = MO.ref;
  MO.rec.push({
    t: MO.t,
    s: MO.slow > 0 ? 1 : 0,
    lb: MO.slow > 0 && DRL && DRL.good && TT < DRL.t ? DRL.txt : null,
    b: [bp[0], bp[1], bp[2], b.rot || 0],
    r: rf ? [rf.x, rf.y, rf.vx, rf.vy, rf.ph] : null,
    p: MO.pl.map((q) => {
      const w = twPos(q);
      return [
        w[0],
        w[1],
        q.vx,
        q.vy,
        q.ph,
        q.kick,
        q.jump,
        q.dive ? Object.assign({}, q.dive) : null,
        q.bike ? [q.bike.st === 'kick' ? 1 : q.bike.st === 'swing' ? 2 : 0, q.bike.t] : null,
        q.lying || 0,
        q.skill ? [q.skill.k, q.skill.t, q.skill.d || 0.45] : null,
        q.spin || 0,
        q.slide ? [q.slide.vx || 0.01, q.slide.vy || 0.01] : null,
        q.big || 0,
      ];
    }),
  });
  if (MO.rec.length > 900) MO.rec.shift();
}

export function rpSlow(r, t) {
  let i = 0;
  while (i < r.length - 2 && r[i + 1].t < t) i++;
  return r[i] && r[i].s ? 0.4 : 1;
}

export function hintContact(ctx) {
  const c0 = getCtx(ctx);
  const { MO, CTRL, BTNM, T } = c0;
  const k = MO.contact.type === 'header' ? 'hintHead' : MO.contact.type === 'bike' ? 'hintBike' : 'hintVolley';
  const t = T(k);
  if (CTRL !== 'joy') return t;
  const m = t.match(/^[^!！]*[!！]/);
  return (m ? m[0] + ' ' : '') + T(BTNM ? 'hcB' : k === 'hintHead' ? 'hcJh' : 'hcJ', { s: T('jShoot') });
}

export function updMoment(dt, ctx) {
  const c0 = getCtx(ctx);
  const { $, M, MO, S, CTRL, BK_UC, DLB, T } = c0;
  const b = MO.ball;
  const me = MO.me;
  if (b.tw) {
    b.tw.t += dt;
    if (b.tw.t >= b.tw.d) b.tw = null;
  }
  if (dt <= 0 && (MO.contact || MO.aim)) return;
  MO.t += dt;
  if (MO.ctry) c0.ctryTick();
  if (MO.trial === 'move' && MO.trT && !MO.res && hyp(me.x - MO.trT.x, me.y - MO.trT.y) < 2.2) {
    if (MO.ctry) c0.ctryReach();
    else {
      MO.moveOk = true;
      endMo('ok', 0.7, c0);
    }
  }
  if (MO.trial && !MO.ctry && !MO.les && !MO.res && MO.t > 14) endMo('time', 0.8, c0);
  if (MO.offs && MO.t >= MO.offs && !MO.res) {
    MO.offs = 0;
    endMo('offside', 1.1, c0);
    c0.sfx('whistle1');
    return;
  }
  if (MO.ai && MO.gkMode && MO.gkZ && MO.gkZ.tapped === undefined && MO.t >= MO.gkZ.reveal + 0.1) aiGkTap(c0);
  if (MO.gkZ && MO.gkZ.tapped === undefined && MO.contact && MO.t > MO.gkZ.t0 + MO.gkZ.T * 0.98) {
    MO.contact = null;
  }
  if (MO.tap) {
    MO.tap.t += dt * 2;
    if (MO.tap.t > 1) MO.tap = null;
  }
  if (!MO.cel || MO.t - MO.goalT < 0.8) recFrame(c0);
  if (MO.res) {
    const c = MO.cel;
    if (MO.gkMode && MO.me) {
      MO.me.rush = null;
      MO.me.vx = MO.me.vy = 0;
    }
    for (const p of MO.pl) {
      p.kick = Math.max(0, (p.kick || 0) - dt);
      if (p.skill) {
        p.skill.t += dt;
        if (p.skill.t > (p.skill.d || 0.45)) p.skill = null;
      }
      if (p.tw) {
        p.tw.t += dt;
        if (p.tw.t >= p.tw.d) p.tw = null;
      }
      if (MO.gkMode && p === MO.me && p.dive) {
        updDive(p, dt, c0);
        continue;
      }
      c0.bikeTick(p, dt);
      if (p.jump > 0) p.jump -= dt;
      if (p.lying > 0) p.lying -= dt;
      if (p.stun > 0) p.stun -= dt;
      if (p.dive) updDive(p, dt, c0);
      if (c && p === c.who) celebMove(p, dt, c0);
      else if (
        c &&
        p.team === c.who.team &&
        p.role !== 'gk' &&
        !(MO.gkMode && p === MO.me) &&
        MO.t - c.t0 > (CEL_CLOSE && MO.idolCel == null ? 1.9 : 0.7)
      ) {
        if (CEL_CLOSE && MO.idolCel == null) {
          if (p.cs == null) p.cs = p.x - c.who.x + (p.y - c.who.y) > 0 ? 1 : -1;
          const k = MO.pl.filter((q) => q.celeb && q !== c.who && q.cs === p.cs).indexOf(p);
          const cn = c.type === 'corner' && c.fx;
          const ox = cn ? c.fx : c.who.x;
          const oy = cn ? c.fy : c.who.y;
          const r = (cn ? 3.6 : 2.6) + Math.max(0, k) * 1.1;
          const gx = ox + p.cs * r * 0.72 + (cn ? -1.2 : 0.6);
          const gy = oy + p.cs * r * 0.72 + (cn ? 1.2 : -0.6);
          const d = hyp(gx - p.x, gy - p.y);
          if (d > 0.4) moveTo(p, gx, gy, 6.5, dt);
          else moveTo(p, p.x, p.y, 0, dt);
        } else {
          const d = hyp(c.who.x - p.x, c.who.y - p.y);
          if (d > 1.4) moveTo(p, c.who.x, c.who.y, 6.5, dt);
          else moveTo(p, p.x, p.y, 0, dt);
        }
        p.celeb = true;
      } else moveTo(p, p.x, p.y, 0, dt * 0.5);
    }
    stepBall(dt, c0);
    return;
  }
  if (
    !MO.gkMode &&
    !gkClaimOn(c0) &&
    !b.owner &&
    !MO.contact &&
    b.kicker !== me &&
    !(b.intended === me && !b.cross && b.lastPasser && b.lastPasser.team === 0 && MO.type !== 'rebound' && MO.type !== 'bike') &&
    me.stun <= 0 &&
    MO.cdone !== b.kid &&
    b.z > 0.35 &&
    b.z < 2.9 &&
    hyp(b.vx, b.vy, b.vz) > 3
  ) {
    const dm = hyp(me.x - b.x, me.y - b.y);
    if (dm < 1.8) {
      MO.cdone = b.kid;
      if (MO.ai) {
        const hd = b.z > 1.25;
        if (hd) {
          b.z = 2.05;
          me.jump = 0.3;
          me.head = 1;
          c0.sfx('header');
        } else {
          b.z = clamp(b.z, 0.35, 1.1);
        }
        const dg = hyp(105 - b.x, 34 - b.y);
        if (dg < 22 && Math.abs(b.y - 34) < 16) {
          kickShot(
            me,
            hd ? rr(30.2, 37.8) : rand() < 0.5 ? rr(30.8, 32.6) : rr(35.4, 37.2),
            hd ? rr(0.2, 1.2) : rr(0.3, 1.6),
            hd ? 0.6 : 0.8,
            0,
            c0
          );
        } else {
          const t = bestPass(me, c0);
          if (t) kickPass(me, t.lx, t.ly, t.q, c0);
          else {
            b.vx *= 0.2;
            b.vy *= 0.2;
            b.vz = 0.5;
            b.owner = me;
          }
        }
        return;
      }
      let dd = 9;
      let dp = null;
      for (const q of MO.pl) {
        if (q.role === 'def') {
          const e = hyp(q.x - b.x, q.y - b.y);
          if (e < dd) {
            dd = e;
            dp = q;
          }
        }
      }
      if (dp && dd < dm - 0.3 && rand() < (MO.type === 'rebound' ? 0.15 : MO.type === 'bike' ? 0.22 : 0.42)) {
        {
          const sp2 = hyp(b.vx, b.vy) || 1;
          dp.x = b.x + (b.vx / sp2) * 0.12;
          dp.y = b.y + (b.vy / sp2) * 0.12;
          b.z = Math.max(b.z, 1.9);
        }
        dp.jump = 0.3;
        dp.head = 1;
        c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
        c0.sfx('header');
        b.vx = -Math.abs(b.vx) * 0.3 - 5;
        b.vy = rr(-6, 6);
        b.vz = rr(3, 6);
        b.kicker = dp;
        b.kt = 0;
        b.land = null;
        c0.sfx('block');
        if (MO.pend) endMo(MO.pend, 1, c0);
        else {
          MO.lost++;
          endMo('cleared', 1.1, c0);
        }
        return;
      }
      MO.contact = {
        type:
          b.z > 0.9 &&
          b.z < (MO.type === 'bike' ? 2.4 : 2.0) &&
          hyp(105 - me.x, 34 - me.y) < 20 &&
          b.vx * (105 - me.x) + b.vy * (34 - me.y) <
            (MO.type === 'bike' ? 0.6 : -0.15) * hyp(b.vx, b.vy) * hyp(105 - me.x, 34 - me.y) &&
          (MO.type === 'bike' || GWIN.MO_BIKE || rand() < 0.6)
            ? 'bike'
            : b.z > 1.25
              ? 'header'
              : 'volley',
      };
      MO.aim = null;
      MO.meT = null;
      me.vx = me.vy = 0;
      {
        const sp2 = hyp(b.vx, b.vy) || 1;
        const ux = b.vx / sp2;
        const uy = b.vy / sp2;
        if (MO.contact.type === 'bike') {
          const bd = 105 - b.x + (34 - b.y) >= 0 ? 1 : -1;
          const bf = c0.bikeFoot(BK_UC, bd);
          b.z = bf.y;
          me.x = b.x - bf.x / 2;
          me.y = b.y - bf.x / 2;
          me.bike = { t: 0, st: 'air' };
          me.jump = 0;
        } else if (MO.contact.type === 'header') {
          b.z = 2.08;
          me.x = b.x + ux * 0.12;
          me.y = b.y + uy * 0.12;
          me.jump = 0.3;
          me.head = 1;
        } else {
          b.z = clamp(b.z, 0.35, 1.1);
          const gx = 105 - b.x;
          const gy = 34 - b.y;
          const gl = hyp(gx, gy) || 1;
          me.x = b.x - (gx / gl) * 0.55;
          me.y = b.y - (gy / gl) * 0.55;
        }
      }
      $('hint').textContent = hintContact(c0);
      c0.sfx('tick');
      return;
    }
  }
  if (MO.auto && b.owner && b.owner.role === 'mate') {
    const tk = b.owner;
    tk.hold += dt;
    if (MO.type === 'cross') moveTo(tk, Math.min(tk.x + 4, 100), tk.y, mateSpd(c0) * 0.8, dt);
    else if (MO.type === 'bike') moveTo(tk, Math.min(tk.x + 0.5, 103), tk.y, mateSpd(c0) * 0.5, dt);
    else moveTo(tk, tk.x, tk.y, 0, dt);
    if (tk.hold > MO.auto.t) {
      const tg =
        MO.type === 'bike'
          ? { x: me.x - 0.5, y: me.y + (me.y < 34 ? 0.4 : -0.4), z: 1.1 }
          : MO.type === 'cross'
            ? { x: clamp(me.x + rr(2.5, 5.5), 94, 101.5), y: clamp(me.y + rr(-3, 3), 27, 41) }
            : { x: clamp(me.x + rr(2.5, 6), 94, 101.5), y: clamp(me.y + rr(-3.5, 3.5), 27.5, 40.5) };
      if (MO.mark && MO.type !== 'bike') {
        tg.x = clamp(MO.mark.x + rn() * 0.7, 93, 101.5);
        tg.y = clamp(MO.mark.y + rn() * 0.9, 26.5, 41.5);
      }
      kickCross(tk, tg.x, tg.y, tg.z, c0);
      MO.auto = null;
    }
    b.x = tk.x + (tk.x > 104 ? -0.4 : 0.6);
    b.y = tk.y + (tk.y < 34 ? 0.4 : -0.4);
    b.z = 0;
    for (const p of MO.pl) {
      if (p === tk) continue;
      if (p.role === 'me') {
        if (MO.meT) moveTo(p, MO.meT.x, MO.meT.y, meSpd(c0), dt);
        else moveTo(p, p.x, p.y, 0, dt);
      } else if (p.role === 'def' && p.markMe) {
        const gx = 105 - me.x;
        const gy = 34 - me.y;
        const gd = hyp(gx, gy) || 1;
        moveTo(p, me.x + (gx / gd) * 1.1, me.y + (gy / gd) * 1.1, defSpd(c0) * 0.9, dt);
      } else moveTo(p, p.x, p.y, 0, dt);
    }
    if (MO.meT && hyp(MO.meT.x - me.x, MO.meT.y - me.y) < 0.4) MO.meT = null;
    return;
  }
  if (b.shot && !b.owner && !MO.res && !b.inNet && b.z < 0.05 && b.vz <= 0.01) {
    const fr = c0.WX ? (c0.WX.k === 'rain' ? 0.55 : c0.WX.k === 'snow' ? 1.15 : 0.75) : 0.75;
    if (b.x + Math.max(0, b.vx) / fr < 104.6) {
      b.shot = false;
      b.chk = new Set();
      const k = MO.gk;
      if (k && k.plan && !k.dive) k.plan = null;
    }
  }
  const own = b.owner;
  thrTick(dt, own, c0);
  if (!S.callH && !M.trial && mateHas(c0) && MO.t > 1) {
    S.callH = 1;
    c0.save();
    c0.toast(T(CTRL === 'joy' ? 'callHintJ' : 'callHint'));
    clearTimeout(c0.TOT);
    c0.TOT = setTimeout(() => {
      $('toast').style.opacity = 0;
    }, 4500);
  }
  let presser = null;
  if (own && own.team === 0) {
    let bd = 1e9;
    for (const p of MO.pl) {
      if (p.role === 'def' && !p.still && !(p.wall && !MO.kicked) && p.stun <= 0) {
        const d = hyp(p.x - own.x, p.y - own.y);
        if (d < bd) {
          bd = d;
          presser = p;
        }
      }
    }
  }
  let presser2 = null;
  if (presser && own === me && (MO.beat || 0) > 0 && (SS(c0) || HS(c0))) {
    let bd = 15;
    for (const p of MO.pl) {
      if (p.role === 'def' && p !== presser && !p.still && !p.wall && p.stun <= 0) {
        const d = hyp(p.x - own.x, p.y - own.y);
        if (d < bd) {
          bd = d;
          presser2 = p;
        }
      }
    }
  }
  const att = MO.pl.filter((p) => p.team === 0 && p !== own);
  const marked = new Set();
  const loose = !own;
  const dch = loose ? chaser(1, c0) : null;
  const mch = loose ? (MO.ai || MO.static || M.trial || M.comp === 'train' ? chaser(0, c0) : chaser0(c0)) : null;
  if (me.tcd > 0) me.tcd -= dt;
  if (MO.fcd > 0) MO.fcd -= dt;
  if (MO.cpCd > 0) MO.cpCd -= dt;
  {
    const mv = hyp(me.vx, me.vy) > 1.2;
    const f = c0.moFat();
    if (MO.sprint && mv) M.sta = Math.max(0, M.sta - (dt * (1 + 0.3 * f)) / 3.5);
    else M.sta = Math.min(c0.staMax(f), M.sta + dt * 0.16 * (1 - 0.35 * f));
    if (M.sta <= 0) MO.sprint = false;
  }
  if (!MO.won && own && own.team === 0) {
    MO.won = true;
    MO.tW = MO.t;
    for (const q of MO.pl) {
      if (q.opp) {
        q.opp = false;
        q.hold = 0;
      }
    }
    if (own === me) {
      MO.recMe = 1;
      c0.banner(T('bWon'), '', 1);
      c0.sfx('level');
      c0.vib(40);
    }
    if (MO.type === 'defend') {
      if (own === me) MO.recMe = 1;
      endMo('recovered', 1.2, c0);
      return;
    }
    setHint(c0);
  }
  for (const p of MO.pl) {
    p.kick = Math.max(0, p.kick - dt);
    if (p.skill) {
      p.skill.t += dt;
      if (p.skill.t > (p.skill.d || 0.45)) p.skill = null;
    }
    if (p.tw) {
      p.tw.t += dt;
      if (p.tw.t >= p.tw.d) p.tw = null;
    }
    if (p.spin > 0) p.spin -= dt;
    c0.bikeTick(p, dt);
    if (p.jump > 0) p.jump -= dt;
    if (p.lying > 0) p.lying -= dt;
    if (p.stun > 0) {
      p.stun -= dt;
      moveTo(p, p.x, p.y, 0, dt);
      continue;
    }
    if (MO.gk2 && MO.gk2.ux) {
      const U = MO.gk2.ux;
      if (p === U.sh || p === gk2K(c0)) continue;
      if (MO.gkLive) {
        uxOther(p, dt, c0);
        continue;
      }
    }
    if (MO.type === 'defend' && p.role === 'def') {
      oppAtk(p, dt, own, loose, dch, c0);
      continue;
    }
    if (!MO.won && p.opp) {
      pressOpp(p, dt, own, c0);
      continue;
    }
    if (!MO.won && p.role === 'mate') {
      if (MO.cp && MO.cp.p === p && MO.t < MO.cp.t && own && own.team === 1 && own.opp && p.stun <= 0) {
        const d = hyp(own.x - p.x, own.y - p.y);
        moveTo(p, own.x + own.vx * 0.2, own.y + own.vy * 0.2, mateSpd(c0) * 1.05, dt);
        p.tcd = (p.tcd || 0) - dt;
        if (d < 0.95 && p.tcd <= 0) {
          p.tcd = 0.7;
          if (rand() < 0.2) {
            b.owner = p;
            own.stun = 0.7;
            c0.sfx('tackle');
            MO.cp = null;
          } else c0.sfx('whoosh');
        }
        continue;
      }
      let tg = null;
      let td = 1e9;
      for (const q of MO.pl) {
        if (q.opp && q !== own) {
          const d = hyp(q.x - p.x, q.y - p.y);
          if (d < td) {
            td = d;
            tg = q;
          }
        }
      }
      if (loose && mch === p) {
        moveTo(p, b.x + b.vx * 0.25, b.y + b.vy * 0.25, mateSpd(c0), dt);
      } else if (tg && own) {
        const dx = own.x - tg.x;
        const dy = own.y - tg.y;
        const dl = hyp(dx, dy) || 1;
        moveTo(p, tg.x + (dx / dl) * 3.2 + (dy / dl) * 1.2, tg.y + (dy / dl) * 3.2 - (dx / dl) * 1.2, mateSpd(c0) * 0.7, dt);
      } else moveTo(p, p.x, p.y, 0, dt);
      continue;
    }
    if (p.role === 'me' && MO.gkMode) {
      gkMeUpd(p, dt, c0);
      continue;
    }
    if (p.role === 'def' && MO.gkMode) {
      gkOppUpd(p, dt, c0);
      continue;
    }
    if (MO.gkMode && p.role === 'mate') {
      gkMateUpd(p, dt, c0);
      continue;
    }
    if (p.role === 'me' && MO.ai) {
      aiMe(p, dt, own, loose, mch, c0);
      continue;
    }
    if (p.role === 'me') {
      if (MO.static && !MO.kicked) {
        moveTo(p, p.x, p.y, 0, dt);
        continue;
      }
      if (p.slide) {
        const sl = p.slide;
        sl.t += dt;
        const f = Math.exp(-2.6 * dt);
        sl.vx *= f;
        sl.vy *= f;
        p.vx = sl.vx;
        p.vy = sl.vy;
        p.x += sl.vx * dt;
        p.y += sl.vy * dt;
        const o2 = b.owner;
        if (!sl.hit && o2 && o2.team === 1 && o2.role !== 'gk' && hyp(p.x - b.x, p.y - b.y) < 1) {
          sl.hit = true;
          const pW = clamp(0.6 + ((c0.stat('pac') + c0.stat('dri')) / 2 - MO.str) / 80, 0.3, 0.85);
          const tkOk = rand() < pW;
          if (tkFoul(p, o2, sl, tkOk, c0)) {
            // fault ended play
          } else if (tkOk) {
            b.owner = null;
            release(p, c0);
            p.kick = 0;
            const l = hyp(sl.vx, sl.vy) || 1;
            b.vx = (sl.vx / l) * 5 + rr(-1.5, 1.5);
            b.vy = (sl.vy / l) * 5 + rr(-1.5, 1.5);
            b.vz = 0.4;
            b.kicker = p;
            b.kt = 0;
            o2.stun = 1;
            o2.lying = 1;
            c0.sfx('tackle');
            MO.recMe = 1;
          } else {
            c0.sfx('whoosh');
            c0.setDrl('slideMiss', false);
          }
        }
        if (sl.t > 0.55) {
          p.slide = null;
          p.stun = sl.hit && !b.owner ? 0.2 : 0.75;
          p.lying = p.stun;
        }
        continue;
      }
      let t = null;
      if (own === p) t = MO.meT;
      else if (MO.meT && b.land && !own) t = MO.meT;
      else if (b.intended === p && !own) t = b.land ? landView(b) : { x: b.tx, y: b.ty };
      else if (MO.meT) t = MO.meT;
      else if (MO.joyStop) t = null;
      else if (b.land && b.cross && !own && b.lastPasser && b.lastPasser.team === 0) t = landView(b);
      else if (loose && mch === p && b.z < 1.2 && !b.land) t = { x: b.x + b.vx * 0.25, y: b.y + b.vy * 0.25 };
      else if (own && own.team === 0) t = { x: Math.min(own.x + 7, 99), y: clamp(p.y + (34 - p.y) * 0.25, 8, 60) };
      if (t) {
        moveTo(p, t.x, t.y, meSpd(c0) * (own === p ? dribF(c0) : 1) * (MO.sprint && M.sta > 0 ? 1.2 : 1), dt);
        if (own === p && hyp(t.x - p.x, t.y - p.y) < 0.4) MO.meT = null;
      } else moveTo(p, p.x, p.y, 0, dt);
      if (MO.meT && own !== p && hyp(MO.meT.x - p.x, MO.meT.y - p.y) < 0.4) MO.meT = null;
    } else if (p.role === 'mate') {
      if (own === p) mateWithBall(p, dt, me, c0);
      else if (b.intended === p && !own) {
        const far = hyp(b.tx - p.x, b.ty - p.y) > 3;
        moveTo(p, far ? b.tx : b.x + b.vx * 0.3, far ? b.ty : b.y + b.vy * 0.3, mateSpd(c0), dt);
      } else if (loose && !b.shot && (mch === p || pathNear(p, b))) {
        moveTo(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, mateSpd(c0), dt);
      } else if (p.run && MO.t < p.run.t) {
        moveTo(p, p.run.x, p.run.y, mateSpd(c0), dt);
      } else if (thrOn(p, c0) && own === me) {
        moveTo(p, p.thr.x, p.thr.y, mateSpd(c0) * 1.08, dt);
      } else if (own === me && !MO.static) {
        const o = supportSpot(p, me, c0);
        moveTo(p, o.x, o.y, mateSpd(c0) * (o.sp || 0.9), dt);
      } else if (own && own.team === 0 && own.role === 'mate' && own !== p && !MO.static && !M.trial) {
        const o = supportSpot(p, own, c0);
        moveTo(p, o.x, o.y, mateSpd(c0) * (o.sp || 0.9), dt);
      } else {
        const tx =
          MO.static && !MO.kicked
            ? p.sx
            : Math.min(
                clamp(Math.max(p.sx, b.x + (p.adv || 3)), 40, 99),
                b.owner && b.owner.team === 0 ? Math.max(onsideX(c0), b.x) : 99
              );
        moveTo(p, tx, p.sy + (b.y - 34) * 0.15, mateSpd(c0) * 0.82, dt);
      }
    } else if (p.role === 'def') {
      if ((p.wall && (!MO.kicked || MO.t - (MO.kickT || 0) < 1.1)) || p.still) {
        moveTo(p, p.x, p.y, 0, dt);
        continue;
      }
      if (p.slide) {
        const sl = p.slide;
        sl.t += dt;
        const f = Math.exp(-2.6 * dt);
        sl.vx *= f;
        sl.vy *= f;
        p.vx = sl.vx;
        p.vy = sl.vy;
        p.x += sl.vx * dt;
        p.y += sl.vy * dt;
        const o2 = b.owner;
        const sll = hyp(sl.vx, sl.vy) || 1;
        const fx = p.x + (sl.vx / sll) * 0.6;
        const fy = p.y + (sl.vy / sll) * 0.6;
        if (!sl.hit && o2 && o2.team === 0 && hyp(fx - b.x, fy - b.y) < 0.6) {
          sl.hit = true;
          const pS = o2.me ? clamp(0.6 + (MO.str - c0.stat('dri')) / 80, 0.3, 0.85) : 0.7;
          if (rand() < pS) {
            b.owner = null;
            release(p, c0);
            p.kick = 0;
            const l = hyp(sl.vx, sl.vy) || 1;
            b.vx = (sl.vx / l) * 7 + rr(-2, 2);
            b.vy = (sl.vy / l) * 7 + rr(-2, 2);
            b.vz = 0.5;
            b.kicker = p;
            MO.why = 'slide';
            c0.sfx('tackle');
            if (o2.me) {
              o2.stun = 0.35;
              c0.setDrl('dribLost', false);
              if (MO.injHere) {
                p.slide = null;
                c0.injStart();
                return;
              }
            }
          } else if (o2.me && hyp(p.x - o2.x, p.y - o2.y) < 0.75) {
            o2.stun = 0.3;
            if (MO.injHere) {
              p.slide = null;
              c0.injStart();
              return;
            }
            const inBox = o2.x > 88.5 && Math.abs(o2.y - 34) < 20.1;
            if (inBox && rand() < 0.35 && M.comp !== 'train') {
              p.slide = null;
              p.stun = 1.2;
              p.lying = 1.2;
              toPenalty(c0);
              return;
            }
            c0.sfx('whoosh');
          }
        }
        if (sl.t > 0.55) {
          p.slide = null;
          p.stun = sl.hit ? 0.7 : 1.3;
          p.lying = p.stun;
        }
        continue;
      }
      if (own && own.team === 1) {
        if (own === p) moveTo(p, Math.max(2, p.x - 6), p.y, defSpd(c0) * 0.8, dt);
        else moveTo(p, Math.max(2, p.x - 2), p.y, defSpd(c0) * 0.5, dt);
      } else if (loose && b.land && p.markMe) {
        const gx = 105 - me.x;
        const gy = 34 - me.y;
        const gd = hyp(gx, gy) || 1;
        moveTo(
          p,
          me.x + (gx / gd) * 0.9 + (b.land.x - me.x) * 0.25,
          me.y + (gy / gd) * 0.9 + (b.land.y - me.y) * 0.25,
          defSpd(c0) * 0.92,
          dt
        );
      } else if (loose && b.land && dch === p) moveTo(p, b.land.x, b.land.y, defSpd(c0) * 0.88, dt);
      else if (loose && dch === p && !b.shot && !(b.intended && b.kt < 1.2 && hyp(p.x - b.x, p.y - b.y) > 2.5)) {
        moveTo(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, defSpd(c0), dt);
      } else if (p === presser) {
        const gx = 105 - own.x;
        const gy = 34 - own.y;
        const gd = hyp(gx, gy) || 1;
        const d = hyp(own.x - p.x, own.y - p.y);
        const behind = own.x > p.x - 0.3;
        moveTo(
          p,
          own.x + (gx / gd) * 0.35 + own.vx * 0.15,
          own.y + (gy / gd) * 0.35 + own.vy * 0.15,
          defSpd(c0) * (behind && d < 6 ? 1.07 : 0.98),
          dt
        );
        p.slideCd = (p.slideCd || 0) - dt;
        const mkSl = () => {
          const tx = own.x + own.vx * 0.3;
          const ty = own.y + own.vy * 0.3;
          const dx = tx - p.x;
          const dy = ty - p.y;
          const l = hyp(dx, dy) || 1;
          p.slide = { t: 0, vx: (dx / l) * 8, vy: (dy / l) * 8, hit: false };
          p.slideCd = 4.5;
          c0.sfx('whoosh');
        };
        if (p.slideWu > 0) {
          p.slideWu -= dt;
          if (p.slideWu <= 0) {
            p.slideWu = 0;
            if (d < 3.2 && own.team === 0) mkSl();
            else p.slideCd = 1;
          }
        } else if (p.slideCd <= 0 && d < 2.2 && d > 0.9 && !MO.static && rand() < dt * (behind ? 1.8 : 0.9)) {
          if (own.me) {
            p.slideWu = 0.35;
            c0.sfx('ooh');
          } else mkSl();
        }
      } else if (p === presser2) {
        const gx = 105 - own.x;
        const gy = 34 - own.y;
        const gd = hyp(gx, gy) || 1;
        moveTo(
          p,
          own.x + (gx / gd) * 1.3 + own.vx * 0.25,
          own.y + (gy / gd) * 1.3 + own.vy * 0.25,
          defSpd(c0) * (SS(c0) ? 1.02 : 0.95),
          dt
        );
      } else {
        let tg = null;
        let bd = 1e9;
        for (const a of att) {
          if (marked.has(a)) continue;
          const d = hyp(a.x - p.x, a.y - p.y);
          if (d < bd && d < 14) {
            bd = d;
            tg = a;
          }
        }
        if (tg) {
          marked.add(tg);
          if (thrOn(tg, c0) || b.thrP === tg) {
            moveTo(p, tg.x - 0.7, tg.y, defSpd(c0) * 0.9, dt);
          } else {
            const gx = 105 - tg.x;
            const gy = 34 - tg.y;
            const gd = hyp(gx, gy) || 1;
            moveTo(p, tg.x + (gx / gd) * 1.6, tg.y + (gy / gd) * 1.6, defSpd(c0) * 0.86, dt);
          }
        } else moveTo(p, Math.max(p.zx, Math.min(100, b.x + 3)), p.zy * 0.7 + b.y * 0.3, defSpd(c0) * 0.7, dt);
      }
    } else if (p.role === 'gk') {
      if (MO.gkLive && gk2LiveUpd(p, dt, loose, c0)) continue;
      if (p.plan && p.plan.t0 !== undefined) {
        updDive(p, dt, c0);
        continue;
      }
      const dist = hyp(105 - b.x, 34 - b.y);
      let tx;
      let ty;
      const ownM = own && own.team === 0;
      let alone = false;
      if (ownM && dist < 17) {
        alone = true;
        for (const d of MO.pl) if (d.role === 'def' && d.x > own.x && Math.abs(d.y - own.y) < 4) alone = false;
      }
      if (loose && b.land && b.land.x > 99.3 && Math.abs(b.land.y - 34) < 9.5 && !b.shot) {
        moveTo(p, b.land.x, b.land.y, 5.6, dt);
      } else if (alone && !MO.static) {
        const r = dist < 7 ? dist - 0.7 : Math.min(dist - 2, 1.5 + (17 - dist) * 0.3);
        tx = 105 - ((105 - b.x) * r) / Math.max(1, dist);
        ty = 34 + ((b.y - 34) * r) / Math.max(1, dist);
        moveTo(p, tx, ty, (dist < 7 ? 5.6 : 4.5) + (MO.gkStr - 60) * 0.03, dt);
        p.set = hyp(p.x - b.x, p.y - b.y) < 3.2;
      } else if (loose && !b.shot && b.x > 97 && Math.abs(b.y - 34) < 10 && hyp(b.vx, b.vy) < 9) {
        moveTo(p, b.x, b.y, 5.5, dt);
      } else if (
        loose &&
        !b.shot &&
        !MO.static &&
        b.x > 90 &&
        Math.abs(b.y - 34) < 13 &&
        b.z < 1.5 &&
        SS(c0) &&
        hyp(b.x - p.x, b.y - p.y) < hyp(b.x - me.x, b.y - me.y) + 2
      ) {
        moveTo(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, 6, dt);
      } else {
        const gd = clamp(dist * 0.1, 0.5, 3.2);
        tx = 105 - (gd * (105 - b.x)) / Math.max(1, dist);
        ty = 34 + ((b.y - 34) * gd) / Math.max(1, dist);
        if (MO.static && !MO.kicked) {
          tx = p.x;
          ty = p.y;
        }
        moveTo(p, tx, clamp(ty, 30.6, 37.4), 4.6, dt);
      }
    }
  }
  for (let i = 0; i < MO.pl.length; i++) {
    for (let j = i + 1; j < MO.pl.length; j++) {
      const a = MO.pl[i];
      const c = MO.pl[j];
      if (a.wall || c.wall) continue;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = hyp(dx, dy);
      if (d < 0.6 && d > 0.001) {
        const push = (0.6 - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        c.x += (dx / d) * push;
        c.y += (dy / d) * push;
      }
    }
  }
  if (b.owner && b.owner === own) {
    const sp = hyp(own.vx, own.vy);
    let fx = sp > 0.3 ? own.vx / sp : own.team === 0 || own.faceDir > 0 ? 1 : -1;
    let fy = sp > 0.3 ? own.vy / sp : 0;
    if (own.me) {
      if (own.bfx === undefined) {
        own.bfx = fx;
        own.bfy = fy;
      }
      const k2 = Math.min(1, dt * (CTRL === 'joy' ? 7 : 12));
      own.bfx += (fx - own.bfx) * k2;
      own.bfy += (fy - own.bfy) * k2;
      const l2 = hyp(own.bfx, own.bfy) || 1;
      fx = own.bfx / l2;
      fy = own.bfy / l2;
    }
    const bo = own.me && MO.holdSpr ? 0.95 : 0.6;
    b.x = own.x + fx * bo + 0.25;
    b.y = own.y + fy * bo + 0.35;
    b.z = 0;
    b.vx = own.vx;
    b.vy = own.vy;
    b.vz = 0;
    b.rot += sp * dt * 3;
    if (own.role === 'gk' || (MO.gkMode && own.me)) {
      b.x = own.x + fx * 0.28;
      b.y = own.y + fy * 0.28 + 0.05;
      b.z = 1.1;
      b.rot = 0;
    }
    if (own.team === 0 && own.role !== 'gk' && !MO.gkMode && b.x >= 105 && b.y > 30.45 && b.y < 37.55) {
      release(own, c0);
      MO.lastShooter = own;
      if (own.me) {
        MO.shots++;
        MO.lastKick = { type: 'foot', dist: 0, curl: false };
      }
      b.vx = 2;
      b.vy = 0;
      b.vz = 0;
      b.z = 0.1;
      goalScored(c0);
      return;
    }
    if (own.team === 0 && !(MO.gk2 && MO.gk2.rv)) {
      for (const d of MO.pl) {
        if (d.role !== 'def' || d.stun > 0 || (d.wall && !MO.kicked)) continue;
        if (hyp(d.x - b.x, d.y - b.y) < 0.7 && hyp(d.x - own.x, d.y - own.y) < 1.2) {
          d.tcd -= dt;
          if (d.tcd <= 0) {
            d.tcd = 0.5;
            const pT =
              (own.me
                ? clamp(
                    0.5 + (MO.str - c0.stat('dri')) / 60 + (MO.sprint ? (MO.holdSpr ? 0.12 : 0.07) : 0) - DLB.ok[c0.dLv()],
                    0.16,
                    0.85
                  )
                : MO.type === 'build'
                  ? 0.28
                  : 0.42) *
              (MO.ai ? 0.25 : 1) *
              (M.trial ? 0 : 1);
            if (rand() < pT) {
              const inBox = own.x > 88.5 && Math.abs(own.y - 34) < 20.1;
              if (own.me && inBox && rand() < 0.3 && M.comp !== 'train') {
                toPenalty(c0);
                return;
              }
              d.faceDir = own.x > d.x ? 1 : -1;
              b.owner = d;
              b.vx = b.vy = b.vz = 0;
              b.z = 0;
              b.kicker = d;
              b.kt = 0;
              d.kick = 0.3;
              d.vx = 2;
              d.vy = (d.y >= own.y ? 1 : -1) * 6;
              own.stun = Math.max(own.stun || 0, 0.45);
              own.vx *= 0.1;
              own.vy *= 0.1;
              c0.sfx('tackle');
              MO.why = 'tackle';
              MO.lossMe = !!own.me;
              if (own.me) c0.setDrl('dribLost', false);
              loseBall(undefined, c0);
              return;
            } else {
              d.stun = 0.55;
              d.vx *= 0.2;
              d.vy *= 0.2;
              c0.sfx('whoosh');
              if (own.me) {
                if (MO.ai) {
                  MO.beat = (MO.beat || 0) + 1;
                  c0.setDrl('dribOk', true, true);
                } else dmBeat(d, dmPick(d, own), 0.7, c0);
              }
            }
          }
        }
      }
      const k = MO.gk;
      if (hyp(k.x - own.x, k.y - own.y) < (k.set ? 1.25 : 0.95) && !k.plan) {
        k.tcd -= dt;
        if (k.tcd <= 0) {
          k.tcd = 0.5;
          if (rand() < clamp(0.34 + (k.set ? 0.08 : 0) + (MO.gkStr - c0.stat('dri')) / 100, 0.15, 0.66)) {
            b.owner = k;
            c0.sfx('catch');
            endMo(MO.pend || 'saved', 1.1, c0);
            return;
          }
        }
      }
    } else if (MO.type === 'defend' && own.team === 1) {
      const me2 = MO.me;
      if (hyp(me2.x - own.x, me2.y - own.y) < 0.95 && me2.stun <= 0 && !me2.slide && (me2.tcd || 0) <= 0) {
        me2.tcd = 0.6;
        if (rand() < clamp(0.4 + (c0.stat('dri') - MO.str) / 80, 0.15, 0.72)) {
          b.owner = me2;
          own.stun = 0.7;
          own.lying = 0.5;
          c0.sfx('tackle');
          c0.vib(30);
          MO.recMe = 1;
        } else {
          c0.sfx('whoosh');
          me2.stun = 0.4;
          if (MO.injHere) {
            c0.injStart();
            return;
          }
        }
      }
      const k = MO.gk;
      if (hyp(k.x - own.x, k.y - own.y) < 1.2 && !k.plan) {
        b.owner = k;
        c0.sfx('catch');
        endMo('saved', 1.1, c0);
        return;
      }
    }
  } else stepBall(dt, c0);
  if (MO.rcv && !MO.won && !MO.res && MO.t > MO.rcv.end) {
    MO.rcv = null;
    MO.rcvX = 1;
    loseBall(undefined, c0);
    return;
  }
  if (MO.pend && MO.t - MO.pendT > 2.6 && !b.owner) endMo(MO.pend, 0.6, c0);
  if (!MO.won && !MO.res && !(MO.gk2 && MO.gk2.fk && MO.gk2.ph === 'wall') && MO.t - (MO.tOff || 0) > (MO.type === 'defend' ? 12 : 10)) {
    endMo('time', 0.8, c0);
  }
  if (MO.t > (MO.static ? 9 : MO.type === 'build' ? 28 : 16) + MO.tW) endMo(MO.pend || 'time', 0.8, c0);
}

export function pressOpp(p, dt, own, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const me = MO.me;
  if (own === p) {
    p.hold += dt;
    const dm0 = hyp(me.x - p.x, me.y - p.y);
    const cpm = MO.cp && MO.cp.p && MO.t < MO.cp.t && !(MO.cp.p.stun > 0) ? MO.cp.p : null;
    const dm = cpm ? Math.min(dm0, hyp(cpm.x - p.x, cpm.y - p.y) + 0.7) : dm0;
    const ax = p.x - me.x;
    const ay = p.y - me.y;
    const al = hyp(ax, ay) || 1;
    moveTo(p, clamp(p.x + (ax / al) * 2 - 1.2, 74, 100), clamp(p.y + (ay / al) * 2, 3, 65), defSpd(c0) * (dm < 4 ? 0.62 : 0.4), dt);
    if (dm0 < 0.95 && me.stun <= 0 && !me.slide && (me.tcd || 0) <= 0) {
      me.tcd = 0.55;
      if (rand() < clamp(0.3 + (c0.stat('dri') - MO.str) / 90, 0.14, 0.55)) {
        b.owner = me;
        p.stun = 0.7;
        c0.sfx('tackle');
        MO.recMe = 1;
        return;
      } else {
        c0.sfx('whoosh');
        p.hold = Math.max(p.hold, p.holdT - 0.15);
      }
    }
    if (p.hold > p.holdT || (dm < 2.2 && p.hold > 0.25)) {
      let best = null;
      let bs = -1e9;
      for (const q of MO.pl) {
        if (!q.opp || q === p) continue;
        const D = hyp(q.x - p.x, q.y - p.y);
        if (D < 4 || D > 32) continue;
        let open = 9;
        for (const r of MO.pl) if (r.team === 0) open = Math.min(open, hyp(r.x - q.x, r.y - q.y));
        let lane = 9;
        for (const r of MO.pl) {
          if (r.team !== 0) continue;
          const rx = r.x - p.x;
          const ry = r.y - p.y;
          const ux = (q.x - p.x) / D;
          const uy = (q.y - p.y) / D;
          const pp = rx * ux + ry * uy;
          if (pp > 0.5 && pp < D - 0.5) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
        }
        const sc = Math.min(open, 8) * 1.1 + Math.min(lane, 3) * 1.6 - D * 0.05 + rand() * 2.2;
        if (sc > bs) {
          bs = sc;
          best = q;
        }
      }
      if (best) {
        kickPass(p, best.x + best.vx * 0.4, best.y + best.vy * 0.4, best, c0);
        p.hold = 0;
      } else p.hold = 0;
    }
  } else if (b.intended === p && !own) moveTo(p, b.tx, b.ty, defSpd(c0) * 0.9, dt);
  else {
    const hx = own ? own.x : b.x;
    const hy = own ? own.y : b.y;
    moveTo(p, clamp(p.zx * 0.75 + hx * 0.25 - 2, 80, 99), clamp(p.zy * 0.8 + hy * 0.2, 3, 65), defSpd(c0) * 0.55, dt);
  }
}

export function xiRating(pos, ctx) {
  const c0 = getCtx(ctx);
  const { M } = c0;
  const L = (M && M.xi) || c0.lineup();
  const P = L.filter((p) => p.pos === pos);
  if (!P.length) return M ? M.us : 60;
  return P.reduce((s, p) => s + c0.pfit(p), 0) / P.length;
}

export function fireChance(e, ctx) {
  const c0 = getCtx(ctx);
  const { M } = c0;
  M.min = Math.max(M.min, e.m);
  const watch = !M.skip && M.hl !== false;
  if (mgrMatch(c0)) c0.feed(e.k === 'ch' ? 'cm_chance' : 'cm_chanceT', {}, e.k === 'ch' ? 'hot' : 'bad');
  if (watch) startChance(e, c0);
  else resolveChance(e, c0);
  c0.updSB();
}

export function resolveChance(e, ctx) {
  const c0 = getCtx(ctx);
  const { M, T } = c0;
  const ours = e.k === 'ch';
  const d = ours ? M.us - M.oppStr : M.oppStr - M.us;
  const p = clamp((e.b ? 0.42 : 0.14) + d / 150, 0.03, 0.85);
  const goal = rand() < p;
  if (goal) {
    if (ours) {
      M.sc[0]++;
      c0.toast(T('scores', { t: M.usName }));
      c0.sfx('goal');
      c0.crowdRoar();
    } else {
      M.sc[1]++;
      c0.toast(T('scores', { t: M.oppName }));
      c0.sfx('ooh');
    }
  }
  if (mgrMatch(c0)) chanceResult(ours, goal, !!e.b, c0);
  if (goal) tlAdd(ours ? 0 : 1, undefined, c0);
  M.pendMe = null;
  M.wait = 0.4;
}

export function startChance(e, ctx) {
  const c0 = getCtx(ctx);
  const { M, S, T } = c0;
  const ours = e.k === 'ch';
  const gkPm = c0.playsMoments() && S.pos === 'GK';
  if (c0.playsMoments() && !M.redMe && ours !== gkPm) {
    startMoment(c0.pickMo(), undefined, c0);
    if (gkPm) c0.MO.pmOc = 1;
    else c0.MO.str += e.b ? -5 : 4;
    c0.MO.big = e.b;
    return;
  }
  const type = ours ? pick(e.b ? ['edge', 'run', 'break', 'break2'] : ['wing', 'run', 'edge']) : 'save';
  const otype = pick(
    e.b ? ['edge', 'run', 'break', 'break2', 'cross', 'corner'] : ['wing', 'run', 'edge', 'cross', 'corner', 'fk']
  );
  startMoment(ours ? type : otype, !ours, c0);
  const MO = c0.MO;
  MO.ai = true;
  if (gkPm && ours && MO.me && MO.ctx) MO.me.kit = randLook(MO.ctx.k0, mateNum(ri(2, 23), c0), c0);
  if (MO.cd) {
    MO.cd = 0;
    MO.frozen = 1.5;
  }
  MO.ours = ours;
  MO.big = e.b;
  MO.str = ours ? M.oppStr + (e.b ? -9 : 5) : Math.round(M.us + (e.b ? -9 : 5));
  if (MO.gkStr !== undefined) MO.gkStr = MO.str - (e.b ? 16 : 2);
  const L = M.xi || c0.lineup();
  const avg = (pos, k) => {
    const P = L.filter((p) => p.pos === pos && p.sk);
    return P.length ? P.reduce((t, p) => t + (p.sk[k] != null ? p.sk[k] : p.ovr || M.us) + (p.fm || 0) * 1.2, 0) / P.length : M.us;
  };
  if (ours) {
    c0.AIST = {
      pac: Math.round(avg('FW', 'pac') * 0.6 + avg('MF', 'pac') * 0.4),
      sho: Math.round(avg('FW', 'sho')),
      pas: Math.round(avg('MF', 'pas')),
      dri: Math.round(avg('FW', 'dri') * 0.6 + avg('MF', 'dri') * 0.4),
    };
  } else {
    const o = M.oppStr + (e.b ? 6 : -2);
    c0.AIST = { pac: o, sho: o, pas: o, dri: o };
    const gk = Math.round(avg('GK', 'ref') * 0.5 + avg('GK', 'pos') * 0.3 + avg('GK', 'han') * 0.2);
    MO.gkStr = gk + (e.b ? -8 : 2);
    MO.str = Math.round(avg('DF', 'def') * 0.7 + avg('MF', 'def') * 0.3) + (e.b ? -6 : 4);
  }
  c0.banner(T(ours ? 'chanceT' : 'oppChance'), T('mt_' + (ours ? type : otype)), 1.4);
  setHint(c0);
}

export function aiMe(p, dt, own, loose, mch, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  if (own === p) {
    aiWithBall(p, dt, c0);
    return;
  }
  if (b.land && !own && !b.shot) {
    const lv = landView(b);
    moveTo(p, lv.x, lv.y, meSpd(c0) * 1.1, dt);
    return;
  }
  if (p.run && MO.t < p.run.t) {
    moveTo(p, p.run.x, p.run.y, meSpd(c0), dt);
    return;
  }
  if (b.intended === p && !own) {
    const far = hyp(b.tx - p.x, b.ty - p.y) > 3;
    moveTo(p, far ? b.tx : b.x + b.vx * 0.3, far ? b.ty : b.y + b.vy * 0.3, meSpd(c0), dt);
    return;
  }
  if (loose && !b.shot && (mch === p || pathNear(p, b))) {
    moveTo(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, meSpd(c0), dt);
    return;
  }
  if (own && own.team === 0) {
    const o = supportSpot(p, own, c0);
    moveTo(p, o.x, o.y, meSpd(c0) * 0.9, dt);
    return;
  }
  moveTo(p, p.x, p.y, 0, dt);
}

export function aiGkTap(ctx) {
  const c0 = getCtx(ctx);
  const { MO, AIST } = c0;
  const Z = MO.gkZ;
  const me = MO.me;
  const gk = AIST ? AIST.dri : 60;
  let zone = Z.on ? Z.zone : Z.py < 34 ? 0 : 2;
  const dy = Math.abs(Z.py - me.y);
  const hard = dy * 0.11 + (Z.pz > 1.6 ? 0.12 : 0) + Math.max(0, 0.9 - Z.T) * 0.35 + (MO.big ? 0.12 : 0) - (gk - 60) / 110;
  const ok = Z.on && rand() < clamp(0.92 - hard, 0.08, 0.95);
  if (Z.on && !ok) {
    const c = zone % 3;
    const r = Math.floor(zone / 3);
    zone = (c === 1 ? (Z.py < 34 ? 0 : 2) : 1) + 3 * r;
  }
  Z.tapped = zone;
  MO.saveOk = ok;
  const ty = [31.5, 34, 36.5][zone % 3];
  const tz = zone >= 3 ? 1.7 : 0.6;
  me.dv = { t0: MO.t, sy: me.y, sx: me.x, ty, tz, dir: Math.sign(ty - me.y) || (zone % 3 === 1 ? 0 : 1) };
  MO.contact = null;
  c0.sfx('whoosh');
}

export function oppAtk(p, dt, own, loose, dch, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  if (own === p) {
    p.hold += dt;
    const dg = hyp(105 - p.x, 34 - p.y) || 1;
    let dx = (105 - p.x) / dg;
    let dy = (34 - p.y) / dg;
    let nd = null;
    let ndd = 99;
    for (const q of MO.pl) {
      if (q.team === 0 && q.role !== 'gk' && q.stun <= 0 && !q.slide) {
        const e = hyp(q.x - p.x, q.y - p.y);
        if (e < ndd) {
          ndd = e;
          nd = q;
        }
      }
    }
    if (nd && ndd < 4.5) {
      const ax = p.x - nd.x;
      const ay = p.y - nd.y;
      const al = hyp(ax, ay) || 1;
      dx += (ax / al) * 0.85;
      dy += (ay / al) * 0.85;
      const l = hyp(dx, dy) || 1;
      dx /= l;
      dy /= l;
    }
    moveTo(p, p.x + dx * 3, cy(p.y + dy * 3), defSpd(c0) * (ndd > 3 ? 0.88 : 0.7), dt);
    const canShoot = (dg < 14 && Math.abs(p.y - 34) < 11) || (ndd < 1.6 && dg < 20 && Math.abs(p.y - 34) < 13);
    if (canShoot && p.hold > 0.3) {
      if (ndd < 2.2) kickShot(p, rr(29.8, 38.2), rr(0.2, 2.2), 0.8, 0, c0);
      else kickShot(p, rand() < 0.5 ? rr(30.8, 32.2) : rr(35.8, 37.2), rand() < 0.7 ? rr(0.2, 0.7) : rr(1.4, 2.1), 0.9, 0, c0);
      return;
    }
    if (ndd < 2.2 && p.hold > 0.3) {
      let best = null;
      let bs = 0.5;
      for (const q of MO.pl) {
        if (q.team !== 1 || q === p || q.role === 'gk') continue;
        const D = hyp(q.x - p.x, q.y - p.y);
        if (D < 3 || D > 30) continue;
        let lane = 9;
        for (const r of MO.pl) {
          if (r.team !== 0 || r.role === 'gk') continue;
          const rx = r.x - p.x;
          const ry = r.y - p.y;
          const ux = (q.x - p.x) / D;
          const uy = (q.y - p.y) / D;
          const pp = rx * ux + ry * uy;
          if (pp > 0.5 && pp < D - 0.5) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
        }
        const sc = (q.x - p.x) * 0.1 + Math.min(lane, 3) * 1.5 - D * 0.03;
        if (sc > bs) {
          bs = sc;
          best = q;
        }
      }
      if (best) {
        kickPass(p, best.x + best.vx * 0.4, best.y + best.vy * 0.4, best, c0);
        p.hold = 0;
      }
    }
    return;
  }
  if (b.intended === p && !own) {
    moveTo(p, b.tx, b.ty, defSpd(c0), dt);
    return;
  }
  if (loose && dch === p && !b.shot) {
    moveTo(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, defSpd(c0), dt);
    return;
  }
  if (own && own.team === 1) {
    const side = p.y < own.y ? -1 : 1;
    moveTo(p, clamp(Math.max(p.x, own.x + 6), 60, 99), cy(clamp(own.y + side * 9, 8, 60)), defSpd(c0) * 0.85, dt);
    return;
  }
  moveTo(p, p.x, p.y, 0, dt);
}

export function pathNear(p, b) {
  if (hyp(b.vx, b.vy) < 2) return false;
  for (let t = 0; t < 1; t += 0.1) {
    const x = b.x + b.vx * t;
    const y = b.y + b.vy * t;
    if (hyp(x - p.x, y - p.y) < 3.5) return true;
  }
  return false;
}

export function nearDef(x, y, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  let d = 99;
  for (const q of MO.pl) if (q.team === 1 && q.role !== 'gk' && q.stun <= 0) d = Math.min(d, hyp(q.x - x, q.y - y));
  return d;
}

export function supportSpot(p, me, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const k = p.mrole || 0;
  const b = MO.ball;
  const wide = Math.abs(me.y - 34) > 14;
  const ofs = Math.max(onsideX(c0), b.x);
  const fast = MO.type === 'break' || MO.type === 'onev' || (MO.type !== 'build' && me.x < 64);
  if (wide && me.x > 84) {
    return k === 0
      ? { x: Math.min(98.5, ofs + 0.3), y: me.y < 34 ? 31.6 : 36.4, sp: 1.05 }
      : { x: Math.min(93.5, ofs + 0.3), y: 34 + (me.y < 34 ? 2 : -2), sp: 1 };
  }
  if (fast) {
    if (k === 0) return { x: Math.min(me.x + 15, 99, ofs + 0.5), y: cy(34 + (me.y < 34 ? 4 : -4)), sp: 1.0 };
    return { x: clamp(me.x + 4, 40, 96), y: cy(me.y + (me.y < 34 ? 14 : -14)), sp: 1 };
  }
  if (wide && k === 1) {
    const out = me.y < 34 ? -1 : 1;
    return { x: clamp(me.x + 7, 40, 97), y: cy(me.y + out * 4), sp: 1.05 };
  }
  if (k === 0) {
    const side = me.y < 34 ? 1 : -1;
    const x = Math.min(me.x + 11, 99, ofs);
    let dyb = p.spDy;
    if (!(p.spT > MO.t && p.spT - MO.t <= 0.6 && dyb !== undefined)) {
      let bs = -1e9;
      for (const dy of [-9, -4, 0, 4, 9]) {
        const y = cy(me.y + dy * side + side * 3);
        const sc = nearDef(x, y, c0) * 1.2 + Math.min(laneTo(me, x, y, c0), 4) * 0.9 - Math.abs(y - 34) * 0.08 + rand() * 0.3;
        if (sc > bs) {
          bs = sc;
          dyb = dy;
        }
      }
      p.spDy = dyb;
      p.spT = MO.t + 0.6;
    }
    return { x, y: cy(me.y + dyb * side + side * 3), sp: 0.92 };
  }
  const sd = me.y < 34 ? -1 : 1;
  return { x: clamp(me.x - 3, 40, 98), y: cy(me.y + sd * 9), sp: 0.9 };
}

export function mateWithBall(p, dt, me, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  p.hold += dt;
  if (!p.thrGo && !(MO.static && !MO.kicked) && !(p.call && MO.t >= p.call) && aiBreak(p, dt, mateSpd(c0), c0)) return;
  const dg = hyp(105 - p.x, 34 - p.y);
  const near = nearDef(p.x, p.y, c0);
  const gx = 105 - p.x;
  const gy = 34 - p.y;
  const gl = hyp(gx, gy) || 1;
  if (p.thrGo) {
    if (dg < 16 || (near < 1.3 && dg < 24) || MO.t > p.thrGo) {
      p.thrGo = 0;
      kickShot(p, rand() < 0.5 ? rr(30.9, 32.3) : rr(35.7, 37.1), rr(0.3, 1.9), 0.9, rr(-0.3, 0.3), c0);
      return;
    }
    moveTo(p, 104, 34 + (p.y - 34) * 0.5, mateSpd(c0), dt);
    return;
  }
  if (MO.static && !MO.kicked) {
    moveTo(p, p.x, p.y, 0, dt);
    if (p.hold > 0.9) {
      if (MO.type === 'pen' || MO.type === 'fk') {
        kickShot(p, rr(31, 37), rr(0.3, 2), 0.92, rr(-0.3, 0.3), c0);
      } else {
        const best = bestPass(p, c0);
        if (best) kickPass(p, best.lx, best.ly, best.q, c0);
        else kickShot(p, 34, 1, 0.9, 0, c0);
      }
      MO.kicked = true;
    }
    return;
  }
  const ahead = nearDef(p.x + (gx / gl) * 3, p.y + (gy / gl) * 3, c0);
  moveTo(p, Math.min(p.x + 3, 100), p.y + (34 - p.y) * 0.12, mateSpd(c0) * (ahead > 3 ? 0.85 : 0.55), dt);
  if (p.call && MO.t >= p.call) {
    if (!isOffside(me, b, c0)) {
      mateToMe(p, 0.8, false, c0);
      return;
    }
    p.call = 0;
  }
  if (p.o2) {
    const sp = hyp(me.vx, me.vy);
    if (MO.t - p.o2 < 1.2) {
      if (sp > 2.5 && me.vx > 0.6 && !isOffside(me, b, c0) && laneTo(p, me.x + me.vx * 0.9, me.y + me.vy * 0.9, c0) > 0.9 && p.hold > 0.12) {
        mateToMe(p, 0.95, true, c0);
        return;
      }
    } else p.o2 = 0;
  }
  if (MO.type === 'build' && Math.abs(p.y - 34) > 12 && p.x < 86 && near > 2.2 && p.hold < 3.5) {
    moveTo(p, p.x + 4, cy(p.y + (p.y < 34 ? -0.4 : 0.4)), mateSpd(c0) * 0.9, dt);
    return;
  }
  if (MO.type === 'build' && Math.abs(p.y - 34) > 12 && p.x >= 85 && p.hold > 0.2) {
    const inBox = me.x > 90 && Math.abs(me.y - 34) < 11;
    const tg = inBox
      ? { x: clamp(me.x + rr(0.5, 2.5), 92, 101), y: clamp(me.y + rr(-1.5, 1.5), 27, 41) }
      : { x: rr(95, 100), y: 34 + (p.y < 34 ? 1 : -1) * rr(1, 5) };
    kickCross(p, tg.x, tg.y, undefined, c0);
    p.run = null;
    return;
  }
  if (MO.type === 'rebound' && p.hold > 0.1 && !MO.rbDone) {
    MO.rbDone = 1;
    kickShot(p, rr(32, 36), rr(0.4, 1.4), 0.85, 0, c0);
    MO.forceReb = true;
    MO.gk.plan.save = true;
    MO.gk.plan.dy = MO.gk.plan.y - MO.gk.y;
    return;
  }
  const canShoot = (dg < 15 && Math.abs(p.y - 34) < 13) || (dg < 23 && Math.abs(p.y - 34) < 11 && near > 2);
  if (canShoot && p.hold > 0.15 && !MO.ai) {
    const dm = hyp(105 - me.x, 34 - me.y);
    if (dm < dg - 3 && nearDef(me.x, me.y, c0) > 2 && !isOffside(me, b, c0) && laneTo(p, me.x, me.y, c0) > 1.1 && me.stun <= 0) {
      mateToMe(p, 0.6, false, c0);
      return;
    }
  }
  if (canShoot && p.hold > 0.15) {
    const ang = p.fromMe && rand() < 0.45;
    kickShot(
      p,
      ang ? (rand() < 0.5 ? rr(31.2, 32.6) : rr(35.4, 36.8)) : rr(30.9, 37.1),
      rr(0.3, 1.9),
      0.9,
      rr(-0.3, 0.3),
      c0
    );
    return;
  }
  const best = bestPass(p, c0);
  const bs = best ? best.sc : -1e9;
  const mine = (105 - dg) * 0.12 + Math.min(near, 6) * 1.1;
  if (best && (p.hold > 1.1 || (near < 1.3 && p.hold > 0.15) || (bs > mine + 2.2 && p.hold > 0.35))) {
    kickPass(p, Math.min(best.lx, 101), cy(best.ly), best.q, c0);
    p.run = { x: Math.min(p.x + 12, 99, onsideX(c0)), y: cy(p.y + (34 - p.y) * 0.3), t: MO.t + 1.6 };
  }
}

export function mateHas(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return !!(MO && !MO.ai && !MO.gkMode && !MO.res && !MO.pso && MO.ball.owner && MO.ball.owner.team === 0 && !MO.ball.owner.me && MO.ball.owner.role === 'mate');
}

export function callBall(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (!mateHas(c0) || (MO.static && !MO.kicked) || MO.auto) return false;
  if (MO.callCd && MO.t < MO.callCd) return false;
  const p = MO.ball.owner;
  p.call = MO.t + 0.45;
  MO.callCd = MO.t + 2;
  MO.callT = MO.t;
  c0.sfx('tick');
  c0.fa('call_ball', {});
  return true;
}

export function laneTo(p, lx, ly, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const D = hyp(lx - p.x, ly - p.y) || 1;
  const ux = (lx - p.x) / D;
  const uy = (ly - p.y) / D;
  let lane = 9;
  for (const r of MO.pl) {
    if (r.team !== 1 || r.role === 'gk') continue;
    const rx = r.x - p.x;
    const ry = r.y - p.y;
    const pp = rx * ux + ry * uy;
    if (pp > 0.5 && pp < D - 0.5) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
  }
  return lane;
}

export function mateToMe(p, lead, lab, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const me = MO.me;
  const sp = hyp(me.vx, me.vy);
  const k = sp > 1.5 ? lead : 0.15;
  const lx = clamp(me.x + me.vx * k, 1, 101);
  const ly = cy(me.y + me.vy * k);
  kickPass(p, lx, ly, me, c0);
  MO.ball.thrP = sp > 1.5 ? me : null;
  if (lab) MO.o2ret = 1;
  p.call = 0;
  p.o2 = 0;
  p.run = { x: Math.min(p.x + 10, 99, onsideX(c0)), y: cy(p.y + (34 - p.y) * 0.3), t: MO.t + 1.6 };
}

export function drawCall(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, P3, T } = c0;
  if (!MO || MO.callT == null || MO.t - MO.callT > 1.1) return;
  const me = MO.me;
  const q = P3(me.x, me.y, 0);
  const y = q.y - q.s * 2.4 - 16 - Math.sin((MO.t - MO.callT) * 9) * 2;
  g.save();
  g.font = 'bold ' + Math.round(Math.max(13, q.s * 0.9)) + 'px "Bebas Neue",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const t = T('callB');
  const w = g.measureText(t).width + 14;
  g.fillStyle = '#ffffff';
  g.fillRect(q.x - w / 2, y - 10, w, 20);
  g.beginPath();
  g.moveTo(q.x - 4, y + 10);
  g.lineTo(q.x + 4, y + 10);
  g.lineTo(q.x, y + 16);
  g.fill();
  g.strokeStyle = '#15171c';
  g.lineWidth = 2;
  g.strokeRect(q.x - w / 2, y - 10, w, 20);
  g.fillStyle = '#15171c';
  g.fillText(t, q.x, y + 1);
  g.restore();
}

export function bestPass(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const opts = MO.pl.filter((q) => q.team === 0 && q !== p && q.role !== 'gk');
  let best = null;
  let bs = -1e9;
  for (const q of opts) {
    const run = q.me && MO.meT && !MO.ai;
    const tr = !q.me && thrOn(q, c0);
    const L = tr ? thrLead(q, MO.ball, c0) : null;
    const lx = tr ? L.x : run ? q.x + (MO.meT.x - q.x) * 0.6 : q.x + q.vx * 0.5;
    const ly = tr ? L.y : run ? q.y + (MO.meT.y - q.y) * 0.6 : q.y + q.vy * 0.5;
    const D = hyp(lx - p.x, ly - p.y);
    if (D < 2 || D > 34) continue;
    if (isOffside(q, MO.ball, c0)) continue;
    let lane = 9;
    for (const r of MO.pl) {
      if (r.team !== 1 || r.role === 'gk') continue;
      const rx = r.x - p.x;
      const ry = r.y - p.y;
      const ux = (lx - p.x) / D;
      const uy = (ly - p.y) / D;
      const pp = rx * ux + ry * uy;
      if (pp > 0.5 && pp < D - 0.5) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
    }
    if (lane < 1.1) continue;
    if (MO.type === 'build' && !MO.ai && nearDef(lx, ly, c0) < 1.6) continue;
    const sc =
      (105 - hyp(105 - lx, 34 - ly)) * 0.12 +
      Math.min(nearDef(lx, ly, c0), 6) * 1.1 +
      Math.min(lane, 3) * 1.4 +
      (q.me && !MO.ai ? (run ? 2.6 : 1.5) : 0) +
      (tr ? 2 : 0) -
      D * 0.04;
    if (sc > bs) {
      bs = sc;
      best = { q, lx, ly, sc, thr: tr, T: tr ? L.T : 0 };
    }
  }
  return best;
}

export function aiBreak(p, dt, spd, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (MO.static || p.x < 45) return false;
  const dg = hyp(105 - p.x, 34 - p.y);
  if (dg > 62) {
    p.brk = null;
    return false;
  }
  const gx = 105 - p.x;
  const gy = 34 - p.y;
  const gl = gx * gx + gy * gy;
  for (const q of MO.pl) {
    if (q.team !== 1 || q.role === 'gk' || q.stun > 0) continue;
    const dd = hyp(q.x - p.x, q.y - p.y);
    const u = ((q.x - p.x) * gx + (q.y - p.y) * gy) / gl;
    if (dd < 1.4 && u > -0.01) {
      p.brk = null;
      return false;
    }
    if (u > 0 && u < 1.05 && hyp(p.x + gx * u - q.x, p.y + gy * u - q.y) < 3.2) {
      p.brk = null;
      return false;
    }
  }
  if (!p.brk) p.brk = { sd: rr(10.5, 12.5), pd: 0 };
  const B = p.brk;
  if (p.hold < 0.15) {
    moveTo(p, p.x + (gx / Math.sqrt(gl)) * 3, p.y + (gy / Math.sqrt(gl)) * 3, spd, dt);
    return true;
  }
  const k = MO.gk;
  const kd = k ? hyp(k.x - p.x, k.y - p.y) : 99;
  if (dg <= B.sd || kd < 3.4 || p.x > 101) {
    const ks = k ? k.y : 34;
    const far = Math.abs(ks - 34) < 0.4 ? (rand() < 0.5 ? -1 : 1) : ks < 34 ? 1 : -1;
    const Y = far > 0 ? rr(35.4, 37.0) : rr(31.0, 32.6);
    const Z = rand() < 0.7 ? rr(0.15, 0.8) : rr(1.2, 2.0);
    p.brk = null;
    kickShot(p, Y, Z, 0.95, rr(-0.2, 0.2), c0);
    return true;
  }
  const ty = 34 + (p.y - 34) * 0.45;
  moveTo(p, Math.min(p.x + 3, 100), p.y + (ty - p.y) * 0.35, spd, dt);
  return true;
}

export function aiWithBall(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  p.hold += dt;
  if (aiBreak(p, dt, meSpd(c0) * 1.1 * dribF(c0), c0)) return;
  const dg = hyp(105 - p.x, 34 - p.y);
  const near = nearDef(p.x, p.y, c0);
  const gx = 105 - p.x;
  const gy = 34 - p.y;
  const gl = hyp(gx, gy) || 1;
  let dx = gx / gl;
  let dy = gy / gl;
  let nd = null;
  let ndd = 99;
  for (const q of MO.pl) {
    if (q.team === 1 && q.role !== 'gk' && q.stun <= 0) {
      const e = hyp(q.x - p.x, q.y - p.y);
      if (e < ndd) {
        ndd = e;
        nd = q;
      }
    }
  }
  if (nd && ndd < 4.5) {
    const ax = p.x - nd.x;
    const ay = p.y - nd.y;
    const al = hyp(ax, ay) || 1;
    dx += (ax / al) * 0.9;
    dy += (ay / al) * 0.9;
    const l = hyp(dx, dy) || 1;
    dx /= l;
    dy /= l;
  }
  moveTo(p, p.x + dx * 3, cy(p.y + dy * 3), meSpd(c0) * (near > 3 ? 1.15 : 0.92) * dribF(c0), dt);
  if (nd && ndd < 2.1 && MO.fcd <= 0 && p.hold > 0.1 && rand() < dt * (2 + c0.stat('dri') / 40)) doFeint(undefined, c0);
  const canShoot =
    (dg < 17 && Math.abs(p.y - 34) < 12) ||
    (dg < 23 && Math.abs(p.y - 34) < 9 && near > 2.0) ||
    (near < 1.5 && dg < 25 && Math.abs(p.y - 34) < 13);
  if (canShoot && p.hold > 0.2) {
    const acc = c0.stat('sho');
    const Y = rand() < 0.5 ? rr(30.5 + (90 - acc) / 60, 31.4) : rr(36.6, 37.5 - (90 - acc) / 60);
    const Z = rand() < 0.6 ? rr(0.15, 0.5) : rr(1.7, 2.25);
    kickShot(p, Y, Z, 0.97, rr(-0.25, 0.25) * (p.y < 34 ? 1 : -1), c0);
    return;
  }
  const best = bestPass(p, c0);
  const mine = (105 - dg) * 0.12 + Math.min(near, 6) * 1.1;
  if (best && ((near < 2.0 && p.hold > 0.15) || (best.sc > mine + 2.5 && p.hold > 0.3) || p.hold > 2.4)) {
    kickPass(p, Math.min(best.lx, 101), cy(best.ly), best.q, c0);
    p.run = { x: Math.min(p.x + 12, 99), y: cy(p.y + (34 - p.y) * 0.3), t: MO.t + 1.6 };
  }
}

export const DMV = {
  step: { d: 0.85 },
  elastic: { d: 0.55 },
  roulette: { d: 0.85 },
  body: { d: 0.45 },
  nutmeg: { d: 0.55, thru: 1, z: 0 },
  sombrero: { d: 0.65, thru: 1, z: 2.3 },
  rainbow: { d: 0.7, thru: 1, z: 2.7 },
};

export function dmPick(d, me) {
  if (GWIN.DM_FORCE) return GWIN.DM_FORCE;
  const gx = 105 - me.x;
  const gy = 34 - me.y;
  const gl = hyp(gx, gy) || 1;
  if (d) {
    const rx = d.x - me.x;
    const ry = d.y - me.y;
    const ahead = (rx * gx + ry * gy) / gl;
    if (ahead > 0.4 && hyp(rx, ry) < 2.4 && rand() < 0.55) return pick(['nutmeg', 'nutmeg', 'sombrero', 'rainbow']);
  }
  return pick(['step', 'step', 'elastic', 'roulette', 'body']);
}

export function dmBeat(d, vk, side, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, S, KFH, KFB, DLB, cam, TT } = c0;
  const me = MO.me;
  const b = MO.ball;
  const V = DMV[vk];
  const gx = 105 - me.x;
  const gy = 34 - me.y;
  const gl = hyp(gx, gy) || 1;
  const px = -gy / gl;
  const py = gx / gl;
  const sg = (d.x - me.x) * px + (d.y - me.y) * py > 0 ? -1 : 1;
  if (!me.skill || me.skill.k !== vk) me.skill = { k: vk, t: 0, d: V.d };
  const pas = V.thru || vk === 'roulette';
  const cv = V.thru ? 1.3 : vk === 'roulette' ? 1.1 : 0.45;
  const hd = (KFH[vk] || 0) * V.d;
  me.tw = {
    x0: me.x,
    y0: me.y,
    t: 0,
    d: V.d,
    h: hd,
    cx: (pas ? px * sg : gx / gl) * cv * (hd && !pas ? 0.3 : 1),
    cy: (pas ? py * sg : gy / gl) * cv * (hd && !pas ? 0.3 : 1),
  };
  b.tw = {
    x0: hd ? me.x + (gx / gl) * (vk === 'elastic' ? 0.26 : 0.42) : b.x,
    y0: hd ? me.y + (gy / gl) * (vk === 'elastic' ? 0.26 : 0.42) : b.y,
    t: 0,
    d: V.d,
    h: hd,
    z: V.z || 0,
    k: vk,
    trl: [],
    ex: KFB[vk] ? { x: px * sg * Math.sign(side || 1), y: py * sg * Math.sign(side || 1) } : null,
    fw: KFB[vk] ? { x: gx / gl, y: gy / gl } : null,
  };
  if (vk === 'roulette') {
    b.tw.cx = me.tw.cx;
    b.tw.cy = me.tw.cy;
  }
  d.tw = {
    x0: d.x,
    y0: d.y,
    t: 0,
    d: V.d * 1.2,
    cx: pas ? (-gx / gl) * 0.7 : -px * sg * 0.9,
    cy: pas ? (-gy / gl) * 0.7 : -py * sg * 0.9,
  };
  if (pas) {
    const ah = V.thru ? 1.3 : 1.6;
    const sd2 = V.thru ? 0.35 : 0.7;
    me.x = clamp(d.x + (gx / gl) * ah + px * sg * sd2, 1, 104);
    me.y = clamp(d.y + (gy / gl) * ah + py * sg * sd2, 0.5, 67.5);
    if (V.thru) d.spin = 0.7;
  } else {
    me.x += px * sg * side + (gx / gl) * 0.3;
    me.y = clamp(me.y + py * sg * side + (gy / gl) * 0.3, 0.5, 67.5);
  }
  d.stun = Math.max(d.stun || 0, V.d + 0.5);
  const lv = c0.dLv();
  const sit = rand() < DLB.sit[lv];
  if (sit) {
    d.lying = 0.9;
    d.stun = Math.max(d.stun, 1.4);
  }
  MO.beat = (MO.beat || 0) + 1;
  if (!(MO.slow > 0)) MO.zS = cam.S;
  MO.slowK = DLB.sk[lv];
  MO.slow = V.d / MO.slowK + 0.2;
  c0.IMP = { x: me.x, y: me.y, z: 0.3, t: 0.25 };
  c0.EXC = Math.max(c0.EXC, 0.55 + lv * 0.1);
  c0.crowdRoar();
  if (lv >= 2) {
    const n = c0.smpAny('chant-', 2);
    if (n) c0.smp(n, 0.6);
  }
  c0.setDrl(sit ? 'dm_ankle' : (V.thru || vk === 'body' ? 'dm_' : 'sk_') + vk, true);
  const drl = c0.DRL;
  if (drl) {
    drl.t = TT + MO.slow + 0.4;
    if (lv >= 3 && S.name) drl.txt = S.name.upT() + '! ' + drl.txt;
    if (MO.beat >= 2) drl.txt = 'x' + MO.beat + '  ' + drl.txt;
  }
  if (M.comp !== 'demo') c0.SHK = Math.max(c0.SHK, Math.min(0.35, 0.05 + 0.1 * MO.beat));
  if (!MO.ai && !M.trial && M.comp !== 'train' && M.comp !== 'demo') {
    const n = Math.round(Math.max(3, c0.fbase() * 0.0004) * DLB.fan[lv]);
    S.fans += n;
    c0.toast('👥 +' + n);
  }
}

export function doFeint(sk, ctx) {
  const c0 = getCtx(ctx);
  const { MO, DLB } = c0;
  if (!MO || MO.res || MO.ball.owner !== MO.me || MO.fcd > 0 || MO.me.stun > 0) return;
  const me = MO.me;
  MO.fcd = sk ? 1.2 : 1.5;
  let d = null;
  let dd = 2.8;
  for (const q of MO.pl) {
    if (q.role === 'def' && q.stun <= 0 && !q.slide) {
      const e = hyp(q.x - me.x, q.y - me.y);
      if (e < dd) {
        dd = e;
        d = q;
      }
    }
  }
  const B = { swipe: [0.03, 1.3, 0.9], step: [0.03, 1.3, 1.0], elastic: [0.03, 1.3, 1.2], roulette: [0.03, 1.3, 1.3] }[sk] || [
    0.03,
    1.3,
    0.9,
  ];
  const vk = sk && sk !== 'swipe' ? sk : dmPick(d, me);
  const V = DMV[vk];
  me.kick = 0.18;
  me.skill = { k: vk, t: 0, d: V.d };
  c0.sfx('whoosh');
  if (!d) {
    c0.setDrl((DMV[vk].thru || vk === 'body' ? 'dm_' : 'sk_') + vk, true);
    return;
  }
  const ok = rand() < clamp(0.45 + B[0] + DLB.ok[c0.dLv()] + (c0.stat('dri') - MO.str) / 70, 0.18, 0.88);
  if (ok) {
    d.stun = 0.85 * B[1];
    d.vx *= 0.1;
    d.vy *= 0.1;
    d.tcd = 1;
    dmBeat(d, vk, B[2], c0);
    c0.sfx('tick');
  } else {
    me.stun = 0.3;
    d.tcd = 0;
    c0.setDrl('feintNo', false);
  }
}

export function tkFoul(p, o, sl, ok, ctx) {
  const c0 = getCtx(ctx);
  const { M, MO, S, T } = c0;
  if (!p.me || !o || MO.res || MO.ai || MO.mirror || M.trial || M.comp === 'train' || M.comp === 'demo' || S.pos === 'GK') {
    return false;
  }
  const behind = sl.vx * o.vx + sl.vy * o.vy > 0.5;
  if (rand() >= (ok ? 0.06 : 0.38) + (behind ? 0.15 : 0)) return false;
  endMo('foul', 1.7, c0);
  c0.sfx('whistle1');
  o.stun = 0.6;
  if (rand() < (behind ? 0.45 : 0.25) - (ok ? 0.1 : 0)) {
    M.st.yc = (M.st.yc || 0) + 1;
    if (M.st.yc >= 2) {
      M.st.rc = 1;
      M.redMe = 1;
      setTimeout(() => {
        c0.toast(T('tkRC'));
        c0.sfx('bad');
      }, 500);
    } else {
      setTimeout(() => c0.toast(T('tkYC')), 500);
    }
  }
  return true;
}

export function doSlide(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (!MO || MO.res || MO.me.slide || MO.me.stun > 0) return;
  const me = MO.me;
  const o = MO.ball.owner;
  if (!o || o.team !== 1 || o.role === 'gk') return;
  const d = hyp(o.x - me.x, o.y - me.y);
  if (d > 3.4) return;
  const b = MO.ball;
  const ta = clamp(hyp(b.x - me.x, b.y - me.y) / 9.8, 0.05, 0.3);
  const tx = b.x + o.vx * ta;
  const ty = b.y + o.vy * ta;
  const dx = tx - me.x;
  const dy = ty - me.y;
  const l = hyp(dx, dy) || 1;
  me.slide = { t: 0, vx: (dx / l) * 9.8, vy: (dy / l) * 9.8, hit: false };
  MO.meT = null;
  c0.sfx('whoosh');
}

export function updDive(k, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const pl = k.plan;
  if (!pl) {
    if (k.dive) {
      if (k.dive.oz > 0) k.dive.oz = Math.max(0, k.dive.oz - dt * 4);
      const b = MO.ball;
      if (b.owner === k && b.z > 0.3) b.z = Math.max(0.3, b.z - dt * 6);
    }
    return;
  }
  const el = MO.t - pl.t0;
  if (el < pl.react) {
    if (pl.down && k.dive) {
      k.dive.oz = Math.max(0, (k.dive.oz || 0) - dt * 4);
      k.dive.a *= Math.max(0, 1 - dt * 3);
    }
    moveTo(k, k.x, k.y, 0, dt);
    return;
  }
  if (pl.down && !pl.up) {
    pl.up = 1;
    k.dive = null;
  }
  const reach = pl.save ? Math.abs(pl.dy) : Math.min(Math.abs(pl.dy), pl.cover * 0.85);
  const dir = Math.sign(pl.dy) || 1;
  const u = clamp((el - pl.react) / Math.max(0.12, pl.t - pl.react), 0, 1);
  const lat = reach - 0.6 > 0 ? reach - 0.6 : 0;
  k.y = pl.sy + dir * lat * u;
  const big = Math.abs(pl.dy) > 0.55 || pl.z > 1.7;
  if (big) {
    k.dive =
      pl.z < 0.6
        ? { ox: 0, oz: 0.05, a: dir * Math.min(1.55, 1.55 * u) }
        : pl.z > 1.6
          ? { ox: 0, oz: Math.min(pl.z, 2.1) * u * 0.75, a: dir * Math.min(1, 1 * u) }
          : { ox: 0, oz: Math.min(pl.z, 1.6) * u * 0.6, a: dir * Math.min(1.35, 1.35 * u) };
    if (el > pl.t) k.dive.oz *= 1 - clamp((el - pl.t) / 0.35, 0, 1);
  }
  if (el > pl.t + 1.6 && !MO.res) {
    k.plan = null;
    k.dive = null;
  }
}

export function stepBall(dt, ctx) {
  const c0 = getCtx(ctx);
  const { M, MO, T } = c0;
  const G = c0.G || 9.8;
  const b = MO.ball;
  const n = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / n;
  for (let s = 0; s < n; s++) {
    if (b.owner) {
      b.x = b.owner.x;
      b.y = b.owner.y;
      return;
    }
    stepPhys(b, h, c0);
    b.kt += h;
    b.rot += hyp(b.vx, b.vy) * h * 2;
    if (b.land && b.z <= 0.001 && b.vz <= 0 && b.kt > 0.3) b.land = null;
    if (b.inNet) {
      if (b.x > 106.75) {
        b.x = 106.75;
        b.vx = -Math.abs(b.vx) * 0.12;
        b.vy *= 0.5;
      }
      if (b.x < 105.1) {
        b.x = 105.1;
        b.vx = Math.abs(b.vx) * 0.2;
      }
      if (b.y < 30.6) {
        b.y = 30.6;
        b.vy = Math.abs(b.vy) * 0.25;
      }
      if (b.y > 37.4) {
        b.y = 37.4;
        b.vy = -Math.abs(b.vy) * 0.25;
      }
      if (b.z > 2.1) {
        b.z = 2.1;
        b.vz = -Math.abs(b.vz) * 0.3;
      }
    } else if (b.x > 110) {
      b.x = 110;
      b.vx = 0;
      b.vy *= 0.3;
      if (!MO.res) {
        endMo(MO.lastShooter && b.shot ? 'miss' : MO.pend || 'out', 0.9, c0);
        return;
      }
    }
    if (MO.gk2 && MO.gk2.fk && b.shot && !MO.res) {
      let hit = null;
      for (const q of MO.pl) {
        if (q.wall && !b.chk.has(q) && Math.abs(b.x - q.x) < 0.3 && Math.abs(b.y - q.y) < 0.32 && b.z < (q.jump > 0 ? 1.95 : 1.8)) {
          hit = q;
          break;
        }
      }
      if (hit) {
        b.chk.add(hit);
        b.vx = -Math.abs(b.vx) * 0.3 - 1;
        b.vy = rr(-6, 6);
        b.vz = rr(1, 3);
        b.shot = false;
        b.ca = 0;
        b.cax = 0;
        MO.contact = null;
        MO.gk2.done = 1;
        c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
        c0.banner(T('g2WallHit'), '', 1.3);
        c0.sfx('block');
        endMo('cleared', 1.3, c0);
        return;
      }
    }
    if (MO.gk2 && !MO.gk2.done && b.shot && !MO.res && MO.gk2.ar && !MO.gk2.body) {
      const K = gk2K(c0);
      const G2 = MO.gk2;
      if (b.x >= Math.min(K.x - 0.2, 104.0)) {
        G2.body = 1;
        const bg = G2.bigLock && !G2.slid;
        if (
          !K.dv &&
          !G2.slid &&
          Math.abs(b.y - K.y) < (bg ? (1.1 + 0.35 * G2.Lu) * gk2D(c0).rad : (0.75 + 0.25 * G2.Lp) * Math.min(1.2, gk2D(c0).rad)) &&
          b.z < (bg ? 2.05 : 1.9)
        ) {
          if (bg) {
            gkStat('g1w', c0);
            c0.banner('🧱 ' + T('g1Wall'), '', 1.5);
          }
          gk2Apply(
            b,
            gkLesOut(c0) ||
              (GWIN.GK_REBF && !gkRebNow(c0) && 'parry') ||
              (bg ? (rand() < 0.25 + 0.4 * G2.Lc ? 'catch' : 'parry') : rand() < 0.45 + 0.5 * G2.Lc ? 'catch' : 'parry'),
            Math.min(K.x - 0.35, 103.9),
            c0
          );
          return;
        }
      }
    }
    if (MO.gk2 && !MO.gk2.done && b.shot && !MO.res && b.x >= 104.0) {
      if (gk2Resolve(b, c0)) return;
    }
    if (MO.gkMode && MO.saveOk && b.shot && !MO.res && b.x >= 104.0) {
      b.x = 103.9;
      b.vx = -rr(5, 9);
      b.vy = rr(-5, 5);
      b.vz = rr(0.6, 2.2);
      b.ca = 0;
      b.cax = 0;
      b.shot = false;
      b.kicker = null;
      b.chk = new Set();
      c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
      if (!MO.ai && MO.type !== 'penk' && !MO.reb && rand() < 0.33) {
        MO.reb = 1;
        MO.saveOk = false;
        MO.gkZ = null;
        MO.rebT = MO.t + 0.2;
        MO.rebP = null;
        c0.sfx('save');
        c0.banner('🖐️ ' + T('gkReb'), '', 0.9);
        return;
      }
      endMo('gksave', 1.4, c0);
      return;
    }
    if (b.x >= 105 && !MO.res && !b.inNet && (b.px < 105 || (b.x < 107.5 && b.y > 30.45 && b.y < 37.55 && b.z < 2.33))) {
      if (b.y > 30.45 && b.y < 37.55 && b.z < 2.33) {
        goalScored(c0);
        return;
      }
      if ((Math.abs(b.y - 30.34) < 0.22 || Math.abs(b.y - 37.66) < 0.22) && b.z < 2.44) {
        b.x = 104.9;
        b.vx = -Math.abs(b.vx) * 0.55;
        b.vy += b.y < 34 ? -2 : 2;
        c0.sfx('post');
        b.shot = false;
        if (!MO.pend) {
          MO.pend = 'post';
          MO.pendT = MO.t;
        }
        continue;
      }
      if (b.y > 30.2 && b.y < 37.8 && Math.abs(b.z - 2.44) < 0.2) {
        b.x = 104.9;
        b.vx = -Math.abs(b.vx) * 0.5;
        b.vz = -Math.abs(b.vz) * 0.5;
        c0.sfx('post');
        b.shot = false;
        if (!MO.pend) {
          MO.pend = 'post';
          MO.pendT = MO.t;
        }
        continue;
      }
      const mine = MO.lastShooter && b.shot;
      if (MO.type === 'build' && !mine && (MO.pend === 'blocked' || MO.pend === 'saved' || (b.kicker && b.kicker.team === 1))) {
        MO.pend = null;
        endMo('corner', 1.1, c0);
        return;
      }
      endMo(mine ? 'miss' : MO.pend || 'out', 1.1, c0);
      return;
    }
    if (MO.res) continue;
    if (b.y < -0.4 || b.y > 68.4 || b.x < 30) {
      endMo(MO.pend || 'out', 0.9, c0);
      return;
    }
    const k = MO.gk;
    if (b.shot && k.plan && k.plan.save && b.x >= k.x - 0.25) {
      const pl = k.plan;
      if (MO.lastShooter && MO.lastShooter.me) MO.sot++;
      const spd = hyp(b.vx, b.vy);
      if (MO.forceReb) {
        MO.forceReb = false;
        const me2 = MO.me;
        const tp = { x: clamp(me2.x + rr(0.3, 0.9), 90, 101), y: clamp(me2.y + rr(-0.8, 0.8), 24, 44) };
        const T2 = rr(0.8, 1.0);
        const zt = rand() < 0.4 ? rr(1.5, 1.9) : rr(0.5, 1.0);
        b.vx = (tp.x - b.x) / T2;
        b.vy = (tp.y - b.y) / T2;
        b.vz = (zt - b.z + 0.5 * G * T2 * T2) / T2;
        b.ca = 0;
        b.cax = 0;
        b.shot = false;
        b.kicker = k;
        b.kt = 0;
        b.chk = new Set();
        b.land = { x: tp.x, y: tp.y };
        windAim(b, T2, c0);
        if (MO.type === 'rebound') for (const d of MO.pl) if (d.team === 1 && d.role === 'def') d.stun = Math.max(d.stun || 0, 0.8);
        if (!MO.pend) {
          MO.pend = 'saved';
          MO.pendT = MO.t;
        }
        c0.sfx('save');
        continue;
      }
      if ((spd < 19 && rand() < 0.55) || (Math.abs(pl.dy) < 0.7 && rand() < 0.7)) {
        b.owner = k;
        b.shot = false;
        c0.sfx('catch');
        endMo('saved', 1.2, c0);
        return;
      }
      deflect(b, 'saved', c0);
      c0.sfx('save');
      continue;
    }
    if (MO.dbl && b.kicker !== MO.me) MO.dbl = 0;
    for (const p of MO.pl) {
      if (p.stun > 0 && p.team === 1) continue;
      const d = hyp(p.x - b.x, p.y - b.y);
      if (b.shot) {
        const myW = p.wall && b.shooter && b.shooter.me;
        if (p.team === 1 && p.role === 'def' && p !== b.shooter && d < 0.5 && b.z < (p.jump > 0 ? (myW ? fkh('wz', c0) : 2.3) : 1.85) && !b.chk.has(p)) {
          b.chk.add(p);
          if (rand() < (myW ? fkh('wp', c0) : 0.72)) {
            deflect(b, 'blocked', c0);
            c0.sfx('block');
            break;
          }
        }
        continue;
      }
      if (p === b.kicker && (b.kt < 0.35 || (MO.dbl && p.me))) continue;
      if (MO.parT && MO.t - MO.parT < 0.4 && p === gk2K(c0)) continue;
      if (p.role === 'gk') {
        if (p.dv) continue;
        if (d < 1.15 && b.z < (b.x > 98.5 ? 2.9 : 2.3) && b.x > (SS(c0) ? 91 : 94) && !(b.lastPasser && b.lastPasser.team === (MO.type === 'defend' ? 0 : 1))) {
          b.owner = p;
          c0.sfx('catch');
          endMo(MO.pend || 'saved', 1, c0);
          return;
        }
        continue;
      }
      if (MO.won && !MO.gkMode && !gkClaimOn(c0) && p.team === 1 && p.role === 'def' && d < 0.95 && b.z >= 1.4 && b.z < 2.75 && !b.chk.has(p)) {
        b.chk.add(p);
        if (rand() < (MO.type === 'bike' ? 0.2 : 0.42)) {
          {
            const sp2 = hyp(b.vx, b.vy) || 1;
            p.x = b.x + (b.vx / sp2) * 0.12;
            p.y = b.y + (b.vy / sp2) * 0.12;
          }
          p.jump = 0.3;
          p.head = 1;
          c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
          c0.sfx('header');
          b.vx = -Math.abs(b.vx) * 0.3 - 5;
          b.vy = rr(-6, 6);
          b.vz = rr(3, 6);
          b.kicker = p;
          b.kt = 0;
          b.land = null;
          c0.sfx('block');
          MO.why = 'head';
          if (MO.pend) {
            endMo(MO.pend, 1, c0);
          } else {
            MO.lost++;
            endMo('cleared', 1.1, c0);
          }
          return;
        }
      }
      if (MO.type === 'build' && p === b.intended && p.team === 0 && d < 1.1 && b.z < 1.4) {
        b.owner = p;
        p.hold = 0;
        b.intended = null;
        if (MO.pend) MO.pend = null;
        p.fromMe = b.lastPasser === MO.me && p !== MO.me;
        if (p.fromMe) MO.passOk = true;
        if (p.fromMe && b.thrP === p) thrDone(p, c0);
        if (p.fromMe && MO.o2 && MO.o2.p === p && MO.t - MO.o2.t < 1.6) p.o2 = MO.t;
        if (p === MO.me && MO.o2ret) {
          MO.o2ret = 0;
          o2Done(c0);
        }
        b.thrP = null;
        c0.sfx('touch');
        if (p === MO.me) MO.meT = null;
        return;
      }
      if (d < (p.me ? (hyp(b.vx, b.vy) < 7 ? 1.5 : 1.0) : 0.8) && b.z < 1.4) {
        if (p.team === 1 && !MO.won && p.opp) {
          b.owner = p;
          p.hold = 0;
          p.holdT = rr(0.8, 1.6);
          b.intended = null;
          c0.sfx('touch');
          return;
        }
        if (p.team === 1 && (MO.gkMode || MO.type === 'defend') && b.shot) continue;
        if (p.team === 1 && b.kicker && b.kicker.team === 1 && !b.shot) {
          b.owner = p;
          p.hold = 0;
          b.intended = null;
          c0.sfx('touch');
          if (MO.won && !MO.gkMode) loseBall(undefined, c0);
          return;
        }
        if (p.team === 1) {
          if (b.chk.has(p) && !(hyp(b.vx, b.vy) < 4 && MO.t - (p.rcT || 0) > 0.45 && !M.trial)) continue;
          if (b.thrP && b.kt < 0.25) continue;
          if (b.intended && hyp(b.intended.x - b.x, b.intended.y - b.y) < d + (MO.type === 'build' ? 0.5 : 0.2)) continue;
          b.chk.add(p);
          p.rcT = MO.t;
          const sp = hyp(b.vx, b.vy);
          if (
            rand() <
            (sp > 14 ? 0.3 : sp > 8 ? 0.45 : sp > 4 ? 0.6 : 0.85) *
              (MO.ai ? 0.35 : 1) *
              (b.thrP && sp > 4 ? 0.55 : 1) *
              (M.trial ? 0.15 : 1) *
              (MO.type === 'build' ? (b.lastPasser && b.lastPasser.me ? 0.4 : 0.22) : 1)
          ) {
            b.owner = p;
            c0.sfx('tackle');
            if (MO.gk2 && MO.rebT && p.team === 1) {
              p.hold = 0;
              return;
            }
            MO.why = 'int' + (b.lastPasser && b.lastPasser.me ? 'me' : 'mate') + (sp < 5 ? 'slow' : '');
            loseBall(undefined, c0);
            return;
          }
        } else {
          if (b.intended && b.intended !== p && b.kt < 0.5 && d > 0.5) continue;
          if (!MO.won && hyp(b.vx, b.vy) > 4) {
            if (b.chk.has(p)) continue;
            b.chk.add(p);
            if (rand() > (p.me ? (b.intended === p && b.lastPasser && b.lastPasser.team === 0 ? 1 : 0.55) : p === b.thrP ? 0.8 : 0.22)) {
              continue;
            }
          }
          b.owner = p;
          p.hold = 0;
          b.intended = null;
          if (MO.pend && p.team === 0) MO.pend = null;
          p.fromMe = b.lastPasser === MO.me && p !== MO.me;
          if (p.fromMe) MO.passOk = true;
          if (p.fromMe && b.thrP === p) thrDone(p, c0);
          if (p.fromMe && MO.o2 && MO.o2.p === p && MO.t - MO.o2.t < 1.6) p.o2 = MO.t;
          if (p === MO.me && MO.o2ret) {
            MO.o2ret = 0;
            o2Done(c0);
          }
          b.thrP = null;
          c0.sfx('touch');
          if (p === MO.me) MO.meT = null;
          return;
        }
      }
    }
  }
}

export function toPenalty(ctx) {
  const c0 = getCtx(ctx);
  const { S, T } = c0;
  if (S && S.pos === 'GK' && !c0.isMgr()) return;
  c0.banner(T('penWon'), T('mt_pen'), 1.6);
  c0.sfx('whistle1');
  const old = c0.MO;
  setTimeout(() => {
    if (c0.MO !== old) return;
    const nextMo = setupMoment('pen', old.ctx, c0);
    c0.MO = nextMo;
    nextMo.ctx = old.ctx;
    nextMo.shots = old.shots;
    nextMo.sot = old.sot;
    nextMo.lost = old.lost;
    nextMo.beat = old.beat;
    nextMo.frozen = 0.4;
    setHint(c0);
  }, 900);
  old.frozen = 99;
}

export function startMoment(type, mirror, ctx) {
  const c0 = getCtx(ctx);
  const { M, S, CTRL, BTNM, SLM, cam, T } = c0;
  if (!mirror && type === 'onev' && S && S.pos === 'GK' && c0.playsMoments() && gk2On(c0) && M && !M.gkTr && M.comp !== 'train') {
    gkLiveStart(pick(['break', 'break2']), c0);
    return;
  }
  if (!mirror && type === 'gkcross' && S && S.pos === 'GK' && c0.playsMoments() && gk2On(c0) && M && !M.gkTr && M.comp !== 'train' && !(M.pso && M.pso.live)) {
    gkLiveStart('cross', c0);
    return;
  }
  if (!mirror && type === 'save' && S && S.pos === 'GK' && c0.playsMoments() && gk2On(c0) && !GWIN.MO_GKVAR && M && !M.gkTr && M.comp !== 'train' && !(M.pso && M.pso.live)) {
    const r0 = rand();
    if (r0 < 0.45) {
      gkLiveStart('build', c0);
      return;
    }
    if (r0 < 0.7) {
      gkLiveStart('cross', c0);
      return;
    }
    if (r0 < 0.85) {
      gkLiveStart(pick(['break', 'break2']), c0);
      return;
    }
    GWIN.MO_GKVAR = 'fk';
    try {
      startMoment(type, mirror, c0);
    } finally {
      delete GWIN.MO_GKVAR;
    }
    return;
  }
  let gx0 = false;
  let rv0 = false;
  if (type === 'gkcross') {
    GWIN.MO_GKVAR = 'header';
    gx0 = true;
    type = 'save';
  }
  if (type === 'gkrv') {
    GWIN.MO_GKVAR = 'far';
    gx0 = true;
    type = 'save';
    rv0 = true;
  }
  const c = {
    k0: mirror ? M.k1 : M.k0,
    k1: mirror ? M.k0 : M.k1,
    mirror: !!mirror,
    kg: M.comp === 'intl' ? { sh: '#ff5ab4', sc: '#15171c', so: '#ff5ab4' } : { sh: '#b6f03a', sc: '#15171c', so: '#b6f03a' },
    str: M.oppStr + (M.comp === 'train' ? 0 : 6) + (M.fired ? 6 : 0),
  };
  const mo = setupMoment(type, c, c0);
  c0.MO = mo;
  if (gx0) delete GWIN.MO_GKVAR;
  if (type === 'penk') {
    mo.pl = mo.pl.filter((p) => p.me || p.shooter || p.role === 'gk');
    if (gk2On(c0)) gk2Init(c0);
  } else if (type === 'save' && gk2On(c0) && (mo.gkVar === 'far' || mo.gkVar === 'angle' || mo.gkVar === 'fk' || mo.gkVar === 'header')) {
    gk2Init(c0);
  } else if (type === 'onev' && gk2On(c0)) {
    gk2Init(c0);
  }
  mo.ctx = c;
  if (rv0 && mo.gk2) {
    gkHold(mo.ball, mo.me, c0);
    gk2RvStart(c0);
  }
  mo.mirror = !!mirror;
  mo.frozen = 1.5;
  if (!mo.static && !mirror && !M.trial && M.comp !== 'train' && c0.playsMoments()) {
    mo.frozen = 3;
    mo.cd = 1;
  }
  if (CTRL === 'joy' && !mirror && !mo.ai && !mo.gkMode && !c0.joySeen()) {
    setTimeout(() => {
      if (c0.MO && !c0.DECK && !(c0.M && (c0.M.ctry || c0.M.les))) {
        c0.openDeck(BTNM ? c0.btnHelpDeck() : SLM ? slideHelpDeck(undefined, c0) : c0.joyHelpDeck());
      }
    }, 50);
  }
  if (type === 'defend') mo.gkStr = Math.round((M.us || 60) + 9);
  {
    const dv = S.diff == null ? 1 : S.diff;
    if (dv !== 1 && !mirror && !M.trial) {
      const e = dv === 0;
      const x = dv === 3;
      mo.str0 = mo.str;
      mo.str += e ? -6 : x ? 10 : 8;
      mo.gkStr += (type === 'defend' ? -1 : 1) * (e ? -10 : type !== 'defend' ? (x ? 14 : 11) : 8);
      mo.gkMul = type === 'defend' ? (e ? 1.08 : 0.94) : e ? 0.9 : x ? 1.12 : 1.09;
      mo.dsp = e ? 0.94 : x ? 1.1 : 1.07;
    }
  }
  M.ph = 'mo';
  M.st.mo++;
  const b = mo.ball;
  if (mo.static) {
    const sc = c0.setPieceCam(b);
    cam.x = sc.x;
    cam.y = sc.y;
    cam.S = sc.S;
  } else {
    cam.x = clamp(b.x + 8, 30, 97);
    cam.y = b.y * 0.75 + 34 * 0.25;
    cam.S = (type === 'build' ? 14 : 17) * c0.camZ();
  }
  if (M.sta === undefined) M.sta = 1;
  mo.clutch = M.comp !== 'train' && M.min >= 78 && (!M.et || M.min >= 112) && Math.abs(M.sc[0] - M.sc[1]) <= 1;
  c0.banner(M.comp === 'train' ? T('attempt', { n: M.att + 1 }) : mo.clutch ? T('clutch') : T('yourMo'), T('mt_' + type), 1.4);
  c0.sfx('whistle1');
  c0.crowdTo(mo.clutch ? 0.34 : 0.2);
  c0.EXC = mo.clutch ? 0.7 : 0.3;
  if (mo.clutch) c0.vib([30, 40, 30]);
  setHint(c0);
}

export function TJ(k, ctx) {
  const c0 = getCtx(ctx);
  const { BTNM, CTRL, TX, T } = c0;
  return BTNM && TX[k + 'B'] ? T(k + 'B') : CTRL === 'joy' && TX[k + 'J'] ? T(k + 'J') : T(k);
}

export function setHint(ctx) {
  const c0 = getCtx(ctx);
  const { $, M, MO, BTNM, CTRL, SLM, TX, T } = c0;
  if (!MO || (M && M.comp === 'demo')) {
    $('hint').classList.add('hidden');
    return;
  }
  if (MO.gk2 && MO.gk2.fk && MO.gk2.ph === 'wall' && !MO.res) {
    $('hint').textContent = T('g2Wall');
    $('hint').classList.remove('hidden');
    return;
  }
  if (MO.gk2 && MO.gk2.rv) {
    if (MO.gk2.rv.ph === 'pick') {
      $('hint').textContent = T('g3Hint');
      $('hint').classList.remove('hidden');
    }
    return;
  }
  if (MO.gkLive) {
    $('hint').textContent = T(
      MO.gk2 && MO.gk2.ar
        ? 'g2HintL'
        : MO.gk2 && MO.gk2.duel
          ? 'g1Hint'
          : MO.gk2 && MO.gk2.cr && MO.ball.cross
            ? 'g2CrHint'
            : 'g2Pos'
    );
    $('hint').classList.remove('hidden');
    return;
  }
  if (MO.gk2 && MO.gk2.duel && !MO.gk2.ar) {
    $('hint').textContent = T('g1Hint');
    $('hint').classList.remove('hidden');
    return;
  }
  if (MO.gk2 && !MO.gk2.ar && !MO.res) {
    $('hint').textContent = T(MO.gk2.cr ? 'g2CrHint' : MO.gk2.pen ? 'g2Hint' : 'g2Pos');
    $('hint').classList.remove('hidden');
    return;
  }
  $('hint').classList.toggle('big', !!(MO.ctry || MO.les));
  if (MO.les) {
    $('hint').textContent = c0.lesHint();
    $('hint').classList.remove('hidden');
    return;
  }
  if (MO.ctry) {
    $('hint').textContent = T(MO.ctry.ph === 'demo' ? 'ctyWatch' : MO.ctry.k === 'touch' ? 'ctyHt' : 'ctyHj');
    $('hint').classList.remove('hidden');
    return;
  }
  if (MO.trial) {
    $('hint').textContent =
      SLM && SLX['tr_' + MO.trial]
        ? sx('tr_' + MO.trial, c0)
        : T((BTNM && TX['trhb_' + MO.trial] ? 'trhb_' : CTRL === 'joy' ? 'trhj_' : 'trh_') + MO.trial);
    $('hint').classList.remove('hidden');
    return;
  }
  $('hint').textContent = MO.ai
    ? T(MO.ours ? 'hintAIa' : 'hintAId')
    : MO.gkMode
      ? T(MO.type === 'onev' ? 'hintGKonev' : MO.gkVar === 'header' ? 'hintGKcross' : 'hintGK')
      : MO.static
        ? T('hintS')
        : !MO.won
          ? TJ(MO.type === 'defend' ? 'hintDef' : 'hintPress', c0)
          : MO.auto || MO.type === 'rebound' || MO.type === 'bike'
            ? SLM
              ? sx('cross', c0)
              : TJ('hintCross', c0)
            : MO.type === 'build' && MO.ball.owner !== MO.me
              ? TJ('hintBuild', c0)
              : BTNM
                ? T('hintBtn')
                : SLM
                  ? sx('hint', c0)
                  : CTRL === 'joy'
                    ? T('hintJoy')
                    : T('hint');
  $('hint').classList.remove('hidden');
}

export function cdMove(dt, ctx) {
  const c0 = getCtx(ctx);
  c0.joyTick();
  const MO = c0.MO;
  const me = MO.me;
  const b = MO.ball;
  const t = MO.meT;
  if (MO.cdX0 == null) MO.cdX0 = me.x;
  if (t) {
    moveTo(me, t.x, t.y, meSpd(c0) * (b.owner === me ? dribF(c0) : 1), dt);
    if (!c0.JOY && MO.cdT == null && hyp(t.x - me.x, t.y - me.y) < 0.4) MO.meT = null;
  } else moveTo(me, me.x, me.y, 0, dt);
  if (me.x > MO.cdX0) {
    me.x = MO.cdX0;
    me.vx = Math.min(0, me.vx);
  }
  if (b.owner === me) {
    b.x = me.x;
    b.y = me.y;
  }
}

export function moTs(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return (
    (MO.contact && MO.contact.type === 'save' ? (MO.gk2 ? gk2Ts(c0) : 0.24) : MO.aim || MO.contact ? 0 : 1) *
    (MO.slow > 0 ? MO.slowK || 0.4 : 1) *
    (MO.gk2 && MO.gk2.ux ? uxTs(c0) : 1)
  );
}

export function refTs(sr, ctx) {
  const c0 = getCtx(ctx);
  const { DECK, MO } = c0;
  if (DECK && DECK.pause) return 0;
  if (sr !== MO) return 1;
  if (MO.frozen > 0 || MO.rp || MO.injS) return 0;
  return moTs(c0);
}

export function moTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const { $, M, DECK, DEMO, BK_SW, RPLY } = c0;
  if (DECK && DECK.pause) return;
  if (DEMO) c0.demoTick(rdt);
  let MO = c0.MO;
  if (MO && MO.les) c0.lesTick(rdt);
  if (MO.injS) {
    c0.injTick(rdt);
    return;
  }
  if (MO.frozen <= 0 && !MO.trial) {
    MO.hintGo = 1;
    const h = $('hint');
    if (h && !h.classList.contains('hidden')) h.classList.add('hidden');
  }
  if (MO.gk2 && MO.gk2.xh) gkXhTick(rdt, c0);
  if (MO.gk2 && MO.gk2.rv) gkRvAimTick(rdt, c0);
  if (MO.frozen > 0) {
    MO.frozen -= rdt;
    if (MO.cd && !MO.ai) cdMove(rdt, c0);
    return;
  }
  if (MO.aim && MO.aim.st === 'xh') {
    MO.aim.el += rdt;
    if (MO.aim.el >= 10) xhFire(c0);
  }
  hgTick(rdt, c0);
  c0.joyTick();
  c0.dribHint();
  if (MO.rp) {
    replayTick(rdt, c0);
    return;
  }
  if (MO.slow > 0) MO.slow -= rdt;
  if (MO.gk2 && MO.gk2.ux) uxTick(rdt, c0);
  if (MO.bkSw) {
    const w = MO.bkSw;
    w.t += rdt;
    if (MO.me && MO.me.bike) MO.me.bike.t = w.t;
    if (w.t >= BK_SW) {
      MO.bkSw = null;
      if (MO.contact && w.a) {
        MO.aim = w.a;
        MO.bkGo = 1;
        try {
          kickMe(c0);
        } finally {
          MO.bkGo = 0;
        }
      }
    }
  }
  const ts = moTs(c0);
  const dt = rdt * ts;
  updMoment(dt, c0);
  MO = c0.MO;
  if (MO && MO.gk2 && MO.gk2.ux) uxStep(dt, c0);
  if (MO && MO.cel && MO.res && MO.idolCel == null && !MO.rp && !MO.rpDone && !MO.celSkip) {
    const a = MO.cel.who.arrT;
    const need = a ? a + 2.7 : MO.t + 0.3;
    if (MO.endAt < need && MO.t - MO.goalT < 9) MO.endAt = need;
  }
  if (MO && MO.res && MO.t >= MO.endAt) {
    if (MO.injHere && !MO.cel) {
      c0.injStart();
      return;
    }
    if (RPLY && MO.cel && M.comp !== 'train' && MO.rec && MO.rec.length > 20 && !MO.rpDone) startReplay(c0);
    else finishMoment(c0);
  }
}

export function tifoClear(ctx) {
  const c0 = getCtx(ctx);
  const { M, TFL, TFX } = c0;
  if (M) M.cele = null;
  for (const f of TFL) f.d.fl = 0;
  TFL.length = 0;
  TFX.length = 0;
  c0.TFH = 0;
}

export function startReplay(ctx) {
  const c0 = getCtx(ctx);
  const { $, MO, cam } = c0;
  tifoClear(c0);
  const r = MO.rec;
  const t1 = MO.goalT + 0.7;
  const t0 = Math.max(r[0].t, MO.goalT - 12);
  MO.rp = { t: t0, end: Math.min(t1, r[r.length - 1].t) };
  MO.rpDone = true;
  for (const p of MO.pl) {
    p.pose = null;
    p.celeb = false;
    p.arrT = 0;
  }
  c0.NETS = 0;
  MO.ball.inNet = false;
  const f = r.find((q) => q.t >= t0) || r[0];
  cam.x = f.b[0];
  cam.y = f.b[1];
  c0.sfx('whoosh');
  $('mbtn').classList.add('hidden');
}

export function rpPose(mo, r, t, ctx) {
  const c0 = getCtx(ctx);
  let i = 0;
  while (i < r.length - 2 && r[i + 1].t < t) i++;
  const a = r[i];
  const c = r[i + 1] || a;
  const u = clamp((t - a.t) / Math.max(1e-3, c.t - a.t), 0, 1);
  const L = (x, y) => x + (y - x) * u;
  const b = mo.ball;
  b.x = L(a.b[0], c.b[0]);
  b.y = L(a.b[1], c.b[1]);
  b.z = L(a.b[2], c.b[2]);
  b.rot = a.b[3];
  b.tw = null;
  mo.rpLb = a.lb || null;
  b.owner = null;
  if (a.r && c.r) {
    if (!mo.ref) mo.ref = { x: 0, y: 0, vx: 0, vy: 0, ph: 0, kit: c0.refKit(mo.pl.map((p) => p.kit)), role: 'ref', team: -1 };
    const R = mo.ref;
    R.x = L(a.r[0], c.r[0]);
    R.y = L(a.r[1], c.r[1]);
    R.vx = a.r[2];
    R.vy = a.r[3];
    R.ph = L(a.r[4], c.r[4]);
  }
  mo.pl.forEach((p, k) => {
    const A = a.p[k];
    const C = c.p[k];
    if (!A || !C) return;
    p.x = L(A[0], C[0]);
    p.y = L(A[1], C[1]);
    p.vx = A[2];
    p.vy = A[3];
    p.ph = L(A[4], C[4]);
    p.kick = A[5];
    p.jump = A[6];
    p.dive = A[7];
    p.bike = A[8] ? { st: A[8][0] === 1 ? 'kick' : A[8][0] === 2 ? 'swing' : 'air', t: A[8][1], rp: 1 } : null;
    p.lying = A[9] || 0;
    p.skill = A[10] ? { k: A[10][0], t: L(A[10][1], C[10] && C[10][0] === A[10][0] ? C[10][1] : A[10][1]), d: A[10][2] } : null;
    p.spin = A[11] || 0;
    p.slide = A[12] ? { vx: A[12][0], vy: A[12][1], rp: 1 } : null;
    p.big = A[13] || 0;
    p.tw = null;
  });
}

export function replayTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const R2 = MO.rp;
  const r = MO.rec;
  R2.t += rdt * (R2.t < MO.goalT - 1.8 ? rpSlow(r, R2.t) : 0.45);
  if (R2.t >= R2.end) {
    MO.rp = null;
    finishMoment(c0);
    return;
  }
  rpPose(MO, r, R2.t, c0);
  if (R2.t > MO.goalT && !R2.net) {
    R2.net = 1;
    c0.NETS = 1;
    c0.sfx('net');
    c0.tifoGoal();
  }
}

export function finishMoment(ctx) {
  const c0 = getCtx(ctx);
  const { $, M, MO, S, TRIAL, T } = c0;
  let r = MO.res;
  if (r === 'goal') {
    try {
      c0.gsKeep();
    } catch (e) {
      console.error(e);
    }
  }
  if (M && M.les) {
    c0.lesEnd(r);
    return;
  }
  if (M && M.comp === 'demo') {
    c0.demoEnd();
    return;
  }
  if (M && M.pso && M.pso.live) {
    c0.psoAfterKick(r);
    return;
  }
  if (MO.injHere && !M.trial) M.injMo++;
  if (MO.pap && r === 'conceded' && !M.trial) M.st.pap = (M.st.pap || 0) + 1;
  if (MO.gkMode && MO.type === 'penk' && r === 'gksave' && !M.trial) M.st.psv = (M.st.psv || 0) + 1;
  if (MO.gkAst && !M.trial) {
    M.st.a = (M.st.a || 0) + 1;
    M.st.gkA = (M.st.gkA || 0) + 1;
    if (M.sc && !MO.rvCnt) {
      M.sc[0]++;
      tlAdd(0, 'a', c0);
    }
  }
  if (M.trial) {
    const g = MO.trial;
    const ok =
      g === 'shoot' ? MO.sot > 0 || r === 'goal' : g === 'pass' ? !!MO.passOk : g === 'move' ? !!MO.moveOk : !!MO.headed;
    M.tries++;
    c0.fa('trial_step', { step: M.step + 1, goal: g, ok: ok ? 'yes' : 'no', attempt: M.tries });
    if (ok) M.passed = (M.passed || 0) + 1;
    c0.MO = null;
    c0.banner(ok ? '✅ ' + T('tr_ok') : '❌ ' + T('tr_ko'), '', 1.5);
    c0.sfx(ok ? 'level' : 'bad');
    if (ok || M.tries >= 3) {
      M.step++;
      M.tries = 0;
    }
    if (M.step >= TRIAL.length) {
      c0.endTrial();
      return;
    }
    M.ph = 'gap';
    $('hint').classList.add('hidden');
    setTimeout(() => {
      if (c0.M && c0.M.trial) c0.trialStep();
    }, 1500);
    return;
  }
  if (MO.ai) {
    c0.AIST = null;
    if (r === 'goal' || r === 'assist' || r === 'aigoal') r = 'mategoal';
    else if (r === 'gksave' || r === 'saved' || r === 'recovered') {
      if (MO.gkLive && r === 'gksave') M.st.sv = (M.st.sv || 0) + 1;
      r = 'aisave';
    }
    if (r === 'mategoal') c0.toast(T('scores', { t: M.usName }));
    else if (r === 'conceded') c0.toast(T('scores', { t: M.oppName }));
    if (mgrMatch(c0)) {
      const g = r === 'mategoal' || r === 'conceded';
      if (g) {
        if (r === 'mategoal') M.sc[0]++;
        else M.sc[1]++;
      }
      chanceResult(!!MO.ours, g, !!MO.big, c0);
      M.pendMe = null;
      if (g) {
        if (r === 'mategoal') M.sc[0]--;
        else M.sc[1]--;
      }
    }
  }
  $('hint').classList.add('hidden');
  $('mbtn').classList.remove('hidden');
  if (M.comp === 'train') {
    const ok =
      M.drill === 'glanci'
        ? !!(MO && MO.gk2 && MO.gk2.rv && (MO.gk2.rv.cnt || MO.gkAst))
        : r === 'goal' ||
          r === 'gksave' ||
          (M.drill === 'wing' && r === 'assist') ||
          (M.drill === 'run' && (r === 'assist' || r === 'mategoal' || (MO && MO.beat) >= 2));
    if (ok) M.succ++;
    M.att++;
    c0.MO = null;
    c0.updSB();
    if (M.gkTr) {
      c0.gkTrialNext(ok);
      return;
    }
    if (M.att >= 3) {
      c0.endTraining();
      return;
    }
    M.ph = 'gap';
    M.wait = 0.4;
    setTimeout(() => {
      if (c0.M && c0.M.comp === 'train') startMoment(c0.M.mtype, undefined, c0);
    }, 500);
    return;
  }
  const rvCnt = MO.rvCnt ? { goal: !!MO.gkAst } : null;
  if (MO.rvChain) {
    c0.MO = null;
    M.ph = 'sim';
    M.wait = 0.6;
    c0.crowdTo(0.13);
    c0.updSB();
    if (rvCnt) ambAttack(0, rvCnt.goal, c0);
    return;
  }
  if (r === 'corner' && !MO.ai) {
    M.st.sh += MO.shots;
    M.st.sot += MO.sot;
    M.st.lost += MO.lost;
    M.st.beat += MO.beat || 0;
    M.st.rec += MO.recMe || 0;
    c0.MO = null;
    startMoment('corner', undefined, c0);
    c0.MO.chain = 1;
    return;
  }
  if (!MO.ai) {
    M.st.sh += MO.shots;
    M.st.sot += MO.sot;
    M.st.lost += MO.lost;
    M.st.beat += MO.beat || 0;
    M.st.rec += MO.recMe || 0;
  }
  if (!M.trial) {
    if (r === 'goal') tlAdd(0, 'g', c0);
    else if (r === 'assist') tlAdd(0, 'a', c0);
    else if (r === 'mategoal') tlAdd(0, undefined, c0);
    else if (r === 'conceded') tlAdd(1, S.pos === 'GK' ? 'gc' : null, c0);
    else if (r === 'gksave') myAdd('sv', c0);
    else if (MO.type === 'pen' && !MO.ai && (r === 'miss' || r === 'saved' || r === 'out')) myAdd('pen', c0);
    else if (r === 'miss') myAdd('miss', c0);
  }
  if (r === 'goal') {
    M.st.g++;
    M.sc[0]++;
    M.gi.push(MO.goalInfo || {});
    if (MO.clutch) {
      M.st.cl++;
      c0.toast('⏱️ ' + T('clutchG'));
    }
  } else if (r === 'assist') {
    M.st.a++;
    M.sc[0]++;
  } else if (r === 'mategoal') M.sc[0]++;
  else if (r === 'conceded') {
    M.sc[1]++;
    M.st.gc = (M.st.gc || 0) + 1;
  } else if (r === 'gksave') M.st.sv = (M.st.sv || 0) + 1;
  if (!MO.ai) pmCredit(r, c0);
  if (MO.gkMode && !MO.ai && r !== 'conceded' && r !== 'gksave') M.st.sv = (M.st.sv || 0) + (r === 'saved' ? 1 : 0);
  M._last = r;
  M._why = MO.why || null;
  const rvc = !!MO.uxRv && M.comp !== 'demo' && !MO.pso;
  c0.MO = null;
  if (rvc) {
    M.ph = 'mo';
    startMoment('gkrv', undefined, c0);
    const nextMo = c0.MO;
    nextMo.chain = 1;
    nextMo.rvChain = 1;
    nextMo.frozen = 0.6;
    nextMo.cd = 0;
    c0.updSB();
    return;
  }
  M.ph = 'sim';
  M.wait = 0.6;
  c0.crowdTo(0.13);
  c0.updSB();
  if (rvCnt) ambAttack(0, rvCnt.goal, c0);
}
