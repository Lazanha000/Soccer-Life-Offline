// src/modes/mo_gk.js — Sistema do Goleiro (GK2, 1v1 saída UX, mira 6 zonas, distribuição)

import { clamp, hyp, pick, phys as corePhys, rand, ri, rr } from '../core/index.js';

function rn() {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const GWIN = typeof window !== 'undefined' ? window : globalThis;

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX;
}

function stepPhys(b, h, c0) {
  if (c0 && typeof c0.phys === 'function') return c0.phys(b, h);
  return corePhys(b, h, { wx: c0 && c0.WX, g: (c0 && c0.G) || 9.8 });
}

function moveToP(p, tx, ty, spd, dt, c0) {
  return c0.moveTo(p, tx, ty, spd, dt);
}

export const GKT = ['save', 'onev', 'penk'];
export const GK2D = [
  { hon: 0.2, noise: 0.5, ts: 0.7, rad: 1.4, smart: 0.5, spd: 0.76, reb: 0.35 },
  { hon: 0.05, noise: 0.75, ts: 0.85, rad: 1.2, smart: 0.65, spd: 0.82, reb: 0.5 },
  { hon: -0.1, noise: 1.15, ts: 1.05, rad: 0.95, smart: 0.8, spd: 0.88, reb: 0.62 },
  { hon: -0.2, noise: 1.5, ts: 1.25, rad: 0.82, smart: 0.9, spd: 0.92, reb: 0.72 },
];
export const GK2G = 1.35;

export function gk2K(ctx) {
  const c0 = getCtx(ctx);
  return c0.MO.gkLive ? c0.MO.gk : c0.MO.me;
}

export function gk2Lv() {
  return clamp((GWIN.GK2LV || 60) / 100, 0.1, 1);
}

export function gk2On(ctx) {
  const c0 = getCtx(ctx);
  const S = c0.S;
  return !!(GWIN.GK2 || (S && S.pos === 'GK' && c0.playsMoments()));
}

export function gk2Skills(ctx) {
  const c0 = getCtx(ctx);
  const S = c0.S;
  const f = (k) =>
    GWIN.GK2LV || !S || S.st[k] == null ? gk2Lv() : clamp(c0.statRaw(k) / 100, 0.1, 1);
  const o = { Lr: f('pac'), Lc: f('dri'), Lp: f('pos'), Lu: f('pas'), Lf: f('sho') };
  o.L = (o.Lr + o.Lc + o.Lp + o.Lu + o.Lf) / 5;
  return o;
}

export function gk2D(ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  return GK2D[M && M.gkTr ? 0 : clamp(S && S.diff != null ? S.diff : 1, 0, 3)];
}

export const gkRebNow = (ctx) => {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return !!(MO && (MO.reb || (MO.lreb && MO.t - MO.lreb < 6)));
};

export const gkInLes = (ctx) => {
  const c0 = getCtx(ctx);
  const { MO, M } = c0;
  return !!(MO && MO.les && M && M.les && M.les.gk);
};

export const gkLesOut = (ctx) => {
  const c0 = getCtx(ctx);
  return !gkInLes(c0) ? '' : c0.lesGkM() === 'col' && !gkRebNow(c0) ? 'parry' : 'catch';
};

export const gkAtk = (q, ctx) => {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return !!q && q.team === (MO && MO.gkLive ? 0 : 1) && q !== gk2K(c0) && q.role !== 'gk';
};

export function gkStat(k, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (M && M.st) M.st[k] = (M.st[k] || 0) + 1;
}

export function gkClaimOn(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO && c0.MO.gk2;
  return !!(G && G.claim && G.claim.ok && !G.claim.done);
}

export function gkHold(b, me, ctx) {
  const c0 = getCtx(ctx);
  b.owner = me;
  b.x = me.x - 0.4;
  b.y = me.y;
  b.z = 0.9;
  b.vx = b.vy = b.vz = 0;
  b.shot = false;
  b.cross = false;
  b.land = null;
  c0.MO.held = 1;
  c0.sfx('catch');
  c0.vib(25);
}

export function gkMates(ctx) {
  const c0 = getCtx(ctx);
  return c0.MO.pl.filter((q) => q.team === 0 && q.role === 'mate');
}

export function gkShotInfo(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const c = Object.assign({}, b);
  let t = 0;
  while (t < 3 && c.x < 104.6) {
    stepPhys(c, 1 / 120, c0);
    t += 1 / 120;
  }
  const on = c.y > 30.34 && c.y < 37.66 && c.z < 2.44;
  const col = c.y < 32.78 ? 0 : c.y < 35.22 ? 1 : 2;
  const row = c.z < 1.22 ? 0 : 1;
  return {
    py: c.y,
    pz: c.z,
    T: t,
    on,
    zone: col + 3 * row,
    reveal: MO.t + t * 0.38 * (1.25 - (c0.stat('pac') / 100) * 0.7),
  };
}

export function zoneAt(px, py, ctx) {
  const c0 = getCtx(ctx);
  const { cam, CX, CY } = c0;
  const S2 = cam.S;
  const dX = 105 - cam.x;
  const y = cam.y + (px - CX) / S2 - dX;
  const z = (CY + (y - cam.y - dX) * 0.5 * S2 - py) / S2;
  if (y < 30.34 || y > 37.66 || z < 0 || z > 2.44) return null;
  return { y, z, zone: (y < 32.78 ? 0 : y < 35.22 ? 1 : 2) + 3 * (z < 1.22 ? 0 : 1) };
}

export function oppShotFired(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  MO.contact = { type: 'save' };
  if (MO.gkMode && !MO.reb && MO.type !== 'penk') {
    let nf = null;
    let nd = 1e9;
    for (const q of MO.pl) {
      if (q.team === 1 && q.role === 'def' && q !== MO.ball.kicker) {
        const d = hyp(q.x - 96, q.y - 34);
        if (d < nd) {
          nd = d;
          nf = q;
        }
      }
    }
    if (nf) nf.follow = { x: rr(95, 97.5), y: 34 + rr(-4, 4) };
  }
  MO.aim = null;
  MO.shotAt = MO.t;
  MO.gkZ = Object.assign(gkShotInfo(c0), { t0: MO.t });
  c0.banner(T('bShot'), '', 0.8);
  c0.$('hint').textContent = T(MO.ai ? 'hintAId' : 'hintGKzones');
  c0.sfx('tick');
  c0.vib(20);
}

export function oppShoot(p, pressed, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  if (MO.gk2) {
    gk2Shoot(p, true, c0);
    return;
  }
  const near = p.x > 92;
  const Y = pressed
    ? rr(29.5, 38.5)
    : near
      ? rand() < 0.5
        ? rr(30.8, 32.2)
        : rr(35.8, 37.2)
      : rr(31, 37);
  const Z = rand() < 0.35 ? rr(1.4, 2.2) : rr(0.2, 1.2);
  c0.kickShot(p, Y, Z, MO.type === 'penk' ? 0.92 : pressed ? 0.78 : 0.86, rr(-0.35, 0.35));
  oppShotFired(c0);
}

export function gkOppUpd(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  if (MO.gk2 && MO.gk2.rv) {
    gk2RvOpp(p, dt, c0);
    return;
  }
  if (MO.rebT && MO.t >= MO.rebT && !MO.res) {
    if (!MO.rebP) {
      let nd = 1e9;
      for (const q of MO.pl) {
        if (q.team === 1 && q.role === 'def' && !(q.stun > 0)) {
          const d = hyp(q.x - b.x, q.y - b.y);
          if (d < nd) {
            nd = d;
            MO.rebP = q;
          }
        }
      }
    }
    if (b.owner && b.owner !== MO.rebP) {
      MO.rebT = 0;
      MO.rebP = null;
      if (b.owner.team === 1 && b.owner.role === 'def') {
        b.owner.hold = 0;
        oppShoot(b.owner, true, c0);
      } else c0.endMo('gksave', 1.2);
      return;
    }
    if (p === MO.rebP) {
      moveToP(p, b.x + b.vx * 0.2 - 0.45, b.y + b.vy * 0.2, 7.2, dt, c0);
      p.faceDir = 1;
      if (MO.t - MO.rebT > 3.5) {
        MO.rebT = 0;
        MO.rebP = null;
        c0.endMo('gksave', 1.2);
        return;
      }
      if (hyp(p.x - b.x, p.y - b.y) < 0.9 && b.z < 1.0) {
        MO.rebT = 0;
        MO.rebP = null;
        b.owner = null;
        b.vx = b.vy = b.vz = 0;
        b.z = 0;
        oppShoot(p, false, c0);
      }
      return;
    }
  }
  if (p.follow && !b.owner && !MO.res) {
    moveToP(p, p.follow.x, p.follow.y, 6.4, dt, c0);
    if (hyp(p.x - p.follow.x, p.y - p.follow.y) < 0.3) p.follow = null;
    return;
  }
  if (p.header) {
    if (b.owner === p) {
      p.hold += dt;
      moveToP(p, p.x, p.y, 0, dt, c0);
      if (p.hold > 0.3) oppShoot(p, false, c0);
      return;
    }
    if (
      !MO.contact &&
      !MO.res &&
      b.cross &&
      !b.owner &&
      !(MO.gk2 && MO.gk2.claim && MO.gk2.claim.ok)
    ) {
      const d = hyp(b.x - p.x, b.y - p.y);
      if (d < 1.6 && b.z > 0.9 && b.z < 2.7 && b.vz < 1) {
        b.x = p.x;
        b.y = p.y;
        b.z = 2.0;
        p.jump = 0.3;
        p.head = 1;
        c0.sfx('header');
        if (MO.gk2) {
          b.cross = false;
          MO.slow = 0;
          gk2Shoot(p, true, c0);
          return;
        }
        const Y = rand() < 0.5 ? rr(31, 32.5) : rr(35.5, 37);
        const Z = rr(0.2, 1.3);
        c0.kickShot(p, Y, Z, 0.72, 0);
        b.cross = false;
        oppShotFired(c0);
        return;
      }
      if (b.land) moveToP(p, b.land.x, b.land.y, c0.defSpd() * 0.9, dt, c0);
      else moveToP(p, p.x, p.y, 0, dt, c0);
      return;
    }
    moveToP(p, p.x, p.y, 0, dt, c0);
    return;
  }
  if (p.shooter && MO.gk2 && MO.gk2.ux) return;
  if (p.shooter && b.owner === p) {
    p.hold += dt;
    const run = MO.type === 'onev' || MO.gkVar === 'near';
    if (run) {
      moveToP(p, Math.min(p.x + 6, 96), p.y + (34 - p.y) * 0.08, 6.2, dt, c0);
      p.faceDir = 1;
    } else moveToP(p, p.x, p.y, 0, dt, c0);
    let dm = 99;
    for (const q of MO.pl) {
      if (q.team === 0 && q.role === 'mate' && q.stun <= 0) {
        dm = Math.min(dm, hyp(q.x - p.x, q.y - p.y));
      }
    }
    if (dm < 1.1 && MO.type !== 'penk' && p.hold > 0.25) {
      if (rand() < 0.3) {
        c0.release(p);
        b.vx = -4 + rr(-2, 2);
        b.vy = rr(-6, 6);
        b.vz = 1.5;
        c0.sfx('block');
        MO.blocked = 1;
        c0.endMo('blocked', 1.1);
        return;
      }
      oppShoot(p, true, c0);
      return;
    }
    if (MO.gkVar === 'header') {
      if (p.hold > p.holdT) {
        const hm = MO.pl.find((q) => q.header);
        c0.kickCross(p, clamp(hm.x + rr(-1, 1), 92, 101), clamp(hm.y + rr(-1.5, 1.5), 27, 41));
        p.shooter = false;
        if (MO.gk2) gk2CrossStart(c0);
      }
      return;
    }
    if ((run && p.x >= (p.shootAt || (p.shootAt = rr(88, 93)))) || (!run && p.hold > p.holdT)) {
      if (MO.gk2) gk2Shoot(p, false, c0);
      else oppShoot(p, false, c0);
    }
    return;
  }
  if (p.shooter && !b.owner && MO.res) {
    moveToP(p, p.x, p.y, 0, dt, c0);
    return;
  }
  moveToP(p, p.x, p.y, 0, dt, c0);
}

export function gkMateUpd(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  if (MO.gk2 && MO.gk2.rv) {
    gk2RvMate(p, dt, c0);
    return;
  }
  if (p.wall) {
    const b = MO.ball;
    const G = MO.gk2;
    if (G && G.fk && MO.reb && !b.owner && !b.shot && !MO.res) {
      const ws = MO.pl
        .filter((q) => q.wall)
        .sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y));
      if (ws.indexOf(p) < 2) {
        moveToP(p, b.x + b.vx * 0.15, b.y + b.vy * 0.15, 7.4, dt, c0);
        p.faceDir = 1;
        if (hyp(p.x - b.x, p.y - b.y) < 0.9 && b.z < 1.3) {
          p.kick = 0.3;
          b.vx = -rr(12, 16);
          b.vy = rr(-8, 8);
          b.vz = rr(3, 6);
          b.kicker = p;
          MO.rebT = 0;
          MO.rebP = null;
          c0.sfx('kick');
          c0.banner(T('g3Clear'), '', 1.2);
          c0.endMo('gksave', 1.3);
        }
        return;
      }
      moveToP(p, p.x - 0.5, p.y, 2.5, dt, c0);
      return;
    }
    if (G && G.fk && G.ph !== 'wall' && (b.shot || MO.reb)) {
      moveToP(p, p.x + 0.4, p.y, 1.5, dt, c0);
      return;
    }
    moveToP(p, p.wx != null ? p.wx : p.x, p.wy != null ? p.wy : p.y, 5, dt, c0);
    return;
  }
  const b = MO.ball;
  const t = p.mark;
  if (MO.res || MO.contact || !t) {
    moveToP(p, p.x, p.y, 0, dt, c0);
    return;
  }
  if (t.header) {
    moveToP(p, t.x + 1, t.y + (p.y < t.y ? -0.7 : 0.7), c0.defSpd() * 0.8, dt, c0);
    if (
      b.cross &&
      !b.owner &&
      !(MO.gk2 && MO.gk2.claim && MO.gk2.claim.ok) &&
      hyp(b.x - p.x, b.y - p.y) < 1.4 &&
      b.z > 0.9 &&
      b.z < 2.7 &&
      rand() < dt * 2.2
    ) {
      p.jump = 0.3;
      p.head = 1;
      b.vx = -6;
      b.vy = rr(-5, 5);
      b.vz = 3;
      b.cross = false;
      b.land = null;
      c0.sfx('header');
      c0.endMo('cleared', 1.1);
    }
    return;
  }
  if (b.owner === t) {
    const gx = 105 - t.x;
    const gy = 34 - t.y;
    const gl = hyp(gx, gy) || 1;
    moveToP(
      p,
      t.x + (gx / gl) * 1.0,
      t.y + (gy / gl) * 1.0,
      c0.defSpd() * (MO.type === 'onev' ? 0.78 : 0.62),
      dt,
      c0
    );
  } else moveToP(p, p.x, p.y, 0, dt, c0);
}

export function gkMeUpd(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  gkAutoDive(c0);
  {
    const G = MO.gk2;
    const b = MO.ball;
    if (G && G.js) gkjTick(c0);
    if (G && G.rv) {
      gk2RvTick(c0);
      moveToP(p, p.x, p.y, 0, dt, c0);
      p.big = 0;
      if (b.owner === p) {
        b.x = p.x - 0.4;
        b.y = p.y;
      }
      return;
    }
    if (G && G.ux) return;
    if (G && G.cr && !MO.res && !b.owner && !b.shot && !b.cross && b.x < 88) {
      c0.endMo('cleared', 1);
      return;
    }
    if (
      G &&
      G.claim &&
      G.claim.ok &&
      !G.claim.done &&
      !MO.res &&
      !b.owner &&
      hyp(b.x - p.x, b.y - p.y) < 2.0 &&
      b.z < 3.1
    ) {
      gk2ClaimDone(p, c0);
      return;
    }
    if (G && G.claim && G.claim.ok && !G.claim.done && !b.owner && b.z < 1) {
      p.rush = { x: clamp(b.x, 90, 104.3), y: b.y };
    }
  }
  if (p.rush && !p.dv) {
    moveToP(p, p.rush.x, p.rush.y, 7.2, dt, c0);
    if (hyp(p.rush.x - p.x, p.rush.y - p.y) < 0.3) p.rush = null;
    if (MO.ball.owner === p) {
      MO.ball.x = p.x - 0.4;
      MO.ball.y = p.y;
    }
    return;
  }
  const d = p.dv;
  if (!d) {
    moveToP(p, p.x, p.y, 0, dt, c0);
    return;
  }
  const u = clamp((MO.t - d.t0) / (d.dur || 0.32), 0, 1);
  const b0 = MO.ball;
  if (u >= 1 && d.f0 == null && (MO.res || !(b0.shot && b0.vx > 0))) d.f0 = MO.t;
  const fall = d.f0 == null ? 0 : clamp((MO.t - d.f0) / 0.35, 0, 1);
  p.y = d.sy + (d.ty - d.sy) * u;
  p.x = (d.sx || 104.3) - u * 0.4;
  p.vx = 0;
  p.vy = 0;
  p.dive = {
    ox: 0,
    oz: d.tz * 0.55 * u * (1 - fall),
    a: d.dir * Math.min(1.35, 0.4 + u * 1.2),
  };
  if (MO.ball.owner === p) {
    const b = MO.ball;
    b.x = p.x - 0.4;
    b.y = p.y;
    b.z = Math.max(0.3, clamp(d.tz, 0.3, 2.2) * (1 - fall));
  }
  if (u >= 1 && MO.t - d.t0 > (MO.reb ? 0.75 : 1.4) && !MO.res) {
    p.dv = null;
    p.dive = null;
  }
}

export function gkLiveStart(ty, ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  const D0 = [44, 54, 66, 76][clamp(S && S.diff != null ? S.diff : 1, 0, 3)];
  const D = M && M.comp !== 'train' && M.oppStr ? Math.round((D0 + clamp(M.oppStr + 4, 40, 90)) / 2) : D0;
  c0.startMoment(ty || pick(['edge', 'run', 'wing', 'break', 'edge', 'run']), true);
  const MO = c0.MO;
  MO.ai = true;
  MO.ours = false;
  MO.gkLive = 1;
  MO.str = M && M.comp !== 'train' && M.oppStr ? clamp(M.oppStr, 40, 88) : 54;
  c0.AIST = { pac: D, sho: D, pas: D, dri: D };
  {
    const c = MO.ctx || {};
    const n0 = MO.pl.filter((q) => q.team === 0).length;
    const dk = (MO.pl.find((q) => q.team === 1 && q.role === 'def') || {}).kit;
    for (let i = n0; i < 7; i++) {
      const y = i % 2 ? rr(10, 22) : rr(46, 58);
      const q = c0.mk(
        'mate',
        0,
        MO.type === 'build' ? rr(58, 66) : /break/.test(MO.type) ? rr(48, 60) : rr(72, 82),
        y,
        c0.randLook(c.k0 || MO.me.kit, ri(2, 23)),
        { mrole: i, adv: 1 }
      );
      MO.pl.push(q);
    }
    const n1 = MO.pl.filter((q) => q.team === 1).length;
    const br = /break/.test(MO.type);
    const bx = MO.ball.x;
    if (dk) {
      for (let i = n1; i < 7; i++) {
        const x = br ? Math.max(30, bx - rr(13, 24)) : rr(90, 99);
        const y = br ? rr(14, 54) : rr(24, 44);
        const q = c0.mk(
          'def',
          1,
          x,
          y,
          c0.randLook(dk, ri(2, 23)),
          br ? { zx: rr(92, 99), zy: rr(26, 42) } : { zx: x, zy: y }
        );
        MO.pl.push(q);
      }
    }
  }
  if (M && c0.playsMoments()) {
    MO.frozen = 3;
    MO.cd = 1;
  }
  const k = MO.gk;
  k.kit = Object.assign({}, k.kit, c0.myLook(), { num: '1' });
  k.plan = null;
  MO.gk2 = Object.assign({ pen: false, live: 1 }, gk2Skills(c0));
  MO.gkZ = null;
  c0.setHint();
}

export function gk2LiveShot(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const G = MO.gk2;
  const K = MO.gk;
  G.done = 0;
  G.body = 0;
  G.dive = null;
  G.out = null;
  G.pd = null;
  G.mv = 0;
  K.rush = null;
  K.man = null;
  MO.contact = { type: 'save' };
  MO.shotAt = MO.t;
  const I = gkShotInfo(c0);
  const L = G.Lr;
  const D = gk2D(c0);
  G.ar = { y: I.py, z: I.pz, on: I.on };
  G.zone = {
    y: I.py + rn() * (0.25 + (1 - L) * 1.9) * D.noise,
    z: clamp(I.pz + rn() * (0.1 + (1 - L) * 0.6) * D.noise, 0.2, 2.3),
    r: (0.7 + (1 - L) * 2.1) * D.noise,
    at: MO.t + I.T * (0.3 * (1 - L) + (G.fk ? 0.05 * G.n : 0)),
  };
  c0.banner(T('bShot'), '', 0.8);
  c0.setHint();
  c0.sfx('tick');
  c0.vib(20);
  gkXhInit(c0);
}

export function gkLiveDuelCheck(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const G = MO.gk2;
  const b = MO.ball;
  const o = b.owner;
  if (G.ux || G.ar || b.shot || b.cross || !o || o.team !== 0 || o.role === 'gk' || MO.res) return;
  const dg = hyp(105 - o.x, 34 - o.y);
  if (dg > 30 || o.x < 76) return;
  const ux = (105 - o.x) / dg;
  const uy = (34 - o.y) / dg;
  for (const q of MO.pl) {
    if (q.team !== 1 || q.role === 'gk' || q.stun > 0) continue;
    const dx = q.x - o.x;
    const dy = q.y - o.y;
    if (hyp(dx, dy) < 4.5) return;
    const al = dx * ux + dy * uy;
    if (al > 0 && al < dg && Math.abs(dx * uy - dy * ux) < 3) return;
  }
  if (105 - o.x < GXC().minStart) return;
  uxStart(o, c0);
  c0.banner('⚡ ' + T('mt_onev'), '', 1.1);
}

export function gk2LiveUpd(p, dt, loose, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const b = MO.ball;
  if (G.ux) return true;
  if (G.js) gkjTick(c0);
  gkLiveDuelCheck(c0);
  if (G.ux) return true;
  if (
    G.cr &&
    !b.cross &&
    !gkClaimOn(c0) &&
    ((b.owner && b.owner !== p) || (b.z < 0.3 && !b.shot))
  ) {
    G.cr = 0;
    G.claim = null;
    G.crOut = 0;
    G.apexT = null;
    c0.setHint();
  }
  if (G.ar && !b.shot) {
    G.ar = null;
    G.dive = null;
    if (MO.contact && MO.contact.type === 'save') MO.contact = null;
    c0.setHint();
  }
  if (p.dv || G.ar || G.mv || b.owner === p || gkClaimOn(c0) || (G.claim && p.rush)) {
    gkMeUpd(p, dt, c0);
    return true;
  }
  if (loose && gkRebNow(c0) && !b.shot && !b.owner) {
    const dk = hyp(b.x - p.x, b.y - p.y);
    if (MO.pl.some((q) => gkAtk(q, c0) && !(q.stun > 0) && hyp(b.x - q.x, b.y - q.y) < dk)) {
      loose = false;
    }
  }
  if (
    loose &&
    !b.shot &&
    !b.cross &&
    ((b.land && b.land.x > 99.3 && Math.abs(b.land.y - 34) < 9.5) ||
      (b.x > 97 && Math.abs(b.y - 34) < 10 && hyp(b.vx, b.vy) < 9))
  ) {
    return false;
  }
  if (p.man) {
    if (hyp(b.x - p.man.bx, b.y - p.man.by) < 6) {
      gkMeUpd(p, dt, c0);
      return true;
    }
    p.man = null;
  }
  const o = gk2Best(b);
  const a = 0.3 + 0.65 * G.Lp;
  moveToP(p, 104.3 + (o.x - 104.3) * a, 34 + (o.y - 34) * a, 3.4 + 2.6 * G.Lp, dt, c0);
  return true;
}

export function gk2Init(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const pen = MO.type === 'penk';
  MO.gk2 = Object.assign({ pen }, gk2Skills(c0));
  const L = MO.gk2.Lp;
  MO.gkZ = null;
  if (pen) {
    gk2Target(null, c0);
    return;
  }
  if (MO.gkVar !== 'header') {
    MO.pl = MO.pl.filter((q) => !(q.team === 0 && q.role === 'mate' && !q.wall));
  }
  if (MO.type === 'onev') {
    uxStart(MO.pl.find((q) => q.shooter), c0);
    c0.$('hint').textContent = T('g1Hint');
    c0.$('hint').classList.remove('hidden');
    return;
  }
  const sh = MO.pl.find((q) => q.shooter);
  if (sh) {
    sh.holdT = 2.2;
    const o = gk2Best(sh);
    gk2K(c0).rush = { x: 104.3 + (o.x - 104.3) * L, y: 34 + (o.y - 34) * L };
  }
  if (MO.gkVar === 'fk' && sh) {
    gk2FkInit(sh, c0);
    return;
  }
  if (MO.gkVar === 'header') {
    MO.gk2.cr = 1;
    MO.pl = MO.pl.filter((q) => !(q.team === 0 && q.role === 'mate' && q.mark && q.mark.shooter));
    if (sh) sh.holdT = 1.8;
    const hm = MO.pl.find((q) => q.header);
    if (hm) {
      hm.x = hm.zx = rr(96, 99.5);
      for (const q of MO.pl) {
        if (q.mark === hm) {
          q.x = hm.x + 1.5;
          q.y = clamp(hm.y + (hm.y < 34 ? 2 : -2), 4, 64);
        }
      }
    }
    c0.$('hint').textContent = T('g2CrHint');
    c0.$('hint').classList.remove('hidden');
    return;
  }
  c0.$('hint').textContent = T('g2Pos');
  c0.$('hint').classList.remove('hidden');
}

export function gk2FkInit(sh, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const b = MO.ball;
  G.fk = 1;
  G.ph = 'wall';
  G.n = 4;
  G.wo = 0;
  G.pool = MO.pl.filter((q) => q.wall);
  sh.holdT = 1e9;
  const npy = b.y < 34 ? 30.34 : 37.66;
  const dx = 105 - b.x;
  const dy = npy - b.y;
  const d = hyp(dx, dy);
  G.wv = { x: dx / d, y: dy / d };
  let px = -G.wv.y;
  let py = G.wv.x;
  if (py * (34 - npy) < 0) {
    px = -px;
    py = -py;
  }
  G.wp = { x: px, y: py };
  gk2WallSet(true, c0);
  c0.setHint();
}

export function gk2WallSet(snap, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const b = MO.ball;
  const ax = b.x + G.wv.x * 9.15 - G.wp.x * 0.35;
  const ay = b.y + G.wv.y * 9.15 - G.wp.y * 0.35;
  MO.pl = MO.pl.filter((q) => !q.wall).concat(G.pool.slice(0, G.n));
  G.pool.slice(0, G.n).forEach((q, k) => {
    const o = k * 0.62 + G.wo;
    q.wx = ax + G.wp.x * o;
    q.wy = ay + G.wp.y * o;
    if (snap) {
      q.x = q.wx;
      q.y = q.wy;
    }
  });
}

export function gk2FkBtns(ctx) {
  const c0 = getCtx(ctx);
  const x = c0.W - 200;
  return [
    { k: 'm', x, y: 118, w: 82, h: 48 },
    { k: 'p', x: x + 94, y: 118, w: 82, h: 48 },
    { k: 'go', x, y: 178, w: 176, h: 50 },
  ];
}

export function gk2FkHud(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, T } = c0;
  const G = MO.gk2;
  const B = gk2FkBtns(c0);
  const rr2 = (x, y, w, h) => {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 12);
    else g.rect(x, y, w, h);
  };
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const b2 of B) {
    g.fillStyle = b2.k === 'go' ? '#ffd23a' : '#141c2e';
    rr2(b2.x, b2.y, b2.w, b2.h);
    g.fill();
    g.strokeStyle = b2.k === 'go' ? '#fff3c2' : 'rgba(255,255,255,0.7)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = b2.k === 'go' ? '#15171c' : '#ffffff';
    g.font = (b2.k === 'go' ? '24px' : '30px') + ' "Bebas Neue",sans-serif';
    g.fillText(b2.k === 'm' ? '−' : b2.k === 'p' ? '+' : T('g2Ready'), b2.x + b2.w / 2, b2.y + b2.h / 2 + 2);
  }
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(0,0,0,0.6)';
  const lx = (B[0].x + B[1].x + B[1].w) / 2;
  const tl = T('g2WallN', { n: G.n });
  g.font = '26px "Bebas Neue",sans-serif';
  g.strokeText(tl, lx, B[0].y - 16);
  g.fillStyle = '#fff';
  g.fillText(tl, lx, B[0].y - 16);
  g.restore();
}

export function gk2FkBtn(k, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  if (k === 'go') {
    G.ph = 'pos';
    MO.tOff = MO.t;
    const sh = MO.pl.find((q) => q.shooter);
    if (sh) sh.holdT = sh.hold + 2.6;
    c0.setHint();
    c0.sfx('click');
    return;
  }
  G.n = clamp(G.n + (k === 'p' ? 1 : -1), 2, 5);
  gk2WallSet(false, c0);
  c0.sfx('click');
}

export function gk2FkTarget(sh, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const b = MO.ball;
  const K = gk2K(c0);
  const D = gk2D(c0);
  const L = G.Lr;
  const sho = MO.str;
  const walls = MO.pl.filter((q) => q.wall);
  const all = [];
  let best = null;
  for (let i = 0; i < 72; i++) {
    const Y = rr(30.7, 37.3);
    const Z = rr(0.25, 2.35);
    const cu = rr(-0.5, 0.5);
    const pw = i % 2 ? rr(0.8, 0.95) : rr(0.45, 0.7);
    const v = c0.shotVel(b, Y, Z, (16 + sho * 0.155) * (0.6 + 0.4 * pw), cu * (3 + sho * 0.05));
    const c = Object.assign({}, b, {
      vx: v.vx,
      vy: v.vy,
      vz: v.vz,
      ca: v.ca,
      owner: null,
      chk: new Set(),
    });
    let tt = 0;
    let blk = false;
    while (tt < 3 && c.x < 104.6) {
      stepPhys(c, 1 / 120, c0);
      tt += 1 / 120;
      if (!blk) {
        for (const q of walls) {
          if (Math.abs(c.x - q.x) < 0.3 && Math.abs(c.y - q.y) < 0.45 && c.z < 2.02) {
            blk = true;
          }
        }
      }
    }
    const on = c.y > 30.6 && c.y < 37.4 && c.z < 2.35;
    const sc = blk ? -10 : on ? Math.abs(c.y - K.y) + (c.z > 1.6 ? 0.8 : 0) : -5;
    const o = { Y, Z, cu, pw, sc };
    all.push(o);
    if (!best || sc > best.sc) best = o;
  }
  const ok = all.filter((o) => o.sc > -10);
  const o = rand() < D.smart ? best : ok.length && rand() < 0.8 ? pick(ok) : pick(all);
  const side = Math.sign(o.Y - 34);
  const honest = rand() < clamp(0.5 + 0.45 * L + D.hon, 0.3, 0.97);
  Object.assign(G, {
    ty: o.Y,
    tz: o.Z,
    curl: o.cu,
    pow: o.pw,
    side,
    honest,
    cue: honest ? side : pick([-1, 0, 1].filter((s) => s !== side)),
  });
}

export function gk2CrossStart(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const b = MO.ball;
  const c = Object.assign({}, b, { owner: null });
  let tt = 0;
  let ap = null;
  let ip = null;
  while (tt < 3) {
    stepPhys(c, 1 / 120, c0);
    tt += 1 / 120;
    if (!ap && c.vz <= 0) ap = { t: tt, x: c.x, y: c.y };
    if (ap && c.z <= 2.3) {
      ip = { x: c.x, y: c.y, t: tt };
      break;
    }
  }
  if (!ap) ap = { t: 0.5, x: b.x, y: b.y };
  if (!ip) ip = { x: c.x, y: c.y, t: tt };
  G.apexT = MO.t + ap.t;
  G.ip = ip;
  const K = gk2K(c0);
  G.inR =
    hyp(ip.x - 104, ip.y - 34) < 5 + 4 * G.Lu &&
    hyp(ip.x - K.x, ip.y - K.y) <= 7.2 * (ip.t - ap.t + 0.25) + 1.8;
  G.claim = null;
  G.crOut = 0;
  MO.slow = 3;
  MO.slowK = 0.6;
}

export function gk2CrWin(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO.gk2;
  return (0.14 + 0.2 * G.Lu) * gk2D(c0).rad;
}

export function gk2Claim(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const G = MO.gk2;
  const K = gk2K(c0);
  const dt = MO.t - G.apexT;
  MO.slow = 0;
  if (!G.inR) {
    c0.toast(T('g2CrFar'));
    G.claim = { no: 1 };
    return;
  }
  const ok = Math.abs(dt) <= gk2CrWin(c0);
  G.claim = { ok, t0: MO.t };
  c0.sfx('whoosh');
  c0.vib(15);
  const ip = G.ip;
  if (ok) {
    K.rush = { x: clamp(ip.x + 0.3, 96, 104.3), y: clamp(ip.y, 26, 42) };
    return;
  }
  G.crOut = 1;
  const f = dt < 0 ? 0.55 : 0.8;
  K.rush = {
    x: clamp(K.x + (ip.x - K.x) * f, 96, 104.3),
    y: clamp(K.y + (ip.y - K.y) * f, 26, 42),
  };
  c0.banner(T(dt < 0 ? 'g2CrEarly' : 'g2CrLate'), '', 1.4);
}

export function gk2ClaimDone(p, ctx) {
  const c0 = getCtx(ctx);
  const { MO, T, VIBM } = c0;
  const G = MO.gk2;
  const b = MO.ball;
  G.claim.done = 1;
  p.jump = 0.3;
  b.cross = false;
  b.land = null;
  b.shot = false;
  c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
  if (rand() < clamp(0.5 + 0.45 * G.Lc, 0.3, 0.95)) {
    gkStat('gcl', c0);
    gkHold(b, p, c0);
    c0.banner('🧤 ' + T('g2Claim'), '', 1.4);
    c0.endMo('gksave', 1.6);
    return;
  }
  c0.release(p);
  b.owner = null;
  b.vx = -rr(9, 13);
  b.vy = (b.y < 34 ? -1 : 1) * rr(3, 7);
  b.vz = rr(3, 5);
  c0.sfx('save');
  c0.vib(VIBM.save);
  c0.banner('👊 ' + T('g2Punch'), '', 1.4);
  c0.endMo('gksave', 1.4);
}

export function GXC() {
  return GWIN.GKX_CFG;
}

export function uxUsc(ctx) {
  const c0 = getCtx(ctx);
  if (GWIN.GKXDBG) return GWIN.GKXDBG.usc;
  const G = c0.MO.gk2;
  const S = c0.S;
  return S && S.st && S.st.pas != null && !GWIN.GK2LV
    ? Math.round(c0.statRaw('pas'))
    : Math.round(((G && G.Lu) || 0.6) * 100);
}

export function uxGreen(ctx) {
  const c0 = getCtx(ctx);
  const { MO, S } = c0;
  const C = GXC();
  const u = clamp(uxUsc(c0), C.uscMin, C.uscMax);
  const dv = clamp(S && S.diff != null ? S.diff : 1, 0, 3);
  let w = C.greenMin + ((u - C.uscMin) / (C.uscMax - C.uscMin)) * (C.greenMax - C.greenMin);
  w -=
    C.attSpeedNarrow * clamp((C.attSpeed - 6) / 3, 0, 1) +
    C.attQualNarrow * clamp(((MO.str || 60) - 50) / 40, 0, 1) +
    (C.diffNarrow * dv) / 3;
  w = Math.max(C.greenFloor, w);
  return { w, g0: C.greenCenter - w / 2, g1: C.greenCenter + w / 2 };
}

export function uxZone(v, ctx) {
  const z = uxGreen(ctx);
  return v < z.g0 ? 'slow' : v > z.g1 ? 'fast' : 'green';
}

export function uxStart(sh, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  if (!G || !sh || G.ux) return;
  G.duel = 0;
  G.ar = null;
  G.xh = null;
  G.js = null;
  G.ux = {
    ph: 'run',
    sh,
    taps: 0,
    tg: 0,
    v: 0,
    osc: 0,
    oscT: 0,
    oscTg: 0,
    el: 0,
    pw: 0,
    gt: 0,
    rt: 0,
    hs: 0,
  };
  sh.shooter = true;
  MO.contact = null;
  MO.slow = 0;
  const K = gk2K(c0);
  K.rush = null;
  K.dv = null;
  K.dive = null;
  K.big = 0;
}

export function uxTs(ctx) {
  const c0 = getCtx(ctx);
  const U = c0.MO.gk2.ux;
  const C = GXC();
  if (U.hs > 0) return 0;
  return U.ph === 'prompt' || U.ph === 'bar' ? C.slowmo : U.ph === 'res' ? C.animScale : 1;
}

export function uxTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const U = c0.MO.gk2.ux;
  const C = GXC();
  if (U.hs > 0) U.hs -= rdt;
  if (U.fl != null) U.fl += rdt;
  if (U.ph === 'prompt') {
    U.pw += rdt;
    if (U.pw >= C.window) {
      U.ph = 'noexit';
      uxLog('noexit', c0);
    }
    return;
  }
  if (U.ph !== 'bar') return;
  U.el += rdt;
  U.eg = (U.eg || 0) + rdt * (C.decayClock === 'game' ? C.slowmo : 1);
  U.oscT -= rdt;
  if (U.oscT <= 0) {
    U.oscT = rr(C.oscTmin, C.oscTmax);
    U.oscTg = rr(-C.osc, C.osc);
  }
  U.osc += (U.oscTg - U.osc) * Math.min(1, rdt * C.oscSmooth);
  U.v = clamp(U.v + (-(C.decay + C.decayAcc * U.eg) + U.osc) * rdt, 0, 1);
  if (uxZone(U.v, c0) === 'green') U.tg += rdt;
}

export function uxTap(ctx) {
  const c0 = getCtx(ctx);
  const U = c0.MO.gk2.ux;
  const C = GXC();
  if (U.ph === 'prompt') {
    U.ph = 'bar';
    U.v = C.v0;
    U.el = 0;
    U.taps = 1;
    U.oscT = 0;
    U.osc = 0;
    c0.sfx('whoosh');
    c0.vib(C.vibTap);
    return;
  }
  if (U.ph === 'bar') {
    U.v = clamp(U.v + C.tapPush, 0, 1);
    U.taps++;
    c0.vib(C.vibTap);
  }
}

export function uxLog(res, ctx) {
  const c0 = getCtx(ctx);
  const U = c0.MO.gk2.ux;
  const z = uxGreen(c0);
  const o = {
    res,
    v: Math.round(U.v * 100) / 100,
    tg: Math.round(U.tg * 100) / 100,
    taps: U.taps,
    usc: uxUsc(c0),
    w: Math.round(z.w * 100) / 100,
    dur: Math.round(U.el * 100) / 100,
  };
  c0.fa('gk_exit', o);
  try {
    const L = JSON.parse(localStorage.getItem('ps_gkx') || '[]');
    L.push(Object.assign({ t: Date.now() }, o));
    localStorage.setItem('ps_gkx', JSON.stringify(L.slice(-200)));
  } catch (e) {}
  if (GWIN.GKXDBG) {
    GWIN.GKXDBG.cnt[res] = (GWIN.GKXDBG.cnt[res] || 0) + 1;
    GWIN.GKXDBG.last = o;
    uxDebugUpd();
  }
}

export function uxOther(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const sh = c0.MO.gk2.ux.sh;
  if (p.team === sh.team) {
    moveToP(p, Math.min(p.x + 3, sh.x - 7), p.y + (34 - p.y) * 0.02, 5, dt, c0);
  } else {
    moveToP(p, Math.min(p.x + 3, sh.x - 2.5), p.y + (sh.y - p.y) * 0.05, 5.2, dt, c0);
  }
}

export function uxStep(dt, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, META, T } = c0;
  const G = MO.gk2;
  const U = G && G.ux;
  if (!U) return;
  const C = GXC();
  const K = gk2K(c0);
  const sh = U.sh;
  const b = MO.ball;
  U.gt += dt;
  if (U.ph === 'res') {
    uxAnim(dt, c0);
    return;
  }
  if (b.owner !== sh || MO.res) {
    G.ux = null;
    return;
  }
  const gx = 105 - sh.x;
  const gy = 34 - sh.y;
  const gd = hyp(gx, gy) || 1;
  const ux = gx / gd;
  const uy = gy / gd;
  sh.vx = ux * C.attSpeed;
  sh.vy = uy * C.attSpeed;
  sh.x += sh.vx * dt;
  sh.y += sh.vy * dt;
  sh.ph += C.attSpeed * dt * 2.4;
  sh.faceDir = 1;
  const off = C.dribMin + (C.dribMax - C.dribMin) * (0.5 + 0.5 * Math.sin(U.gt * C.dribFreq * 6.283));
  b.x = sh.x + ux * off;
  b.y = sh.y + uy * off;
  b.z = 0;
  if (U.ph === 'bar') {
    const dx = b.x - K.x;
    const dy = b.y - K.y;
    const d = hyp(dx, dy) || 1;
    const sp = C.gkMin + (C.gkMax - C.gkMin) * U.v;
    K.vx = (dx / d) * sp;
    K.vy = (dy / d) * sp;
    K.x += K.vx * dt;
    K.y += K.vy * dt;
    K.ph += sp * dt * 2.4;
    K.rush = null;
    K.dv = null;
    K.dive = null;
    K.big = 0;
    if (hyp(b.x - K.x, b.y - K.y) <= C.contact) {
      uxResolve(uxZone(U.v, c0), c0);
      return;
    }
    if (hyp(105 - sh.x, 34 - sh.y) <= C.forceDist) uxResolve('slow', c0);
    return;
  }
  moveToP(K, 104.3, 34 + (b.y - 34) * 0.3, 3.5, dt, c0);
  K.rush = null;
  K.big = 0;
  if (U.ph === 'run' && 105 - sh.x <= C.trigDist) {
    U.ph = 'prompt';
    U.pw = 0;
    c0.sfx('whoosh');
    c0.vib(20);
    c0.$('hint').classList.add('hidden');
    if (!META.gkxTut && !(M && M.les)) {
      META.gkxTut = 1;
      c0.saveMeta();
      c0.openDeck({
        pause: true,
        closable: false,
        cards: [
          {
            art: 'how',
            cls: 'how',
            title: '🧤 ' + T('uxTutT'),
            text: c0.esc(T('uxTutD')),
            btns: [{ l: T('cont'), cls: 'hot', fn: () => 'silent' }],
          },
        ],
      });
    }
  }
  if (U.ph === 'noexit' && hyp(105 - sh.x, 34 - sh.y) <= C.noExitShot) uxResolve('noexit', c0);
}

export function uxScr(ax, ay, bx, by, ctx) {
  const c0 = getCtx(ctx);
  return c0.P3(bx, by, 0).x >= c0.P3(ax, ay, 0).x ? 1 : -1;
}

export function uxResolve(z, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const U = G.ux;
  const C = GXC();
  const K = gk2K(c0);
  const sh = U.sh;
  const b = MO.ball;
  if (z !== 'noexit') uxLog(z, c0);
  U.ph = 'res';
  U.out = z;
  U.rt = 0;
  U.fl = 0;
  U.vEnd = U.v;
  MO.uxQuiet = 1;
  G.done = 1;
  G.ar = null;
  const gx = 105 - sh.x;
  const gy = 34 - sh.y;
  const gd = hyp(gx, gy) || 1;
  U.ux = gx / gd;
  U.uy = gy / gd;
  U.k0 = { x: K.x, y: K.y };
  U.b0 = { x: b.x, y: b.y };
  K.vx = K.vy = 0;
  const dx = b.x - K.x;
  const dy = b.y - K.y;
  const d = hyp(dx, dy) || 1;
  if (z === 'green') {
    U.kt = { x: b.x + (dx / d) * 0.3, y: b.y + (dy / d) * 0.3 };
    U.kd = uxScr(K.x, K.y, b.x, b.y, c0);
  } else if (z === 'fast') {
    U.kt = { x: clamp(K.x + (dx / d) * (d + 2.2), 60, 104.5), y: K.y + (dy / d) * (d + 2.2) };
    U.kd = uxScr(K.x, K.y, U.kt.x, U.kt.y, c0);
    let px = -U.uy;
    let py = U.ux;
    if (px * (U.kt.x - b.x) + py * (U.kt.y - b.y) > 0) {
      px = -px;
      py = -py;
    }
    U.side = { x: px, y: py };
  } else {
    U.fp = 34 + (K.y >= 34 ? -1 : 1) * C.farPost;
  }
}

export function uxShot(sh, ty, tz, spd, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const G = MO.gk2;
  c0.release(sh);
  sh.kick = 0.3;
  const D = hyp(105.4 - b.x, ty - b.y);
  const T2 = clamp(D / spd, 0.3, 1.2);
  b.vx = (105.4 - b.x) / T2;
  b.vy = (ty - b.y) / T2;
  b.vz = (tz - b.z + 0.5 * 9.8 * T2 * T2) / T2;
  b.shot = true;
  b.shooter = sh;
  MO.lastShooter = sh;
  G.done = 1;
  G.ar = null;
  c0.sfx('kick');
}

export function uxAnim(dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const U = G.ux;
  const C = GXC();
  const K = gk2K(c0);
  const sh = U.sh;
  const b = MO.ball;
  const t = (U.rt += dt);
  const z = U.out;
  if (z === 'green') {
    const u = clamp(t / 0.3, 0, 1);
    const e = 1 - (1 - u) * (1 - u);
    K.x = U.k0.x + (U.kt.x - U.k0.x) * e;
    K.y = U.k0.y + (U.kt.y - U.k0.y) * e;
    K.vx = K.vy = 0;
    if (t < 1.4) K.dive = { ox: 0, oz: 0.05, a: U.kd * 1.35 };
    if (!U.grab && t >= 0.12) {
      U.grab = 1;
      gkHold(b, K, c0);
      U.hs = C.hitStop;
      c0.SHK = 0.5;
      c0.vib(C.vibSteal);
      c0.IMP = { x: b.x, y: b.y, z: 0.4, t: 0.3 };
      gkStat('g1w', c0);
      c0.sfx('save');
      U.txt = { k: 'uxSteal', c: '#3ddc4a' };
    }
    const ju = clamp((t - 0.04) / 0.5, 0, 1);
    sh.hj = ju > 0 && ju < 1 ? 1.1 * Math.sin(ju * Math.PI) : 0;
    const sp = t < 0.55 ? C.attSpeed * 0.8 : Math.max(0, 4 * (1 - (t - 0.55) / 0.7));
    if (sp > 0.05) {
      sh.vx = U.ux * sp - U.uy * (t > 0.55 ? Math.sin(t * 14) * 1.3 : 0);
      sh.vy = U.uy * sp + U.ux * (t > 0.55 ? Math.sin(t * 14) * 1.3 : 0);
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.ph += sp * dt * 2.4;
    } else {
      const fx = K.x - sh.x;
      const fy = K.y - sh.y;
      const fl = hyp(fx, fy) || 1;
      sh.vx = (fx / fl) * 0.7;
      sh.vy = (fy / fl) * 0.7;
    }
    if (t >= 1.4) {
      K.dive = null;
      K.thrIn = 1;
      K.faceDir = -1;
    }
    if (t >= 2.6 && !U.end) {
      U.end = 1;
      K.thrIn = 0;
      MO.uxRv = 1;
      G.ux = null;
      c0.endMo('gksave', 0.35);
    }
    return;
  }
  if (z === 'slow' || z === 'noexit') {
    if (!U.kdv) {
      K.vx = K.vy = 0;
      K.y = U.k0.y + Math.sin(t * 8) * 0.05;
    }
    if (!U.shot) {
      const sp = C.attSpeed * Math.max(0, 1 - t / 0.3) * 0.6;
      sh.vx = U.ux * sp;
      sh.vy = U.uy * sp;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      b.x = sh.x + U.ux * 0.7;
      b.y = sh.y + U.uy * 0.7;
      b.z = 0;
    }
    if (!U.shot && t >= 0.24) {
      U.shot = t;
      uxShot(sh, U.fp, 0.95, 21, c0);
    }
    if (U.shot && !U.kdv && t >= U.shot + 0.2) {
      U.kdv = { t0: t, sy: K.y, a: uxScr(K.x, K.y, K.x, U.fp, c0) };
    }
    if (U.kdv) {
      const u = clamp((t - U.kdv.t0) / 0.32, 0, 1);
      if (u >= 1 && U.kdv.f0 == null && (MO.res || !(b.shot && b.vx > 0))) U.kdv.f0 = t;
      const fall = U.kdv.f0 == null ? 0 : clamp((t - U.kdv.f0) / 0.35, 0, 1);
      K.y = U.kdv.sy + (U.fp - U.kdv.sy) * 0.35 * u;
      K.dive = { ox: 0, oz: 0.5 * u * (1 - fall), a: U.kdv.a * Math.min(1.35, 0.4 + u * 1.2) };
    }
  } else if (z === 'fast') {
    const u = clamp(t / 0.45, 0, 1);
    const e = 1 - (1 - u) * (1 - u);
    K.x = U.k0.x + (U.kt.x - U.k0.x) * e;
    K.y = U.k0.y + (U.kt.y - U.k0.y) * e;
    K.vx = K.vy = 0;
    K.dive = { ox: 0, oz: 0.25 * (1 - u) + 0.02, a: U.kd * 1.35 };
    if (!U.shot) {
      if (t < 0.4) {
        const v = t / 0.4;
        const ev = v * v * (3 - 2 * v);
        b.x = U.b0.x + U.side.x * C.sideStep * ev + U.ux * 0.8 * ev;
        b.y = U.b0.y + U.side.y * C.sideStep * ev + U.uy * 0.8 * ev;
        b.z = 0;
        moveToP(sh, b.x - U.ux * 0.5, b.y - U.uy * 0.5, 7.5, dt, c0);
      } else {
        const tx = Math.min(U.b0.x + U.ux * 5 + U.side.x * C.sideStep, 101);
        const ty = U.b0.y + U.uy * 5 + U.side.y * C.sideStep;
        moveToP(sh, tx, ty, 5.5, dt, c0);
        const gx = 105 - sh.x;
        const gy = 34 - sh.y;
        const gl = hyp(gx, gy) || 1;
        b.x = sh.x + (gx / gl) * 0.7;
        b.y = sh.y + (gy / gl) * 0.7;
        b.z = 0;
        if (t >= 1.25) {
          U.shot = t;
          uxShot(sh, 34 + (K.y >= 34 ? -1.4 : 1.4), 0.12, 13, c0);
        }
      }
    }
  }
  if (U.shot && !U.goal && (b.inNet || MO.res === 'conceded')) {
    U.goal = 1;
    c0.SHK = 0.6;
    c0.vib(C.vibGoal);
    sh.celeb = true;
    U.txt = {
      k: 'uxGoal',
      s: z === 'fast' ? 'uxFastS' : z === 'noexit' ? 'uxNoS' : 'uxSlowS',
      c: '#ff3b3b',
    };
  }
  if (U.shot && !U.goal && !MO.res && t - U.shot > 2.2) {
    b.x = 105.6;
    b.y = clamp(b.y, 31, 37);
    b.z = clamp(b.z, 0.1, 2);
    c0.goalScored();
  }
}

export function uxDraw(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, W, H, TT, T } = c0;
  const G = MO.gk2;
  const U = G.ux;
  const C = GXC();
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const bH = Math.round(Math.min(84, Math.max(60, H * 0.15)));
  const bW = Math.round(Math.min(W * 0.5, 320));
  const bY = H - bH - 18;
  const rrc = (x, y, w, h, r) => {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  };
  if (U.ph === 'prompt' || U.ph === 'bar') {
    const pu = U.ph === 'prompt' ? 0.5 + 0.5 * Math.sin(TT * 18) : 1;
    const sc = U.ph === 'prompt' ? 1 + 0.06 * pu : 1;
    g.save();
    g.translate(W / 2, bY + bH / 2);
    g.scale(sc, sc);
    g.globalAlpha = U.ph === 'prompt' ? 0.55 + 0.45 * pu : 1;
    rrc(-bW / 2, -bH / 2, bW, bH, 16);
    g.fillStyle = '#ffd23a';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#15171c';
    g.stroke();
    g.fillStyle = '#15171c';
    g.font = Math.round(bH * 0.62) + 'px "Bebas Neue",sans-serif';
    g.fillText(T('uxBtn'), 0, 3);
    g.restore();
  }
  const showBar = U.ph === 'bar' || (U.ph === 'res' && U.out !== 'noexit' && U.fl < 0.75);
  if (showBar) {
    const z = uxGreen(c0);
    const w = Math.round(Math.min(W * 0.72, 460));
    const h = 24;
    const x = (W - w) / 2;
    const y = Math.round(Math.max(112, H * 0.3));
    const v = U.ph === 'res' ? U.vEnd : U.v;
    g.fillStyle = '#15171c';
    rrc(x - 4, y - 4, w + 8, h + 8, 8);
    g.fill();
    g.fillStyle = '#e5484d';
    g.fillRect(x, y, w * z.g0, h);
    g.fillStyle = '#3ddc4a';
    g.fillRect(x + w * z.g0, y, w * (z.g1 - z.g0), h);
    g.fillStyle = '#e5484d';
    g.fillRect(x + w * z.g1, y, w * (1 - z.g1), h);
    if (U.ph === 'res') {
      const on = Math.sin(U.fl * 22) > 0;
      if (on) {
        g.fillStyle = U.out === 'green' ? 'rgba(61,220,74,0.75)' : 'rgba(255,59,59,0.75)';
        g.fillRect(x, y, w, h);
      }
    }
    const ix = x + w * v;
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#000000';
    g.lineWidth = 3;
    g.fillRect(ix - 5, y - 9, 10, h + 18);
    g.strokeRect(ix - 5, y - 9, 10, h + 18);
    if (U.ph === 'bar') {
      const zz = uxZone(U.v, c0);
      const k = zz === 'green' ? 'uxLabG' : zz === 'slow' ? 'uxLabS' : 'uxLabF';
      g.font = 'bold 17px sans-serif';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.85)';
      g.strokeText(T(k), W / 2, y + h + 20);
      g.fillStyle = zz === 'green' ? '#9dffa6' : '#ffb0b0';
      g.fillText(T(k), W / 2, y + h + 20);
    }
  }
  if (U.txt && !showBar) {
    const y = Math.round(Math.max(112, H * 0.3)) + 16;
    const fs = Math.round(Math.min(72, W * 0.11));
    g.font = fs + 'px "Bebas Neue",sans-serif';
    g.lineWidth = 7;
    g.strokeStyle = '#0a1022';
    g.strokeText(T(U.txt.k), W / 2, y);
    g.fillStyle = U.txt.c;
    g.fillText(T(U.txt.k), W / 2, y);
    if (U.txt.s) {
      g.font = 'bold 18px sans-serif';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.85)';
      g.strokeText(T(U.txt.s), W / 2, y + fs * 0.62);
      g.fillStyle = '#ffffff';
      g.fillText(T(U.txt.s), W / 2, y + fs * 0.62);
    }
  }
  g.restore();
}

export function uxDebugInit() {
  GWIN.GKXDBG = { usc: 70, cnt: {} };
  let d = document.getElementById('gkxdbg');
  if (d) return;
  d = document.createElement('div');
  d.id = 'gkxdbg';
  d.style.cssText =
    'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:9999;background:rgba(10,16,34,0.88);color:#fff;font:13px sans-serif;padding:6px 12px;border-radius:10px;display:flex;gap:10px;align-items:center;pointer-events:auto';
  d.innerHTML =
    '<b>Uscite <span id="gkxv">70</span></b><input id="gkxr" type="range" min="40" max="99" value="70" style="width:160px"><span id="gkxc"></span>';
  document.body.appendChild(d);
  const r = document.getElementById('gkxr');
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) {
    r.addEventListener(ev, (e) => e.stopPropagation());
  }
  r.addEventListener('input', () => {
    GWIN.GKXDBG.usc = +r.value;
    document.getElementById('gkxv').textContent = r.value;
    uxDebugUpd();
  });
  uxDebugUpd();
}

export function uxDebugUpd() {
  const el = document.getElementById('gkxc');
  if (!el || !GWIN.GKXDBG) return;
  const c = GWIN.GKXDBG.cnt;
  const C = GXC();
  const u = clamp(GWIN.GKXDBG.usc, C.uscMin, C.uscMax);
  const w = C.greenMin + ((u - C.uscMin) / (C.uscMax - C.uscMin)) * (C.greenMax - C.greenMin);
  const L = GWIN.GKXDBG.last;
  el.textContent =
    'verde ' +
    Math.round(w * 100) +
    '% | rubate ' +
    (c.green || 0) +
    ' · lento ' +
    (c.slow || 0) +
    ' · veloce ' +
    (c.fast || 0) +
    ' · non uscito ' +
    (c.noexit || 0) +
    (L ? ' | ultima: barra ' + L.v + ', verde ' + L.tg + 's, tocchi ' + L.taps : '');
}

export function gk2RvFree(m, ctx) {
  const c0 = getCtx(ctx);
  for (const q of c0.MO.pl) {
    if (q.team === 1 && q.role === 'def' && hyp(q.x - m.x, q.y - m.y) < 4) return false;
  }
  return true;
}

export function gk2RvFar(m) {
  return m.x < 68;
}

export function gk2RvStart(ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const G = MO.gk2;
  const K = gk2K(c0);
  const c = MO.ctx || {};
  const k0 = c.k0 || K.kit;
  const k1 = c.k1 || (MO.pl.find((q) => q.team === 1) || K).kit;
  MO.pl = MO.pl.filter((q) => !q.wall && !(q.team === 0 && q.role === 'mate'));
  K.rush = null;
  K.dv = null;
  K.dive = null;
  K.big = 0;
  K.slide = null;
  K.vx = K.vy = 0;
  MO.slow = 0;
  MO.contact = null;
  G.ar = null;
  G.zone = null;
  G.pd = null;
  G.cue = null;
  G.dr = null;
  const S10 = [
    [rr(86, 90), rr(7, 12), 0.3],
    [rr(90, 94), rr(23, 29), 0],
    [rr(90, 94), rr(39, 45), 0],
    [rr(86, 90), rr(56, 61), 0.3],
    [rr(72, 78), rr(13, 21), 0.4],
    [rr(70, 76), rr(29, 39), 0.45],
    [rr(72, 78), rr(47, 55), 0.4],
    [rr(56, 62), rr(8, 16), 0.5],
    [rr(47, 55), rr(26, 42), 0.6],
    [rr(56, 62), rr(52, 60), 0.5],
  ];
  const ms = S10.map((s) => {
    const m = c0.mk('mate', 0, s[0], s[1], c0.randLook(k0, c0.mateNum(ri(2, 23))), {
      adv: 0,
      rv: 1,
      faceDir: -1,
      pmk: s[2],
    });
    MO.pl.push(m);
    return m;
  });
  const old = MO.pl.filter((q) => q.team === 1 && q.role === 'def').length;
  let need = Math.max(0, 10 - old);
  for (const m of ms) {
    if (need <= 0) break;
    if (rand() < m.pmk) {
      const o = c0.mk('def', 1, m.x - rr(0.6, 2), m.y + rr(-1.6, 1.6), c0.randLook(k1, ri(2, 23)), {
        faceDir: 1,
        rvM: m,
      });
      o.ox = o.x - m.x;
      o.oy = o.y - m.y;
      MO.pl.push(o);
      need--;
    }
  }
  const Z = [
    [rr(84, 88), rr(20, 30)],
    [rr(84, 88), rr(38, 48)],
    [rr(80, 84), rr(30, 38)],
    [rr(64, 68), rr(20, 30)],
    [rr(64, 68), rr(38, 48)],
    [rr(42, 48), rr(18, 30)],
    [rr(42, 48), rr(38, 50)],
    [rr(36, 40), rr(28, 40)],
    [rr(60, 64), rr(8, 16)],
    [rr(60, 64), rr(52, 60)],
  ];
  for (const z of Z) {
    if (need <= 0) break;
    MO.pl.push(c0.mk('def', 1, z[0], z[1], c0.randLook(k1, ri(2, 23)), { faceDir: 1 }));
    need--;
  }
  G.rv = { ph: 'pick', t0: MO.t, dl: MO.t + 6, ms };
  c0.$('hint').textContent = T('g3Hint');
  c0.$('hint').classList.remove('hidden');
}

export function gk2RvTap(p, ctx) {
  const c0 = getCtx(ctx);
  const { MO, cam, P3 } = c0;
  const R = MO.gk2.rv;
  R.me = 1;
  if (R.ph === 'aim') {
    gkRvShoot(c0);
    return;
  }
  let best = null;
  let bd = Math.max(46, cam.S * 2.2);
  for (const m of R.ms) {
    const s = P3(m.x, m.y, 0.9);
    const d = hyp(p.x - s.x, p.y - s.y);
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  if (best) gkRvAim(best, c0);
}

export function gkRvPar(m, ctx) {
  const c0 = getCtx(ctx);
  const { MO, S } = c0;
  const G = MO.gk2;
  const K = gk2K(c0);
  const d = hyp(m.x - K.x, m.y - K.y);
  const hand = d < 30;
  const L = G.Lf;
  const dv = clamp(S && S.diff != null ? S.diff : 1, 0, 3);
  const mul = [0.85, 1, 1.15, 1.3][dv];
  const gm = [1.25, 1.1, 0.95, 0.85][dv];
  return {
    hand,
    d,
    A: hand ? 2.4 : 3.6,
    sp: (hand ? 1.2 : 1.6 + d / 70) * (1.25 - 0.5 * L) * mul,
    g: (hand ? 1.1 * (0.8 + 0.4 * L) : 0.7 + 0.6 * L) * gm,
  };
}

export function gkRvAim(m, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const R = MO.gk2.rv;
  Object.assign(R, {
    ph: 'aim',
    tgt: m,
    at0: MO.t,
    tt: rr(0.4, 1.2),
    ang: rand() * 6.28,
    col: 'r',
    cx: m.x,
    cy: m.y,
  });
  c0.sfx('click');
  c0.vib(10);
}

export function gkRvAimTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const R = G && G.rv;
  if (!R || R.ph !== 'aim' || MO.res) return;
  const m = R.tgt;
  const P = gkRvPar(m, c0);
  R.tt += rdt * P.sp;
  R.ang += rdt * P.sp * 1.1;
  const r = P.A * Math.abs(Math.sin(R.tt * 2.1));
  R.cx = clamp(m.x + Math.cos(R.ang) * r, 2, 103);
  R.cy = clamp(m.y + Math.sin(R.ang) * r, 1, 67);
  const d = hyp(R.cx - m.x, R.cy - m.y);
  R.col = d < P.g ? 'g' : d < P.g * 2 ? 'o' : 'r';
  if (MO.t - R.at0 > 4) gkRvShoot(c0);
}

export function gkRvShoot(ctx) {
  const c0 = getCtx(ctx);
  const R = c0.MO.gk2.rv;
  if (!R || R.ph !== 'aim') return;
  R.q = R.col;
  const ex = R.col === 'r' ? rr(2.5, 5) : R.col === 'o' ? rr(0.6, 1.6) : 0;
  const an = Math.atan2(R.cy - R.tgt.y, R.cx - R.tgt.x) + rr(-0.6, 0.6);
  gk2RvPass(R.tgt, clamp(R.cx + Math.cos(an) * ex, 2, 103), clamp(R.cy + Math.sin(an) * ex, 1, 67), c0);
}

export function gk2RvPass(m, ax, ay, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M } = c0;
  const G = MO.gk2;
  const R = G.rv;
  const K = gk2K(c0);
  const b = MO.ball;
  const L = G.Lf;
  const d = hyp(m.x - K.x, m.y - K.y);
  const hand = d < 30;
  let lx = m.x;
  let ly = m.y;
  if (ax != null) {
    lx = ax;
    ly = ay;
  } else {
    const e = hand ? 0.6 : (0.9 + 5 * (1 - L)) * (d / 40);
    const an = rand() * 6.28;
    const r = e * Math.sqrt(rand());
    lx = clamp(lx + Math.cos(an) * r, 2, 103);
    ly = clamp(ly + Math.sin(an) * r, 1, 67);
  }
  c0.release(K);
  b.owner = null;
  b.x = K.x - 0.5;
  b.y = K.y;
  b.z = hand ? 1.6 : 0.3;
  const T2 = hand ? 0.45 + d / 30 : 1.1 + d / 42;
  b.vx = (lx - b.x) / T2;
  b.vy = (ly - b.y) / T2;
  b.vz = (0.5 * 9.8 * T2 * T2 - b.z) / T2;
  b.shot = false;
  K.kick = 0.3;
  MO.held = 0;
  c0.sfx('kick');
  c0.vib(15);
  Object.assign(R, { ph: 'fly', tgt: m, lx, ly, hand, land: MO.t + T2, fr0: gk2RvFree(m, c0) });
  M.st.dist = (M.st.dist || 0) + 1;
  c0.$('hint').classList.add('hidden');
}

export function gk2RvTick(ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, S, T } = c0;
  const G = MO.gk2;
  const R = G.rv;
  const b = MO.ball;
  const L = G.Lf;
  if (MO.res) return;
  if (R.ph === 'aim' && MO.t - R.at0 > 4) {
    gkRvShoot(c0);
    return;
  }
  if (R.ph === 'pick' && MO.t > R.dl) {
    let best = null;
    let bd = 1e9;
    for (const m of R.ms) {
      const d = hyp(m.x - gk2K(c0).x, m.y - gk2K(c0).y) + (gk2RvFree(m, c0) ? 0 : 50);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    gk2RvPass(best, null, null, c0);
    return;
  }
  if (R.ph === 'fly' && MO.t >= R.land - 0.04) {
    const m = R.tgt;
    let o = null;
    let od = 1e9;
    for (const q of MO.pl) {
      if (q.team === 1 && q.role === 'def') {
        const d = hyp(q.x - R.lx, q.y - R.ly);
        if (d < od) {
          od = d;
          o = q;
        }
      }
    }
    const md = hyp(m.x - R.lx, m.y - R.ly);
    const win = R.hand
      ? R.q === 'r'
        ? md < od - 0.5
        : od > 1.2 || md < od
      : md <= od - 0.4 || (Math.abs(md - od) < 0.4 && rand() < 0.45 + 0.25 * L);
    b.vx = b.vy = b.vz = 0;
    b.z = 0;
    b.x = R.lx;
    b.y = R.ly;
    if (!win) {
      b.owner = o;
      o.faceDir = 1;
      R.ph = 'end';
      R.lost = 1;
      c0.banner(T('g3Lost'), '', 1.5);
      c0.sfx('ooh');
      MO.uxQuiet = 1;
      c0.endMo('gksave', 1.8);
      return;
    }
    b.owner = m;
    R.ph = 'run';
    R.t1 = MO.t;
    R.cnt =
      gk2RvFar(m) &&
      R.fr0 !== false &&
      R.q !== 'r' &&
      (R.q !== 'o' || rand() < 0.5);
    if (R.cnt) {
      M.st.distG = (M.st.distG || 0) + 1;
      c0.banner(T('gkDistGood'), '', 1.2);
    }
    return;
  }
  if (R.ph === 'run' && MO.t - R.t1 > (R.cnt ? 1.4 : 0.7)) {
    R.ph = 'end';
    const m = R.tgt;
    MO.uxQuiet = 1;
    if (R.cnt && M && M.comp !== 'train' && M.comp !== 'demo') {
      MO.rvCnt = 1;
      if (
        !M.gkAst1 &&
        ((S.ss && S.ss.gkA) || 0) < 2 &&
        rand() < clamp(0.015 + (68 - m.x) * 0.002 + 0.02 * L, 0.01, 0.06)
      ) {
        MO.gkAst = 1;
        M.gkAst1 = 1;
      }
      c0.endMo('gksave', 0.5);
      return;
    }
    if (!R.cnt) c0.toast(T('gkDistOk'));
    c0.endMo('gksave', 1.4);
  }
}

export function gk2RvOpp(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const R = MO.gk2.rv;
  const b = MO.ball;
  if (R.ph === 'fly' && (p.rvM === R.tgt || hyp(p.x - R.lx, p.y - R.ly) < 10)) {
    moveToP(p, R.lx, R.ly, 6.2, dt, c0);
    return;
  }
  if (R.ph === 'run' && b.owner === R.tgt && hyp(p.x - b.x, p.y - b.y) < 9) {
    moveToP(p, b.x - 1, b.y, 6.6, dt, c0);
    return;
  }
  if (b.owner === p) {
    moveToP(p, p.x + 4, p.y, 4, dt, c0);
    p.faceDir = 1;
    return;
  }
  if (p.rvM) {
    moveToP(p, p.rvM.x + p.ox, p.rvM.y + p.oy, 5.5, dt, c0);
    return;
  }
  if ((R.ph === 'pick' || R.ph === 'aim') && p.x > 78) {
    let tg = null;
    let td = 22;
    for (const m of R.ms) {
      const d = hyp(m.x - p.x, m.y - p.y);
      if (d < td && !MO.pl.some((q) => q !== p && q.team === 1 && (q.rvM === m || q.prs === m))) {
        td = d;
        tg = m;
      }
    }
    if (tg) {
      p.prs = tg;
      moveToP(p, tg.x - 1.2, tg.y + (34 - tg.y) * 0.05, 3.4, dt, c0);
      p.faceDir = 1;
      return;
    }
  }
  moveToP(p, Math.min(p.x, 99) - (p.x > 86 ? 3 : 0), p.y, 2.2, dt, c0);
}

export function gk2RvMate(p, dt, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const R = MO.gk2.rv;
  const b = MO.ball;
  p.faceDir = -1;
  if (R.ph === 'fly' && p === R.tgt) {
    moveToP(p, R.lx, R.ly, 6.6, dt, c0);
    return;
  }
  if (R.ph === 'run' || (R.ph === 'end' && b.owner && b.owner.team === 0)) {
    if (b.owner === p) {
      moveToP(p, p.x - 8, p.y + (34 - p.y) * 0.2, 7, dt, c0);
      return;
    }
    moveToP(p, p.x - 6, p.y, R.cnt ? 5 : 2, dt, c0);
    return;
  }
  moveToP(p, p.x, p.y, 0, dt, c0);
}

export function gk2Best(sh) {
  const d = hyp(105 - sh.x, 34 - sh.y);
  const k = clamp(1.2 + d * 0.06, 1.2, 2.6);
  return { x: 105 - (k * (105 - sh.x)) / d, y: 34 - (k * (34 - sh.y)) / d };
}

export function gk2Cover(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const b = MO.ball;
  const me = gk2K(c0);
  const L = MO.gk2.Lp;
  const w = MO.gk2.big || MO.gk2.bigLock ? 1.1 + 0.35 * L : 0.75 + 0.5 * L;
  const f = (105 - b.x) / Math.max(0.5, me.x - b.x);
  const c1 = clamp(b.y + (me.y - w - b.y) * f, 30.34, 37.66);
  const c2 = clamp(b.y + (me.y + w - b.y) * f, 30.34, 37.66);
  return { c1, c2, l: c1 - 30.34, r: 37.66 - c2 };
}

export function gk2Target(sh, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const L = G.Lr;
  if (G.fk) {
    gk2FkTarget(sh, c0);
    return;
  }
  let ty;
  let side;
  if (G.pen) {
    side = pick([-1, -1, 0, 1, 1]);
    ty = side ? 34 + side * rr(1.5, 3.4) : rr(33.3, 34.7);
  } else {
    const c = gk2Cover(c0);
    const big = c.l >= c.r ? -1 : 1;
    const sd = rand() < gk2D(c0).smart ? big : -big;
    const gap = sd < 0 ? c.l : c.r;
    side = sd;
    ty =
      sd < 0
        ? 30.34 + Math.max(0.35, rr(0.25, 0.85) * Math.max(gap, 0.5))
        : 37.66 - Math.max(0.35, rr(0.25, 0.85) * Math.max(gap, 0.5));
  }
  const honest = rand() < clamp(0.5 + 0.45 * L + gk2D(c0).hon, 0.3, 0.97);
  G.side = side;
  G.ty = ty;
  G.tz = rand() < 0.35 ? rr(1.45, 2.25) : rr(0.15, 1.0);
  G.honest = honest;
  G.cue = honest ? side : pick([-1, 0, 1].filter((s) => s !== side));
  if (G.cr) G.tz = rr(0.2, 1.3);
}

export function gk2Shoot(p, reb, ctx) {
  const c0 = getCtx(ctx);
  const { MO, T } = c0;
  const G = MO.gk2;
  if (!G.pen && (reb || G.ty == null)) gk2Target(p, c0);
  G.done = 0;
  G.body = 0;
  G.dive = null;
  G.out = null;
  G.pd = null;
  c0.kickShot(
    p,
    G.ty + rr(-0.2, 0.2),
    G.tz,
    G.pen ? (0.92 * gk2D(c0).spd) / 0.86 : G.fk ? G.pow : G.cr ? 0.74 : gk2D(c0).spd,
    G.fk ? G.curl : 0
  );
  MO.contact = { type: 'save' };
  MO.aim = null;
  MO.shotAt = MO.t;
  const I = gkShotInfo(c0);
  const L = G.Lr;
  G.ar = { y: I.py, z: I.pz, on: I.on };
  const D = gk2D(c0);
  G.zone = {
    y: I.py + rn() * (0.25 + (1 - L) * 1.9) * D.noise,
    z: clamp(I.pz + rn() * (0.1 + (1 - L) * 0.6) * D.noise, 0.2, 2.3),
    r: (0.7 + (1 - L) * 2.1) * D.noise,
    at: MO.t + I.T * (0.3 * (1 - L) + (G.fk ? 0.05 * G.n : 0)),
  };
  c0.banner(T('bShot'), '', 0.8);
  c0.$('hint').textContent = T('g2Hint');
  c0.$('hint').classList.remove('hidden');
  c0.sfx('tick');
  c0.vib(20);
  gkXhInit(c0);
}

export function gk2Ts(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  return (
    (0.34 - 0.2 * (MO && MO.gk2 ? MO.gk2.Lr : gk2Lv())) *
    gk2D(c0).ts *
    ((MO && MO.lesSlow) || 1) *
    (MO && MO.gk2 && MO.gk2.xh && MO.gk2.xh.ph !== 'done' && !GWIN.GK2DRAG ? 0.55 : 1)
  );
}

export function gkjB(ctx) {
  const c0 = getCtx(ctx);
  const r = Math.min(58, c0.H * 0.16);
  return { x: c0.CVL + r + 30, y: c0.H - r - 26, r };
}

export function gkjOn(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO && MO.gk2;
  return !!(
    G &&
    !G.rv &&
    !G.ux &&
    !(G.fk && G.ph === 'wall') &&
    !MO.res &&
    !G.dive &&
    !G.slid &&
    !(G.fin && !G.ar) &&
    !(G.cr && MO.ball.cross && !MO.ball.owner && !G.ar) &&
    MO.ball.owner !== gk2K(c0)
  );
}

export function gkjOff(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO.gk2;
  const B = gkjB(c0);
  const J = G.js;
  if (!J) return { x: 0, y: 0, l: 0 };
  let dx = (J.x - B.x) / B.r;
  let dy = (J.y - B.y) / B.r;
  const l = hyp(dx, dy);
  if (l > 1) {
    dx /= l;
    dy /= l;
  }
  return { x: dx, y: dy, l: Math.min(1, l) };
}

export function gkjTick(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const J = G && G.js;
  if (!J || G.ar || MO.res || G.pen) return;
  const K = gk2K(c0);
  const o = gkjOff(c0);
  if (o.l < 0.22) {
    K.rush = null;
    return;
  }
  J.moved = 1;
  G.big = 0;
  const w = c0.vecToWorld(o.x, o.y);
  const wl = hyp(w.x, w.y) || 1;
  const st = 0.6 + 2.6 * o.l;
  let tx = K.x + (w.x / wl) * st;
  let ty = K.y + (w.y / wl) * st;
  {
    const d = hyp(105 - tx, 34 - ty);
    const k = d > 3.6 ? 3.6 / d : 1;
    tx = clamp(105 - (105 - tx) * k, 101.2, 104.4);
    ty = clamp(34 + (ty - 34) * k, 30.6, 37.4);
  }
  K.rush = { x: tx, y: ty };
  if (MO.gkLive) K.man = { bx: MO.ball.x, by: MO.ball.y };
}

export function gkCentral(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO && MO.gk2;
  if (!G || (G.xh && !GWIN.GK2DRAG) || !G.ar || !G.zone || MO.t < G.zone.at || G.dive) return false;
  const K = gk2K(c0);
  return Math.abs(G.zone.y - K.y) < 1.0 && G.zone.z < 1.7;
}

export function gkjSide(ctx) {
  const c0 = getCtx(ctx);
  return c0.P3(105, 37.66, 1).x >= c0.P3(105, 30.34, 1).x ? 1 : -1;
}

export function gkjGlove(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO.gk2;
  const o = gkjOff(c0);
  const L = G.Lr;
  const maxD = 2.2 + 1.8 * L;
  const maxZ = 1.7 + 0.8 * L;
  const y = 34 + o.x * 4.4 * gkjSide(c0);
  const z = clamp(1.0 - o.y * 1.7, 0, 2.6);
  return { y: 34 + clamp(y - 34, -maxD, maxD), z: clamp(z, 0, maxZ), short: Math.abs(y - 34) > maxD || z > maxZ };
}

export function gkjDown(p, ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO.gk2;
  const B = gkjB(c0);
  if (hyp(p.x - B.x, p.y - B.y) > B.r * 1.7) return false;
  G.js = { x: p.x, y: p.y, ox: p.x, oy: p.y, t: Date.now(), moved: 0 };
  if (G.ar) G.pd = { x: B.x, y: B.y, t: Date.now(), js: 1 };
  return true;
}

export function gkXhOn(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO && c0.MO.gk2;
  return !!(G && G.xh && !GWIN.GK2DRAG);
}

export function gkXhInit(ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, META, T } = c0;
  const G = MO && MO.gk2;
  if (!G || GWIN.GK2DRAG || !G.ar || G.bigLock || G.beat) return;
  if (G.js) {
    G.js.ox = G.js.x;
    G.js.oy = G.js.y;
    G.js.t = Date.now();
  }
  G.pd = null;
  const b = MO.ball;
  {
    const K = gk2K(c0);
    if (
      G.ar.on &&
      !G.pen &&
      !c0.lesGkM() &&
      !gkRebNow(c0) &&
      Math.abs(G.ar.y - K.y) < 0.62 + 0.12 * G.Lp &&
      G.ar.z < 1.75
    ) {
      G.xh = { ph: 'done', res: 'save', auto: 1, t0: MO.t, col: 'g' };
      if (G.zone) G.zone.at = 1e9;
      K.rush = null;
      return;
    }
  }
  if ((META.gkaimTut || 0) < 2 && !MO.trial && !(M && M.comp === 'demo')) {
    META.gkaimTut = 2;
    c0.saveMeta();
    c0.openDeck({
      pause: true,
      closable: false,
      cards: [
        {
          art: 'how',
          cls: 'how',
          title: '🧤 ' + T('gkAimTutT'),
          text: c0.esc(T('gkAimTutD')) + '<br><br><b>' + c0.esc(T('gkAimTut2')) + '</b>',
          raw: true,
          btns: [{ l: T('cont'), cls: 'hot', fn: () => 'silent' }],
        },
      ],
    });
  }
  G.xh = {
    ph: 'side',
    t0: MO.t,
    d: hyp(105 - b.x, 34 - b.y),
    side: null,
    u: 0.5,
    v: 0.5,
    ang: rand() * 6.28,
    nc: 0.3,
    res: null,
    col: 'r',
  };
  if (G.zone) G.zone.at = 1e9;
}

export function gkXhRect(i) {
  const Y = [30.34, 32.78, 35.22, 37.66];
  const c = i % 3;
  const hi = i >= 3;
  return { y0: Y[c], y1: Y[c + 1], z0: hi ? 1.22 : 0.05, z1: hi ? 2.35 : 1.22 };
}

export function gkXhBall(ctx) {
  const c0 = getCtx(ctx);
  const G = c0.MO.gk2;
  if (!G.ar || !G.ar.on) return -1;
  return (G.ar.y < 32.78 ? 0 : G.ar.y < 35.22 ? 1 : 2) + (G.ar.z >= 1.22 ? 3 : 0);
}

export function gkXhPick(o, ctx) {
  const c0 = getCtx(ctx);
  const yv = o.x * gkjSide(c0);
  const col = o.l < 0.32 || Math.abs(o.x) < 0.38 * Math.max(o.l, 0.01) ? 1 : yv < 0 ? 0 : 2;
  const row = o.l >= 0.32 && o.y < -0.3 * o.l ? 1 : 0;
  gkXhPickI(col + 3 * row, c0);
}

export function gkXhCells(ctx) {
  const c0 = getCtx(ctx);
  const o = [];
  for (let i = 0; i < 6; i++) {
    const r = gkXhRect(i);
    const q = c0.P3(105, (r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2);
    o.push({ i, x: q.x, y: q.y });
  }
  return o;
}

export function gkXhCellAt(p, ctx) {
  let b = null;
  let bd = 1e9;
  for (const c of gkXhCells(ctx)) {
    const d = hyp(p.x - c.x, p.y - c.y);
    if (d < bd) {
      bd = d;
      b = c;
    }
  }
  return b ? b.i : 1;
}

export function gkXhPickI(i, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const x = G.xh;
  if (!x || x.ph !== 'side' || !G.ar) return;
  x.side = i;
  const bi = gkXhBall(c0);
  const K = gk2K(c0);
  const r = gkXhRect(i);
  c0.sfx('whoosh');
  c0.vib(12);
  if (bi !== i) {
    x.res = 'side';
    x.ph = 'done';
    gkXhDive((r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2, c0);
    return;
  }
  x.ph = 'aim';
  x.u = 0.5;
  x.v = 0.5;
  const c = (r.y0 + r.y1) / 2;
  K.rush = { x: K.x, y: K.y + clamp(c - K.y, -0.9, 0.9) };
}

export function gkXhDive(ty, tz, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const K = gk2K(c0);
  const b = MO.ball;
  const eta = b.shot && b.vx > 0.5 ? (104 - b.x) / b.vx : 0.32;
  G.dive = { ty, tz, kind: 'dive' };
  K.rush = null;
  K.vx = K.vy = 0;
  K.dv = {
    t0: MO.t,
    sy: K.y,
    sx: K.x,
    ty,
    tz,
    dir: Math.sign(ty - K.y) || 1,
    dur: clamp(eta - 0.02, 0.08, 0.32),
  };
  MO.contact = null;
}

export function gkXhRad(ctx) {
  const c0 = getCtx(ctx);
  const { MO, S } = c0;
  const G = MO.gk2;
  const dv = clamp(S && S.diff != null ? S.diff : 1, 0, 3);
  const g = (0.24 + 0.24 * G.Lc) * [1.35, 1.12, 0.95, 0.82][dv];
  return { g, o: g * 2 };
}

export function gkXhPos(ctx) {
  const c0 = getCtx(ctx);
  const x = c0.MO.gk2.xh;
  const r = gkXhRect(x.side);
  return x.py != null ? { y: x.py, z: x.pz } : { y: (r.y0 + r.y1) / 2, z: (r.z0 + r.z1) / 2 };
}

export function gkXhTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const { MO, S } = c0;
  const G = MO.gk2;
  const x = G && G.xh;
  if (!x || x.ph !== 'aim' || GWIN.GK2DRAG) return;
  if (!G.ar || G.done || MO.res) {
    x.ph = 'done';
    return;
  }
  const dv = clamp(S && S.diff != null ? S.diff : 1, 0, 3);
  const L = G.Lr;
  const sp = (0.8 + 0.5 * (1 - L)) * [0.8, 0.95, 1.15, 1.35][dv];
  x.tt = (x.tt || rr(0.6, 1.4)) + rdt * sp;
  x.nc -= rdt;
  if (x.nc <= 0) {
    x.nc = rr(0.6, 1.6) / ((0.5 + 0.8 * (1 - L)) * [0.6, 0.85, 1.15, 1.45][dv]);
    x.ph2 = (x.ph2 || 0) + rr(-1.6, 1.6);
  }
  const rg = gkXhRect(x.side);
  const A = 0.95;
  const r = A * Math.abs(Math.sin(x.tt * 2.2));
  const a = x.tt * 1.3 + (x.ph2 || 0);
  x.py = clamp(G.ar.y + Math.cos(a) * r, rg.y0, rg.y1);
  x.pz = clamp(G.ar.z + Math.sin(a) * r * 0.8, rg.z0, rg.z1);
  const d = hyp(x.py - G.ar.y, (x.pz - G.ar.z) * 1.15);
  const R2 = gkXhRad(c0);
  x.col = d < R2.g ? 'g' : d < R2.o ? 'o' : 'r';
}

export function gkXhTap(ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const x = G.xh;
  if (!x || x.ph !== 'aim' || !G.ar) return;
  const P = gkXhPos(c0);
  x.ph = 'done';
  if (x.col === 'g') {
    x.res = 'save';
    gkXhDive(G.ar.y, G.ar.z, c0);
  } else if (x.col === 'o') {
    if (rand() < 0.5 || (c0.lesGkM() === 'col' && !gkRebNow(c0))) {
      x.res = 'save';
      x.parry = 1;
      gkXhDive(G.ar.y, G.ar.z, c0);
    } else {
      x.res = 'edge';
      let dy = P.y - G.ar.y;
      let dz = P.z - G.ar.z;
      const d = hyp(dy, dz);
      if (d < 0.7) {
        const K = gk2K(c0);
        const sg = Math.sign(G.ar.y - K.y) || 1;
        if (d < 0.05) {
          dy = -sg;
          dz = 0;
        }
        const f = 0.7 / (hyp(dy, dz) || 1);
        dy *= f;
        dz *= f;
      }
      gkXhDive(G.ar.y + dy, clamp(G.ar.z + dz, 0.1, 2.3), c0);
    }
  } else {
    x.res = 'miss';
    gkXhDive(P.y, P.z, c0);
  }
  c0.sfx('whoosh');
  c0.vib(15);
}

export function gkAutoDive(ctx) {
  const c0 = getCtx(ctx);
  if (gkXhOn(c0)) return;
  const MO = c0.MO;
  const G = MO && MO.gk2;
  const b = MO && MO.ball;
  if (!G || !G.ar || G.dive || !b || !b.shot) return;
  const eta = b.vx > 0.5 ? (104 - b.x) / b.vx : 9;
  if (eta > 0.24) return;
  if (!(G.pd || G.js)) {
    if (!G.zone) return;
    const shown = (MO.t - G.zone.at) / Math.max(0.05, gk2Ts(c0));
    if (MO.t >= G.zone.at && shown > 0.8) return;
    const K = gk2K(c0);
    const Z = G.zone;
    const ty = K.y + clamp(Z.y - K.y, -1.3, 1.3);
    const tz = clamp(Z.z, 0.2, 1.9);
    G.dive = { ty, tz, kind: 'tap' };
    K.rush = null;
    K.vx = K.vy = 0;
    K.dv = { t0: MO.t, sy: K.y, sx: K.x, ty, tz, dir: Math.sign(ty - K.y) || 1 };
    MO.contact = null;
    c0.sfx('whoosh');
    return;
  }
  if (G.js) gkjUp(1, c0);
  else if (G.pd) {
    const d = G.pd;
    const px = G.px != null ? G.px : d.x;
    const py = G.py != null ? G.py : d.y;
    if (hyp(px - d.x, py - d.y) < 14) d.t = Date.now();
    gk2Up({ x: px, y: py }, c0);
  }
}

export function gkjOffO(J, ctx) {
  const B = gkjB(ctx);
  const dx = (J.x - (J.ox != null ? J.ox : B.x)) / B.r;
  const dy = (J.y - (J.oy != null ? J.oy : B.y)) / B.r;
  const l = hyp(dx, dy);
  return { x: dx, y: dy, l: Math.min(1, l) };
}

export function gkjOff0(J, ctx) {
  const B = gkjB(ctx);
  const dx = (J.x - B.x) / B.r;
  const dy = (J.y - B.y) / B.r;
  const l = hyp(dx, dy);
  return { x: dx, y: dy, l: Math.min(1, l) };
}

export function gkjUp(auto, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  const J = G.js;
  if (gkXhOn(c0) && G.ar) {
    G.js = null;
    G.pd = null;
    if (G.xh.ph === 'side') {
      const m = gkjOffO(J, c0);
      gkXhPick(m.l > 0.25 ? m : gkjOff0(J, c0), c0);
    }
    return;
  }
  G.js = null;
  const K = gk2K(c0);
  const o = gkjOff0(J, c0);
  const quick = auto || Date.now() - J.t < 260;
  if (G.ar && !G.dive) {
    G.pd = null;
    let ty;
    let tz;
    let kind;
    if (o.l < 0.25) {
      if (quick) {
        kind = 'tap';
        const Z = G.zone;
        ty = Z ? K.y + clamp(Z.y - K.y, -1.3, 1.3) : K.y;
        tz = Z ? clamp(Z.z, 0.2, 1.9) : 0.9;
      } else {
        kind = 'stand';
        ty = K.y;
        tz = 1.0;
      }
    } else {
      const s = G.js;
      G.js = J;
      const gl = gkjGlove(c0);
      G.js = s;
      G.short = gl.short;
      ty = gl.y;
      tz = gl.z;
      kind = 'dive';
    }
    G.dive = { ty, tz, kind };
    K.rush = null;
    K.vx = K.vy = 0;
    if (kind !== 'stand') K.dv = { t0: MO.t, sy: K.y, sx: K.x, ty, tz, dir: Math.sign(ty - K.y) || 1 };
    MO.contact = null;
    c0.sfx('whoosh');
    c0.vib(15);
    return;
  }
  K.rush = null;
}

export function drawGkJoy(ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, g, TT, emo } = c0;
  if (!MO || !MO.gk2 || (MO.ai && !MO.gkLive) || (M && M.comp === 'demo') || GWIN.GK2DRAG) return;
  if (gkXhOn(c0) && MO.gk2.ar && MO.gk2.xh.ph !== 'done') return;
  if (!gkjOn(c0) && !MO.gk2.js) return;
  const G = MO.gk2;
  const B = gkjB(c0);
  const o = gkjOff(c0);
  const shot = !!G.ar;
  g.save();
  g.globalAlpha = G.js ? 0.95 : shot ? 0.8 : 0.55;
  g.fillStyle = 'rgba(10,16,34,0.6)';
  g.beginPath();
  g.arc(B.x, B.y, B.r, 0, 7);
  g.fill();
  g.strokeStyle = shot ? '#ffd23a' : 'rgba(255,255,255,0.8)';
  g.lineWidth = shot ? 3 : 2;
  g.stroke();
  if (shot && gkXhOn(c0)) {
    const x = G.xh;
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 2;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(B.x + s * B.r * 0.32, B.y - B.r * 0.94);
      g.lineTo(B.x + s * B.r * 0.32, B.y + B.r * 0.94);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(B.x - B.r * 0.94, B.y);
    g.lineTo(B.x + B.r * 0.94, B.y);
    g.stroke();
    if (x.side != null) {
      const sx = ((x.side % 3) - 1) * gkjSide(c0);
      const hi = x.side >= 3;
      g.save();
      g.beginPath();
      g.arc(B.x, B.y, B.r - 2, 0, 7);
      g.clip();
      g.fillStyle = 'rgba(255,210,58,0.45)';
      g.fillRect(
        B.x + (sx < 0 ? -B.r : sx > 0 ? B.r * 0.32 : -B.r * 0.32),
        hi ? B.y - B.r : B.y,
        sx === 0 ? B.r * 0.64 : B.r * 0.68,
        B.r
      );
      g.restore();
    }
    g.fillStyle = '#fff';
    g.font = 'bold 18px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [dx, dy, s] of [
      [-0.66, -0.5, '↖'],
      [0, -0.62, '↑'],
      [0.66, -0.5, '↗'],
      [-0.66, 0.5, '↙'],
      [0, 0.62, '↓'],
      [0.66, 0.5, '↘'],
    ]) {
      g.fillText(s, B.x + dx * B.r, B.y + dy * B.r);
    }
  } else if (shot) {
    const gw = B.r * 1.5;
    const gh = B.r * 0.62;
    const gx = B.x - gw / 2;
    const gy = B.y - gh * 0.75;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(gx, gy + gh);
    g.lineTo(gx, gy);
    g.lineTo(gx + gw, gy);
    g.lineTo(gx + gw, gy + gh);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(B.x - B.r * 0.9, gy + gh);
    g.lineTo(B.x + B.r * 0.9, gy + gh);
    g.stroke();
  } else {
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const ax = B.x + Math.cos(a) * B.r * 0.78;
      const ay = B.y + Math.sin(a) * B.r * 0.78;
      g.beginPath();
      g.moveTo(ax + Math.cos(a) * 7, ay + Math.sin(a) * 7);
      g.lineTo(ax + Math.cos(a + 2.3) * 6, ay + Math.sin(a + 2.3) * 6);
      g.lineTo(ax + Math.cos(a - 2.3) * 6, ay + Math.sin(a - 2.3) * 6);
      g.closePath();
      g.fill();
    }
  }
  const kx = B.x + o.x * B.r;
  const ky = B.y + o.y * B.r;
  if (shot && !G.js && gkCentral(c0)) {
    const r = B.r * (0.42 + 0.08 * Math.sin(TT * 14));
    g.strokeStyle = '#3ddc4a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(B.x, B.y, r, 0, 7);
    g.stroke();
  }
  if (shot) {
    const gl = G.js ? gkjGlove(c0) : null;
    emo(kx, ky, Math.max(26, B.r * 0.6), '🧤');
    if (gl && gl.short) {
      g.strokeStyle = 'rgba(255,90,90,0.95)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(kx, ky, B.r * 0.36, 0, 7);
      g.stroke();
    }
  } else {
    g.fillStyle = G.big ? '#ffd23a' : '#ffffff';
    g.beginPath();
    g.arc(kx, ky, B.r * 0.34, 0, 7);
    g.fill();
    g.strokeStyle = '#0a1022';
    g.lineWidth = 2;
    g.stroke();
  }
  g.restore();
}

export function gk2Glove(ctx) {
  const c0 = getCtx(ctx);
  const { MO, P3, cam, CX, CY } = c0;
  const G = MO.gk2;
  const K = gk2K(c0);
  const d = G.pd;
  if (!d) return null;
  if (d.js && G.js) return gkjGlove(c0);
  const s = P3(105, clamp(K.y, 30.6, 37.4), 1.0);
  const gx = s.x + ((G.px != null ? G.px : d.x) - d.x) * GK2G;
  const gy = s.y + ((G.py != null ? G.py : d.y) - d.y) * GK2G;
  const S2 = cam.S;
  const dX = 105 - cam.x;
  const y = cam.y + (gx - CX) / S2 - dX;
  const z = (CY + (y - cam.y - dX) * 0.5 * S2 - gy) / S2;
  const L = G.Lr;
  const maxD = 2.2 + 1.8 * L;
  const maxZ = 1.7 + 0.8 * L;
  return { y: 34 + clamp(y - 34, -maxD, maxD), z: clamp(z, 0, maxZ), short: Math.abs(y - 34) > maxD || z > maxZ };
}

export function gk2Down(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  if (G && G.ux) {
    if (!MO.res) uxTap(c0);
    return true;
  }
  if (G && G.rv && !MO.res) {
    if (G.rv.ph === 'pick' || G.rv.ph === 'aim') gk2RvTap(p, c0);
    return true;
  }
  if (!G || G.dive || MO.res) return false;
  if (G.fk && G.ph === 'wall') {
    for (const B of gk2FkBtns(c0)) {
      if (p.x >= B.x && p.x <= B.x + B.w && p.y >= B.y && p.y <= B.y + B.h) {
        gk2FkBtn(B.k, c0);
        return true;
      }
    }
    const g0 = c0.toGround(p.x, p.y);
    G.wd = { gx: g0.x, gy: g0.y, wo: G.wo };
    return true;
  }
  if (G.cr && MO.ball.cross && !MO.ball.owner && !G.ar) {
    if (!G.claim) gk2Claim(c0);
    return true;
  }
  if (gkXhOn(c0) && G.ar) {
    const x = G.xh;
    if (x.ph === 'aim') {
      gkXhTap(c0);
      return true;
    }
    if (x.ph === 'side') {
      if (c0.lesGkM() === 'aim') return true;
      G.js = null;
      G.pd = null;
      gkXhPickI(gkXhCellAt(p, c0), c0);
      return true;
    }
    return true;
  }
  if (!GWIN.GK2DRAG && gkjOn(c0) && gkjDown(p, c0)) return true;
  if (!G.ar && !G.pen) {
    if (GWIN.GK2DRAG) {
      G.mv = 1;
      gk2Move(p, c0);
    }
    return true;
  }
  G.pd = { x: p.x, y: p.y, t: Date.now(), out: !GWIN.GK2DRAG };
  G.px = p.x;
  G.py = p.y;
  return true;
}

export function gk2Move(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const g2 = c0.toGround(p.x, p.y);
  const lim = 3.6;
  const d = hyp(105 - g2.x, 34 - g2.y);
  const k = d > lim ? lim / d : 1;
  const K = gk2K(c0);
  K.rush = { x: clamp(105 - (105 - g2.x) * k, 101.2, 104.4), y: clamp(34 + (g2.y - 34) * k, 30.6, 37.4) };
  if (MO.gkLive) K.man = { bx: MO.ball.x, by: MO.ball.y };
}

export function gk2Up(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const G = MO.gk2;
  if (G && G.wd) {
    G.wd = null;
    return true;
  }
  if (G && G.js) {
    gkjUp(0, c0);
    return true;
  }
  if (G && G.mv) {
    G.mv = 0;
    return true;
  }
  if (!G || !G.pd || G.dive || MO.res) return false;
  const d = G.pd;
  G.pd = null;
  if (!G.ar) return true;
  const me = gk2K(c0);
  const mv = hyp(p.x - d.x, p.y - d.y);
  let ty;
  let tz;
  let kind;
  if (d.out && (mv >= 14 || Date.now() - d.t > 380)) return true;
  if (mv < 14) {
    if (Date.now() - d.t > 380) {
      kind = 'stand';
      ty = me.y;
      tz = 1.0;
    } else {
      kind = 'tap';
      const Z = G.zone;
      ty = Z ? me.y + clamp(Z.y - me.y, -1.3, 1.3) : me.y;
      tz = Z ? clamp(Z.z, 0.2, 1.9) : 0.9;
    }
  } else {
    kind = 'dive';
    G.pd = d;
    G.px = p.x;
    G.py = p.y;
    const gl = gk2Glove(c0);
    G.pd = null;
    G.short = gl.short;
    ty = gl.y;
    tz = gl.z;
  }
  G.dive = { ty, tz, kind };
  me.rush = null;
  me.vx = me.vy = 0;
  if (kind !== 'stand') me.dv = { t0: MO.t, sy: me.y, sx: me.x, ty, tz, dir: Math.sign(ty - me.y) || 1 };
  MO.contact = null;
  c0.sfx('whoosh');
  c0.vib(15);
  return true;
}

export function gk2Resolve(b, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, T } = c0;
  const G = MO.gk2;
  if (MO.gkLive && !G.ar) return false;
  G.done = 1;
  const on = G.ar && G.ar.on != null ? !!G.ar.on : Math.abs(b.y - 34) < 3.66 && b.z < 2.44;
  if (!on) {
    c0.banner('😮 ' + T('g2Out'), '', 1.4);
    return false;
  }
  if (G.crOut) return false;
  if (G.beat) {
    c0.banner(T(G.beat), '', 1.6);
    return false;
  }
  if (gkXhOn(c0)) {
    const x = G.xh;
    if (x.res === 'save') {
      return gk2Apply(
        b,
        gkLesOut(c0) ||
          (x.parry || (GWIN.GK_REBF && !gkRebNow(c0))
            ? 'parry'
            : rand() < clamp(0.35 + 0.5 * G.Lc, 0.2, 0.92)
              ? 'catch'
              : 'parry'),
        103.9,
        c0
      );
    }
    c0.banner(
      (x.res === 'side' ? '↔️ ' : '') +
        T(x.res === 'side' ? 'gxSide' : x.res === 'edge' ? 'gxEdge' : x.res === 'miss' ? 'gxMiss' : 'g2Late'),
      x.res === 'edge' ? T('gxEdge2') : '',
      x.res === 'edge' ? 2.4 : 1.6
    );
    return false;
  }
  {
    const K = gk2K(c0);
    if (on && !G.crOut && Math.abs(b.y - K.y) < 1.1 && b.z < 1.5 && M && M.comp !== 'train') MO.pap = 1;
  }
  if (!G.dive) {
    c0.banner(T(G.bigLock ? 'g1Back' : 'g2Late'), '', 1.6);
    return false;
  }
  const L = G.Lr;
  const v = G.dive;
  const d = hyp(b.y - v.ty, (b.z - v.tz) * 1.15);
  const st = v.kind === 'stand' || v.kind === 'tap';
  const rd = gk2D(c0).rad;
  const cR = ((st ? 0.6 : 0.42) + 0.3 * L) * rd;
  const pR = ((st ? 0.8 : 0.9) + 0.3 * L) * rd;
  const edge = Math.abs(b.y - 34) > 2.6 || b.z > 1.7;
  const out = d < cR ? (rand() < 0.5 + 0.45 * G.Lc ? 'catch' : 'parry') : d < pR ? 'parry' : d < pR + 0.4 && edge ? 'tip' : null;
  G.out = out;
  if (!out) {
    const ws = Math.sign(v.ty - 34);
    const bs = Math.sign(b.y - 34);
    c0.banner(T(Math.abs(b.y - 34) > 1 && ws && ws !== bs ? 'g2Wrong' : Math.abs(b.y - v.ty) < 1.1 ? 'g2Height' : 'g2Short'), '', 1.6);
    return false;
  }
  return gk2Apply(b, out, 103.9, c0);
}

export function gk2Apply(b, out, bx, ctx) {
  const c0 = getCtx(ctx);
  const { MO, T, VIBM } = c0;
  const G = MO.gk2;
  G.done = 1;
  G.out = out;
  b.x = bx;
  b.shot = false;
  b.kicker = null;
  b.ca = 0;
  b.cax = 0;
  b.chk = new Set();
  c0.IMP = { x: b.x, y: b.y, z: b.z, t: 0.3 };
  if (out === 'catch') {
    gkHold(b, gk2K(c0), c0);
    c0.banner('🧤 ' + T('g2Catch'), '', 1.4);
  } else if (out === 'parry') {
    MO.parT = MO.t;
    b.vx = -rr(4, 8);
    b.vy = (rand() < 0.5 ? -1 : 1) * rr(3.5, 8);
    b.vz = rr(0.6, 1.6);
    if (MO.gkLive) {
      MO.lreb = MO.t;
      G.ar = null;
      G.dive = null;
      MO.contact = null;
      MO.held = 0;
      c0.banner('🖐️ ' + T('g2Reb'), '', 1.2);
      c0.sfx('save');
      c0.vib(VIBM.save);
      return true;
    }
    if (
      !G.pen &&
      !MO.reb &&
      MO.pl.some((q) => q.team === 1 && q.role === 'def') &&
      (gkInLes(c0) ? c0.lesGkM() === 'col' : rand() < gk2D(c0).reb)
    ) {
      if (gkInLes(c0)) {
        const tx = 93;
        const ty = 34 + (b.y < 34 ? -2.5 : 2.5);
        const T2 = 0.9;
        b.vx = (tx - b.x) / T2;
        b.vy = (ty - b.y) / T2;
        b.vz = 1.2;
      }
      MO.reb = 1;
      MO.rebT = MO.t + 0.2;
      MO.rebP = null;
      G.dive = null;
      G.ar = null;
      G.xh = null;
      G.js = null;
      G.pd = null;
      c0.banner('🖐️ ' + T('g2Reb'), '', 1.2);
      c0.sfx('save');
      return true;
    }
    c0.banner('🖐️ ' + T('g2Parry'), '', 1.4);
  } else {
    b.vx = -rr(1, 2);
    b.vy = (b.y < 34 ? -1 : 1) * rr(4, 6);
    b.vz = rr(2, 3);
    c0.banner('☝️ ' + T('g2Tip'), '', 1.4);
  }
  c0.sfx('save');
  c0.vib(VIBM.save);
  c0.endMo('gksave', 1.4);
  return true;
}

export function drawGk2(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, P3, cam, TT, T, emo } = c0;
  const G = MO.gk2;
  if (!G) return;
  const sh = MO.pl.find((q) => q.shooter);
  if (sh && MO.ball.owner === sh && sh.hold > sh.holdT - 0.7) {
    if (!G.pen && G.ty == null) gk2Target(sh, c0);
    const q = P3(sh.x + 0.5, sh.y + 0.35, 0);
    const e = P3(sh.x + 1.3, sh.y + 0.35 + G.cue * 0.9, 0);
    const a = (0.35 + 0.65 * G.Lr) * (0.6 + 0.4 * Math.sin(TT * 10));
    g.save();
    g.globalAlpha = a;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(q.x, q.y);
    g.lineTo(e.x, e.y);
    g.stroke();
    g.fillStyle = '#ffd23a';
    g.beginPath();
    g.arc(e.x, e.y, 4, 0, 7);
    g.fill();
    g.restore();
  }
  if (G.fk && G.ph === 'wall') {
    g.save();
    const ws = MO.pl.filter((q) => q.wall);
    if (ws.length) {
      const a = P3(ws[0].x, ws[0].y, 0);
      const z = P3(ws[ws.length - 1].x, ws[ws.length - 1].y, 0);
      const mx = (a.x + z.x) / 2;
      const my = (a.y + z.y) / 2;
      const rx = Math.max(26, hyp(z.x - a.x, z.y - a.y) / 2 + 16);
      const ang = Math.atan2(z.y - a.y, z.x - a.x);
      const pu = 0.6 + 0.4 * Math.sin(TT * 6);
      g.globalAlpha = pu;
      g.strokeStyle = '#ffd23a';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(mx, my, rx, rx * 0.32, ang, 0, 7);
      g.stroke();
      g.fillStyle = '#ffd23a';
      for (const s of [-1, 1]) {
        const ex = mx + Math.cos(ang) * s * (rx + 12);
        const ey = my + Math.sin(ang) * s * (rx + 12);
        const c2 = Math.cos(ang) * s;
        const s2 = Math.sin(ang) * s;
        g.beginPath();
        g.moveTo(ex + c2 * 10, ey + s2 * 10);
        g.lineTo(ex - s2 * 7, ey + c2 * 7);
        g.lineTo(ex + s2 * 7, ey - c2 * 7);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }
  if (G.rv && G.rv.ph === 'aim') {
    const Rv = G.rv;
    const m = Rv.tgt;
    const q0 = P3(m.x, m.y, 0);
    const q = P3(Rv.cx, Rv.cy, 0);
    const c = Rv.col === 'g' ? '#3ddc4a' : Rv.col === 'o' ? '#ff9f1a' : '#ff3b3b';
    const r2 = Math.max(15, q.s * 1.3);
    g.save();
    g.strokeStyle = '#ffd23a';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(q0.x, q0.y, Math.max(14, q0.s * 1.5), Math.max(7, q0.s * 0.75), 0, 0, 7);
    g.stroke();
    g.strokeStyle = '#0a1022';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(q.x, q.y, r2, 0, 7);
    g.stroke();
    g.strokeStyle = c;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(q.x, q.y, r2, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(q.x - r2 * 1.5, q.y);
    g.lineTo(q.x - r2 * 0.5, q.y);
    g.moveTo(q.x + r2 * 0.5, q.y);
    g.lineTo(q.x + r2 * 1.5, q.y);
    g.moveTo(q.x, q.y - r2 * 1.5);
    g.lineTo(q.x, q.y - r2 * 0.5);
    g.moveTo(q.x, q.y + r2 * 0.5);
    g.lineTo(q.x, q.y + r2 * 1.5);
    g.stroke();
    g.restore();
  }
  if (G.rv && G.rv.ph === 'pick') {
    for (const m of G.rv.ms) {
      const q = P3(m.x, m.y, 0);
      const fr = gk2RvFree(m, c0);
      const go = fr && gk2RvFar(m);
      g.save();
      g.strokeStyle = go ? '#3ddc4a' : fr ? '#ffffff' : '#ff6b6b';
      g.lineWidth = go ? 4 : fr ? 3 : 2.5;
      g.beginPath();
      g.ellipse(q.x, q.y, Math.max(14, q.s * (1.5 + 0.15 * Math.sin(TT * 8))), Math.max(7, q.s * 0.75), 0, 0, 7);
      g.stroke();
      g.restore();
    }
  }
  if (!G.rv && !G.pen && !G.ar && !G.ux && MO.ball.owner && (!G.live || MO.ball.x > 72)) {
    if (!(G.fk && G.ph === 'wall') && !G.cr && !G.duel && c0.$('hint').textContent !== T('g2Pos')) {
      c0.$('hint').textContent = T('g2Pos');
      c0.$('hint').classList.remove('hidden');
    }
    const c = gk2Cover(c0);
    const a = 0.5 + 0.15 * Math.sin(TT * 6);
    for (const [y0, y1] of [
      [30.34, c.c1],
      [c.c2, 37.66],
    ]) {
      if (y1 - y0 < 0.05) continue;
      g.fillStyle = 'rgba(255,236,120,' + a + ')';
      g.beginPath();
      for (const [y, z] of [
        [y0, 0],
        [y1, 0],
        [y1, 2.44],
        [y0, 2.44],
      ]) {
        const q = P3(105, y, z);
        g.lineTo(q.x, q.y);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 2;
      g.stroke();
    }
  }
  if (G.cr && MO.ball.cross && !MO.ball.owner && !G.claim && !MO.res) {
    const b = MO.ball;
    const q = P3(b.x, b.y, b.z);
    const go = G.inR && Math.abs(MO.t - G.apexT) <= gk2CrWin(c0);
    const r = Math.max(16, cam.S * 1.3) + (go ? 3 * Math.sin(TT * 14) : 0);
    g.save();
    g.strokeStyle = go ? '#3ddc4a' : G.inR ? '#ffd23a' : 'rgba(255,255,255,0.6)';
    g.lineWidth = go ? 5 : 3;
    g.beginPath();
    g.arc(q.x, q.y, r, 0, 7);
    g.stroke();
    g.restore();
  }
  if (gkCentral(c0)) {
    const K = gk2K(c0);
    const q = P3(K.x, K.y, 0);
    g.save();
    g.strokeStyle = '#3ddc4a';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(q.x, q.y, q.s * (1.3 + 0.15 * Math.sin(TT * 14)), q.s * 0.65, 0, 0, 7);
    g.stroke();
    g.restore();
  }
  if (gkXhOn(c0) && G.ar && !G.done && !MO.res) {
    const x = G.xh;
    const bp = P3(105, G.ar.y, G.ar.z);
    const s = Math.max(8, cam.S * 0.45);
    g.save();
    {
      const a = P3(105, 30.34, 1.22);
      const c = P3(105, 37.66, 1.22);
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(c.x, c.y);
      g.stroke();
      g.setLineDash([]);
    }
    for (const yy of [32.78, 35.22]) {
      const a = P3(105, yy, 0);
      const c = P3(105, yy, 2.44);
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(c.x, c.y);
      g.stroke();
      g.setLineDash([]);
    }
    if (x.ph === 'side') {
      const pu = 0.07 + 0.06 * (0.5 + 0.5 * Math.sin(TT * 7));
      g.fillStyle = 'rgba(255,255,255,' + pu.toFixed(3) + ')';
      for (let i = 0; i < 6; i++) {
        const r = gkXhRect(i);
        const m = 0.12;
        g.beginPath();
        for (const [y, z] of [
          [r.y0 + m, r.z0 + m],
          [r.y1 - m, r.z0 + m],
          [r.y1 - m, r.z1 - m],
          [r.y0 + m, r.z1 - m],
        ]) {
          const q = P3(105, y, z);
          g.lineTo(q.x, q.y);
        }
        g.closePath();
        g.fill();
      }
    }
    if (x.side != null && x.ph === 'aim') {
      const r = gkXhRect(x.side);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.beginPath();
      for (const [y, z] of [
        [r.y0, r.z0],
        [r.y1, r.z0],
        [r.y1, r.z1],
        [r.y0, r.z1],
      ]) {
        const q = P3(105, y, z);
        g.lineTo(q.x, q.y);
      }
      g.closePath();
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.strokeStyle = '#0a1022';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(bp.x, bp.y, s * 0.55, 0, 7);
    g.stroke();
    g.fill();
    g.fillStyle = '#0a1022';
    g.beginPath();
    g.arc(bp.x, bp.y, s * 0.18, 0, 7);
    g.fill();
    if (x.ph === 'aim') {
      const P = gkXhPos(c0);
      const q = P3(105, P.y, P.z);
      const c = x.col === 'g' ? '#3ddc4a' : x.col === 'o' ? '#ff9f1a' : '#ff3b3b';
      const r2 = s * 1.25;
      g.strokeStyle = '#0a1022';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(q.x, q.y, r2, 0, 7);
      g.stroke();
      g.strokeStyle = c;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(q.x, q.y, r2, 0, 7);
      g.stroke();
      g.beginPath();
      g.moveTo(q.x - r2 * 1.5, q.y);
      g.lineTo(q.x - r2 * 0.5, q.y);
      g.moveTo(q.x + r2 * 0.5, q.y);
      g.lineTo(q.x + r2 * 1.5, q.y);
      g.moveTo(q.x, q.y - r2 * 1.5);
      g.lineTo(q.x, q.y - r2 * 0.5);
      g.moveTo(q.x, q.y + r2 * 0.5);
      g.lineTo(q.x, q.y + r2 * 1.5);
      g.stroke();
    }
    g.restore();
  }
  if (G.zone && MO.t >= G.zone.at && !G.done && !gkXhOn(c0)) {
    const Z = G.zone;
    const c = P3(105, Z.y, Z.z);
    const r = Math.max(10, Z.r * cam.S * 0.9);
    const rg = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
    rg.addColorStop(0, 'rgba(255,230,120,0.75)');
    rg.addColorStop(0.55, 'rgba(255,230,120,0.35)');
    rg.addColorStop(1, 'rgba(255,230,120,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(c.x, c.y, r, 0, 7);
    g.fill();
  }
  if (G.pd && !G.dive) {
    const gl = gk2Glove(c0);
    const K = gk2K(c0);
    if (
      gl &&
      (G.pd.js ? gkjOff(c0).l >= 0.25 : !G.pd.out && hyp((G.px || 0) - G.pd.x, (G.py || 0) - G.pd.y) >= 14)
    ) {
      const a = P3(K.x, K.y, 1.0);
      const q = P3(105, gl.y, gl.z);
      const sz = Math.max(22, cam.S * 1.1);
      g.save();
      g.strokeStyle = gl.short ? 'rgba(255,90,90,0.9)' : 'rgba(255,255,255,0.9)';
      g.lineWidth = 3;
      g.setLineDash([6, 5]);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(q.x, q.y);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = gl.short ? 'rgba(255,90,90,0.35)' : 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(q.x, q.y, sz * 0.62, 0, 7);
      g.fill();
      g.stroke();
      g.restore();
      emo(q.x, q.y, sz, '🧤');
    }
  }
}

export function gkCatchTap(p, ctx) {
  const c0 = getCtx(ctx);
  const { MO, P3, cam, T } = c0;
  const b = MO.ball;
  const me = MO.me;
  if (MO.gkVar === 'header' && b.cross && !b.owner && !MO.caught) {
    const q = P3(b.x, b.y, b.z);
    if (hyp(p.x - q.x, p.y - q.y) > Math.max(38, cam.S * 2.4)) return false;
    MO.caught = 1;
    const inZ = hyp(b.x - 104, b.y - 34) < 9.5 && b.z > 1.3;
    if (inZ && rand() < clamp(0.55 + (c0.stat('dri') - 60) / 90 + (b.z > 2 ? 0.12 : 0), 0.25, 0.9)) {
      me.rush = { x: clamp(b.x, 99, 104), y: b.y };
      gkHold(b, me, c0);
      c0.banner('✋ ' + T('gkCatch'), '', 1.2);
      c0.endMo('gksave', 2.8);
      return true;
    }
    c0.sfx('ooh');
    c0.toast(T(inZ ? 'gkMissed' : 'gkFar'));
    return true;
  }
  if (MO.type === 'onev' && !MO.rushed) {
    const sh = MO.pl.find((q) => q.shooter && b.owner === q);
    if (!sh) return false;
    MO.rushed = 1;
    const win = sh.x >= 84.5 && sh.x <= 89.5;
    me.rush = { x: Math.min(sh.x + 1.1, 103), y: sh.y };
    c0.sfx('whoosh');
    if (win && rand() < clamp(0.52 + (c0.stat('pac') - 60) / 120 + (c0.stat('dri') - 60) / 200, 0.3, 0.85)) {
      gkHold(b, me, c0);
      c0.banner('🧤 ' + T('gkRush'), '', 1.2);
      c0.endMo('gksave', 2.8);
    } else {
      c0.toast(T(win ? 'gkRushLate' : sh.x < 84.5 ? 'gkRushEarly' : 'gkRushLate'));
      MO.noSave = 1;
      oppShoot(sh, true, c0);
    }
    return true;
  }
  return false;
}

export function gkDistTap(p, ctx) {
  const c0 = getCtx(ctx);
  const { MO, M, P3, T, G = 9.8 } = c0;
  let best = null;
  let bd = 46;
  for (const q of MO.pl) {
    if (q.team !== 0 || q.role !== 'mate') continue;
    const s2 = P3(q.x, q.y, 0.9);
    const d = hyp(p.x - s2.x, p.y - s2.y);
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  if (!best) return false;
  const b = MO.ball;
  const me = MO.me;
  MO.dist.done = 1;
  b.owner = null;
  b.x = me.x - 0.5;
  b.y = me.y;
  b.z = 1;
  const D = Math.max(3, hyp(best.x - b.x, best.y - b.y));
  const T2 = 0.6 + D / 30;
  b.vx = (best.x - b.x) / T2;
  b.vy = (best.y - b.y) / T2;
  b.vz = (G * T2) / 2;
  me.kick = 0.3;
  c0.sfx('kick');
  const good = best.x < 84;
  M.st.dist = (M.st.dist || 0) + 1;
  if (good) M.st.distG = (M.st.distG || 0) + 1;
  c0.toast(T(good ? 'gkDistGood' : 'gkDistOk'));
  return true;
}

export function drawGkHelp(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, P3, cam, TT } = c0;
  const b = MO.ball;
  if (MO.type === 'onev' && !MO.gk2 && !MO.rushed && !MO.contact && !MO.res) {
    const sh = MO.pl.find((q) => q.shooter && b.owner === q);
    if (sh) {
      const q = P3(sh.x, sh.y, 0);
      const win = sh.x >= 84.5 && sh.x <= 89.5;
      g.strokeStyle = win ? '#3ddc4a' : '#ffd23a';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(q.x, q.y, q.s * (1.6 + 0.2 * Math.sin(TT * 10)), q.s * 0.8, 0, 0, 7);
      g.stroke();
    }
  }
  if (MO.gkVar === 'header' && !MO.gk2 && b.cross && !b.owner && !MO.caught && !MO.res) {
    const q = P3(b.x, b.y, b.z);
    const ok = hyp(b.x - 104, b.y - 34) < 9.5 && b.z > 1.3;
    g.strokeStyle = ok ? '#3ddc4a' : '#ffd23a';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(q.x, q.y, Math.max(14, cam.S * 1.2) + 3 * Math.sin(TT * 12), 0, 7);
    g.stroke();
  }
  if (MO.dist && !MO.dist.done) {
    for (const m of gkMates(c0)) {
      const q = P3(m.x, m.y, 0);
      g.strokeStyle = m.x < 84 ? '#3ddc4a' : '#ffffff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(q.x, q.y, q.s * (1.3 + 0.15 * Math.sin(TT * 8)), q.s * 0.65, 0, 0, 7);
      g.stroke();
    }
  }
}

export function gkTap(p, ctx) {
  const c0 = getCtx(ctx);
  const MO = c0.MO;
  const Z = MO.gkZ;
  const me = MO.me;
  if (!Z || Z.tapped !== undefined) return;
  const q = zoneAt(p.x, p.y, c0);
  if (!q) return;
  Z.tapped = q.zone;
  const ok =
    Z.on &&
    (q.zone === Z.zone ||
      (Math.floor(q.zone / 3) === Math.floor(Z.zone / 3) &&
        Math.abs((q.zone % 3) - (Z.zone % 3)) === 1 &&
        Math.abs(Z.py - [32.78, 35.22][Math.min(q.zone % 3, Z.zone % 3)]) < 0.5 &&
        rand() < c0.stat('dri') / 125));
  MO.saveOk = ok && !MO.noSave;
  me.rush = null;
  me.vx = me.vy = 0;
  const ty = [31.5, 34, 36.5][q.zone % 3];
  const tz = q.zone >= 3 ? 1.7 : 0.6;
  me.dv = { t0: MO.t, sy: me.y, sx: me.x, ty, tz, dir: Math.sign(ty - me.y) || (q.zone % 3 === 1 ? 0 : 1) };
  MO.contact = null;
  c0.sfx('whoosh');
  c0.vib(15);
}

export function drawGoalZones(ctx) {
  const c0 = getCtx(ctx);
  const { MO, g, P3, TT } = c0;
  const Z = MO.gkZ;
  if (!Z) return;
  const Y = [30.34, 32.78, 35.22, 37.66];
  const H2 = [0, 1.22, 2.44];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const zi = c + 3 * r;
      const hot = MO.t >= Z.reveal && Z.on && zi === Z.zone;
      const tap = Z.tapped === zi;
      g.fillStyle = tap
        ? 'rgba(255,255,255,0.75)'
        : hot
          ? 'rgba(255,210,58,' + (0.7 + 0.25 * Math.sin(TT * 14)) + ')'
          : 'rgba(255,255,255,' + (0.36 + 0.08 * Math.sin(TT * 8)) + ')';
      g.beginPath();
      for (const [y, z] of [
        [Y[c], H2[r]],
        [Y[c + 1], H2[r]],
        [Y[c + 1], H2[r + 1]],
        [Y[c], H2[r + 1]],
      ]) {
        const q = P3(105, y, z);
        g.lineTo(q.x, q.y);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(10,20,40,0.85)';
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.stroke();
    }
  }
}
