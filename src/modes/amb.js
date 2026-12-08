// src/modes/amb.js — Motor AMB de partida ambiente (Fase 6)
// Consumido pelos modos carreira, técnico e base do 11v11 (M.fullTeam).

import { clamp, hyp, pick, phys as corePhys, rand, ri, rr } from '../core/index.js';
import { FORM, FORMS } from '../data/index.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX;
}

function moveToPlayer(p, tx, ty, spd, dt, c0) {
  if (c0 && typeof c0.moveTo === 'function') {
    return c0.moveTo(p, tx, ty, spd, dt);
  }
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

function mkPlayer(role, team, x, y, kit, o, c0) {
  if (c0 && typeof c0.mk === 'function') {
    return c0.mk(role, team, x, y, kit, o);
  }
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

function mkRandLook(base, num, c0) {
  if (c0 && typeof c0.randLook === 'function') {
    return c0.randLook(base, num);
  }
  const skinList = (c0 && c0.SKIN) || [];
  const hairList = (c0 && c0.HAIR) || [];
  return Object.assign({}, base, {
    skin: skinList.length ? pick(skinList) : '#dba77e',
    hair: hairList.length ? pick(hairList) : '#15171c',
    num: String(num),
  });
}

function getMateNum(n, c0) {
  if (c0 && typeof c0.mateNum === 'function') return c0.mateNum(n);
  return n;
}

function mkBall(x, y, c0) {
  if (c0 && typeof c0.newBall === 'function') return c0.newBall(x, y);
  return {
    x,
    y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ca: 0,
    px: x,
    owner: null,
    kicker: null,
    kt: 9,
    shot: false,
    intended: null,
    chk: new Set(),
    rot: 0,
  };
}

function stepPhys(b, h, c0) {
  if (c0 && typeof c0.phys === 'function') {
    return c0.phys(b, h);
  }
  return corePhys(b, h, { wx: c0 && c0.WX, g: (c0 && c0.G) || 9.8 });
}

export function AFL(ctx) {
  const c0 = getCtx(ctx);
  const { S, M } = c0;
  return !!(S && S.pos === 'GK' && M && M.comp !== 'demo' && c0.playsMoments());
}

export function toU(team, x, ctx) {
  return (team === 0) !== AFL(ctx) ? x : 105 - x;
}

export function fromU(team, u, ctx) {
  return (team === 0) !== AFL(ctx) ? u : 105 - u;
}

export function fromV(team, y, ctx) {
  return (team === 0) !== AFL(ctx) ? y : 68 - y;
}

export function ambForm(name) {
  const f = FORMS[name] || FORMS['4-3-3'];
  const F = [['gk', 0, 34]];
  const sp = (n, i) => (n === 1 ? 34 : 9 + i * (50 / (n - 1)));
  for (let i = 0; i < f.DF; i++) F.push(['d', -20, sp(f.DF, i)]);
  for (let i = 0; i < f.MF; i++) F.push(['m', -3, sp(f.MF, i)]);
  for (let i = 0; i < f.FW; i++) F.push(['f', 15, sp(f.FW, i)]);
  return F;
}

export function mgrMatch(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  return !!(M && c0.isMgr() && M.comp !== 'train');
}

export function scStr(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  return M.home ? M.sc[0] + '-' + M.sc[1] : M.sc[1] + '-' + M.sc[0];
}

export function feed(k, v, cls, ctx) {
  const c0 = getCtx(ctx);
  if (!mgrMatch(c0) || !cls) return;
  const M = c0.M;
  v = v || {};
  if (v.s !== undefined) v.s = scStr(c0);
  const t = c0.T(k, v);
  M.feed.push({ m: Math.min(90, Math.floor(M.min)), t, cls: cls || '' });
  if (M.feed.length > 80) M.feed.shift();
  M.lastCm = M.min;
  renderFeed(c0);
}

export function renderFeed(ctx) {
  const c0 = getCtx(ctx);
  const { M, esc, T } = c0;
  const el = c0.$('feed');
  if (!M || !M.st2) return;
  const st = M.st2;
  const po = Math.round(
    clamp(
      50 + (M.us - M.oppStr) * 0.8 + Math.sin(M.min * 0.3) * 4 + (M.mod.a - M.mod.d) * 8,
      28,
      72
    )
  );
  const row = (l, a, b) => '<span>' + a + '<i>' + esc(l) + '</i>' + b + '</span>';
  el.innerHTML =
    '<div class="bhead"><span>' +
    esc(M.home ? M.usName : M.oppName) +
    '</span><b>' +
    scStr(c0).replace('-', ' - ') +
    '</b><span>' +
    esc(M.home ? M.oppName : M.usName) +
    '</span></div>' +
    (M.ph === 'done'
      ? '<div class="bnext">' + esc(T('cm_ft', { s: scStr(c0) })) + '</div>'
      : '') +
    '<div class="stt">' +
    row(T('stPoss'), po + '%', 100 - po + '%') +
    row(T('stShots'), st.sh[0] + ' (' + st.sot[0] + ')', st.sh[1] + ' (' + st.sot[1] + ')') +
    row(T('stXG'), st.xg[0].toFixed(1), st.xg[1].toFixed(1)) +
    row(T('stCorn'), st.co[0], st.co[1]) +
    '</div><div class="ln">' +
    M.feed
      .slice(-5)
      .map((x) => '<div class="' + (x.cls ? 'c-' + x.cls : '') + '"><b>' + x.m + "'</b><span>" + esc(x.t) + '</span></div>')
      .join('') +
    '</div>';
}

export function statsHTML(ctx) {
  const c0 = getCtx(ctx);
  const { M, esc, T } = c0;
  const st = M.st2;
  const po = Math.round(
    clamp(
      50 + (M.us - M.oppStr) * 0.8 + Math.sin(M.min * 0.3) * 4 + (M.mod.a - M.mod.d) * 8,
      28,
      72
    )
  );
  const r = (l, a, b) =>
    '<tr><td>' +
    a +
    '</td><td style="text-align:center;font-family:Nunito,sans-serif;font-size:85%">' +
    esc(l) +
    '</td><td>' +
    b +
    '</td></tr>';
  return (
    '<table class="fin"><tr><td>' +
    esc(M.usName) +
    '</td><td></td><td style="text-align:right">' +
    esc(M.oppName) +
    '</td></tr>' +
    r(T('stPoss'), po + '%', 100 - po + '%') +
    r(T('stShots'), st.sh[0] + ' (' + st.sot[0] + ')', st.sh[1] + ' (' + st.sot[1] + ')') +
    r(T('stXG'), st.xg[0].toFixed(1), st.xg[1].toFixed(1)) +
    r(T('stCorn'), st.co[0], st.co[1]) +
    r(T('stFouls'), st.fo[0], st.fo[1]) +
    '</table>'
  );
}

export function feedDeck(ctx) {
  const c0 = getCtx(ctx);
  const { M, esc, T } = c0;
  return {
    title: T('feedT'),
    pause: true,
    rebuild: () => feedDeck(c0),
    cards: [
      { art: 'stats', title: T('statsT'), text: statsHTML(c0), raw: true, btns: [] },
      {
        art: 'mic',
        title: T('feedT'),
        text:
          '<div style="max-height:40cqh;overflow-y:auto">' +
          M.feed
            .slice()
            .reverse()
            .map((x) => '<div><b>' + x.m + "'</b> " + esc(x.t) + '</div>')
            .join('') +
          '</div>',
        raw: true,
        wide: true,
        btns: [],
      },
      { art: 'stats', title: T('ratingsT'), text: c0.ratingsHTML(), raw: true, btns: [] },
    ],
  };
}

export function rate(p, d, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (!M || !M.rat || !p) return;
  const r = M.rat[p.id];
  if (r === undefined) return;
  M.rat[p.id] = clamp(r + d, 3, 10);
}

export function pmMate(w, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const P = (M.xi || []).filter((p) => p.id !== 'me' && !p.off);
  let tot = 0;
  const ws = P.map((p) => {
    const k = w[p.pos] || 0.1;
    tot += k;
    return k;
  });
  let x = rand() * tot;
  for (let i = 0; i < P.length; i++) {
    x -= ws[i];
    if (x <= 0) return P[i];
  }
  return P[P.length - 1] || null;
}

export function pmCredit(r, ctx) {
  const c0 = getCtx(ctx);
  const { M, MO, S, sname, T } = c0;
  if (MO && MO.pmOc) {
    if (mgrMatch(c0) && M.st2) chanceResult(false, r === 'conceded', !!MO.big, c0);
    return;
  }
  if (!mgrMatch(c0) || !S.mgr || !S.mgr.pm || !M.xi || (r !== 'goal' && r !== 'assist' && r !== 'mategoal')) {
    return;
  }
  const me = M.xi.find((p) => p.id === 'me');
  if (!me) return;
  let sc = null;
  let as = null;
  if (r === 'goal') {
    sc = me;
    as = rand() < 0.7 ? pmMate({ MF: 2, FW: 1.5, DF: 0.6 }, c0) : null;
  } else if (r === 'assist') {
    as = me;
    sc = pmMate({ FW: 3, MF: 1, DF: 0.25 }, c0);
  } else {
    sc = pmMate({ FW: 3, MF: 1, DF: 0.25 }, c0);
    as = rand() < 0.6 ? pmMate({ MF: 2, FW: 1.5, DF: 0.6 }, c0) : null;
    if (as === sc) as = null;
  }
  if (!sc) return;
  sc.mg = (sc.mg || 0) + 1;
  rate(sc, 1.0, c0);
  if (as) {
    as.ma = (as.ma || 0) + 1;
    rate(as, 0.5, c0);
  }
  M.gl.push({ n: sc.n, m: Math.floor(M.min) });
  if (M.st2) {
    M.st2.sh[0]++;
    M.st2.sot[0]++;
    M.st2.xg[0] += 0.3;
  }
  feed(
    'cm_goal',
    {
      a: sname(sc.n),
      as: as ? T('cm_assist', { b: sname(as.n) }) : '',
      s: M.sc[0] + '-' + M.sc[1],
    },
    'g',
    c0
  );
}

export function pickXI(pos, w, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const L = M.xi || c0.lineup();
  const P = L.filter((p) => !p.off);
  let tot = 0;
  const ws = P.map((p) => {
    const k = (w[p.pos] || 0.1) * (1 + (p.sk ? p.sk.sho || p.sk.pas || 50 : 50) / 120);
    tot += k;
    return k;
  });
  let r = rand() * tot;
  for (let i = 0; i < P.length; i++) {
    r -= ws[i];
    if (r <= 0) return P[i];
  }
  return P[P.length - 1];
}

export function oppName(i, ctx) {
  const c0 = getCtx(ctx);
  return c0.sname((c0.M.oppNames || [])[i] || '');
}

export function ambShot(p, t, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const st = M.st2;
  st.sh[t]++;
  const on = rand() < 0.45;
  if (on) st.sot[t]++;
  if (c0.GS === 'match') {
    c0.SHK = Math.max(c0.SHK, on ? 0.3 : 0.15);
    if (on) c0.sfxQ('ooh');
  }
  st.xg[t] += 0.05;
  const gk = t === 0 ? oppName(0, c0) : M.xi && M.xi[0] ? c0.sname(M.xi[0].n) : '';
  if (t === 0 && p.ref) rate(p.ref, on ? 0.12 : 0.03, c0);
  feed(on ? 'cm_shot' : 'cm_shotwide', { a: c0.sname(p.name), g: gk }, '', c0);
}

export function chanceResult(ours, goal, big, ctx) {
  const c0 = getCtx(ctx);
  const { M, sname, T } = c0;
  const st = M.st2;
  const t = ours ? 0 : 1;
  st.sh[t]++;
  st.xg[t] += big ? 0.45 : 0.15;
  if (goal) st.sot[t]++;
  else if (rand() < 0.6) st.sot[t]++;
  if (ours) {
    const sc = pickXI('x', { FW: 3, MF: 1, DF: 0.25 }, c0);
    const as = pickXI('x', { MF: 2, FW: 1.5, DF: 0.6 }, c0);
    const a2 = as && as !== sc ? as : null;
    if (goal) {
      rate(sc, 1.0, c0);
      if (a2) rate(a2, 0.5, c0);
      M.gl.push({ n: sc.n, m: Math.floor(M.min) });
      sc.mg = (sc.mg || 0) + 1;
      if (a2) a2.ma = (a2.ma || 0) + 1;
      if (sc.id === 'me') {
        M.st.g++;
        M.st.sh++;
        M.st.sot++;
        M.pendMe = 'g';
      }
      if (a2 && a2.id === 'me') {
        M.st.a++;
        if (!M.pendMe) M.pendMe = 'a';
      }
      feed(
        'cm_goal',
        {
          a: sname(sc.n),
          as: a2 ? T('cm_assist', { b: sname(a2.n) }) : '',
          s: M.sc[0] + '-' + M.sc[1],
        },
        'g',
        c0
      );
    } else {
      rate(sc, 0.08, c0);
      if (sc.id === 'me') M.st.sh++;
      feed(rand() < 0.5 ? 'cm_saved' : 'cm_miss', { a: sname(sc.n), g: oppName(0, c0) }, 'bad', c0);
    }
  } else {
    const i = 1 + ri(6, 9);
    const sh = oppName(i, c0);
    const gk = M.xi && M.xi[0] ? M.xi[0] : null;
    if (goal) {
      if (gk) rate(gk, -0.4, c0);
      for (const p of M.xi || []) if (p.pos === 'DF') rate(p, -0.2, c0);
      M.gl.push({ n: (M.oppNames || [])[i] || '', m: Math.floor(M.min), opp: 1 });
      feed('cm_goalT', { a: sh, s: M.sc[0] + '-' + M.sc[1] }, 'bad', c0);
    } else {
      if (gk) rate(gk, 0.35, c0);
      feed(
        rand() < 0.6 ? 'cm_savedUs' : 'cm_missT',
        { a: sh, g: gk ? sname(gk.n) : '' },
        'hot',
        c0
      );
    }
  }
}

export function matchNoise(dm, ctx) {
  const c0 = getCtx(ctx);
  const { M, sname } = c0;
  const st = M.st2;
  if (rand() < dm * 0.045) {
    const t = rand() < 0.5 ? 0 : 1;
    st.fo[t]++;
    const a = t === 0 ? pickXI('x', { DF: 2, MF: 1.5, FW: 0.6 }, c0) : null;
    feed('cm_foul', { a: t === 0 ? sname(a.n) : oppName(1 + ri(0, 10), c0) }, '', c0);
    if (rand() < 0.22) {
      if (t === 0) {
        rate(a, -0.3, c0);
        a.yc = (a.yc || 0) + 1;
        feed(a.yc >= 2 ? 'cm_red' : 'cm_yellow', { a: sname(a.n) }, 'bad', c0);
        if (c0.onCard) c0.onCard(0, a.yc >= 2 ? 'R' : 'Y');
        if (a.yc >= 2) sendOff(a, c0);
      } else {
        feed('cm_yellow', { a: oppName(1 + ri(0, 10), c0) }, '', c0);
        if (c0.onCard) c0.onCard(1, 'Y');
      }
    }
  }
  if (rand() < dm * 0.05) {
    const t = rand() < M.lu / (M.lu + M.lo) ? 0 : 1;
    st.co[t]++;
    feed('cm_corner', { t: t === 0 ? M.usName : M.oppName }, '', c0);
  }
}

export function sendOff(a, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  a.off = true;
  M.xi = (M.xi || []).filter((p) => p !== a);
  ambNames(c0);
  c0.applyDecision(0.8, 0.75, 'red');
  M.red = (M.red || 0) + 1;
}

export function drainEnergy(dm, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (!M.en || dm <= 0) return;
  const i = M.ins || {};
  const pf = { GK: 0.3, DF: 0.85, MF: 1.15, FW: 1.0 };
  let ch = false;
  for (const p of M.xi || []) {
    if (M.en[p.id] === undefined) continue;
    const r =
      0.95 *
      (pf[p.pos] || 1) *
      (i.tempo === 'fast' ? 1.25 : i.tempo === 'slow' ? 0.85 : 1) *
      (i.press === 'hi' ? 1.2 : i.press === 'low' ? 0.9 : 1) *
      (1 - ((p.sta || 60) - 60) / 140) *
      (p.age >= 32 ? 1.15 : p.age <= 22 ? 0.95 : 1);
    const e = M.en[p.id];
    M.en[p.id] = clamp(e - dm * r, 0, 100);
    if (Math.floor(e / 10) !== Math.floor(M.en[p.id] / 10)) ch = true;
  }
  if (ch) {
    M.mod = c0.effMod();
  }
}

export function ambNames(ctx) {
  const c0 = getCtx(ctx);
  const { AMB, M, S, lineup, realXI, pname } = c0;
  if (!AMB || !mgrMatch(c0)) return;
  const L = M.xi || lineup();
  AMB.pl
    .filter((p) => p.team === 0)
    .forEach((p, i) => {
      p.name = L[i] ? L[i].n : '';
      p.ref = L[i] || null;
    });
  const on =
    M.oppNames ||
    (M.oppNames =
      (M.oppNat || S.lgNat) === 'BR' && M.oppName
        ? realXI(M.oppName, 'BR')
        : Array.from({ length: 11 }, () => pname(M.oppNat || S.lgNat)));
  AMB.pl
    .filter((p) => p.team === 1)
    .forEach((p, i) => {
      p.name = on[i];
    });
}

export function setupAmb(k0, k1, kt, ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  const pl = [];
  kt = kt || 0;
  const F0 = mgrMatch(c0) ? ambForm(S.mgr.form) : FORM;
  for (const team of [0, 1]) {
    (team ? FORM : F0).forEach((f, i) => {
      const k = team ? k1 : k0;
      const pk = { sh: '#ff5ab4', sc: '#15171c', so: '#ff5ab4' };
      const lk = { sh: '#b6f03a', sc: '#15171c', so: '#b6f03a' };
      const intl = M && M.comp === 'intl';
      const gkK = team ? (intl ? lk : pk) : intl ? pk : lk;
      const u0 = i ? clamp(52.5 + f[1] - (f[0] === 'f' ? 8 : 12), 4, 50) : 3;
      const x = fromU(team, u0, c0);
      const y = fromV(team, f[2], c0);
      const gkUseMyLook =
        !i &&
        !team &&
        S &&
        S.pos === 'GK' &&
        c0.playsMoments() &&
        !(c0.isMgr() && !(M && M.xi && M.xi[0] && M.xi[0].id === 'me'));
      const look = i
        ? mkRandLook(k, team ? i + 1 : getMateNum(i + 1, c0), c0)
        : gkUseMyLook
          ? Object.assign({}, gkK, c0.myLook(), { num: '1' })
          : mkRandLook(gkK, team ? 1 : getMateNum(1, c0), c0);
      pl.push(mkPlayer(i ? 'a' : 'gk', team, x, y, look, { line: f[0], ox: f[1], oy: f[2], hold: 0, holdT: 1 }, c0));
    });
  }
  const ball = mkBall(52.5, 34, c0);
  const ko = pl
    .filter((p) => p.team === kt && p.line === 'f')
    .sort((a, b) => Math.abs(a.oy - 34) - Math.abs(b.oy - 34))[0];
  ko.x = kt ? 53 : 52;
  ko.y = 34;
  ball.owner = ko;
  ko.holdT = 0.8;
  if (M) {
    M.reg = M.reg || [];
    pl.forEach((q, i) => {
      q.slot = i;
      q.rec =
        M.reg[i] || (M.reg[i] = { team: q.team, slot: i, yc: 0, red: false, log: [], name: '' });
    });
  } else {
    pl.forEach((q, i) => {
      q.slot = i;
    });
  }
  c0.AMB = { pl, ball, t: 0, poss: kt, last: kt, out: 0 };
  ambNames(c0);
  c0.ambApplyReds();
}

export function ambPass(own, m, lob, ctx) {
  const c0 = getCtx(ctx);
  if (c0.faOffCheck(own, m)) return;
  const A = c0.AMB;
  const M = c0.M;
  const G = c0.G || 9.8;
  const b = A.ball;
  const tx = m.x + m.vx * 0.5;
  const ty = m.y + m.vy * 0.5;
  const D = Math.max(1, hyp(tx - b.x, ty - b.y));
  const ux = (tx - b.x) / D;
  const uy = (ty - b.y) / D;
  if (!lob && !(A.scr && A.scr.t === own.team)) {
    let cut = null;
    for (const q of A.pl) {
      if (q.team === own.team || q.role === 'gk') continue;
      const rx = q.x - b.x;
      const ry = q.y - b.y;
      const pp = rx * ux + ry * uy;
      if (pp > 1.5 && pp < D - 1 && Math.abs(rx * uy - ry * ux) < 1.2) {
        cut = q;
        break;
      }
    }
    if (cut && rand() < (A.bias === cut.team ? 0.6 : 0.3)) {
      m = cut;
      lob = false;
    }
  }
  if (c0.GS === 'match' && mgrMatch(c0) && M.ph === 'sim') {
    if (own.team === 0 && own.ref) rate(own.ref, 0.015, c0);
    if (rand() < (own.team === 0 ? 0.09 : 0.05) && M.min - (M.lastCm || -9) > 2.5) {
      feed(
        own.team === 0 ? 'cm_pass' : 'cm_passT',
        { a: c0.sname(own.name), b: c0.sname(m.name) },
        '',
        c0
      );
    }
  }
  if (
    A.scr &&
    A.scr.free &&
    own.team === A.scr.t &&
    !lob &&
    !own.o2run &&
    own.role !== 'gk' &&
    toU(own.team, own.x, c0) > 45 &&
    toU(own.team, own.x, c0) < 88 &&
    rand() < 0.13
  ) {
    m.o2b = own;
    m.o2t = A.t;
    own.o2run = {
      x: fromU(own.team, Math.min(toU(own.team, own.x, c0) + 11, 95), c0),
      y: clamp(own.y + (34 - own.y) * 0.3 + rr(-4, 4), 5, 63),
      t: A.t + 2.6,
    };
  }
  b.owner = null;
  b.kicker = own;
  b.kt = 0;
  b.chk = new Set();
  b.intended = m;
  b.tx = tx;
  b.ty = ty;
  b.shot = false;
  own.kick = 0.3;
  own.hold = 0;
  b.offM = null;
  if (
    M &&
    M.fullTeam &&
    !A.scr &&
    own.role !== 'gk' &&
    !(A.noOffT > A.t) &&
    toU(own.team, m.x, c0) > c0.faOffLine(own.team) + 0.4
  ) {
    b.offM = m;
    b.offT = own.team;
  }
  if (lob) {
    const T = 0.8 + D / 28;
    b.vx = (ux * D) / T;
    b.vy = (uy * D) / T;
    b.vz = (G * T) / 2;
  } else {
    const v = Math.min(24, 5 + 0.75 * D);
    b.vx = ux * v;
    b.vy = uy * v;
    b.vz = 0;
  }
  if (c0.GS === 'match') c0.sfxQ('kick');
}

export function ambGive(p, x, y, ctx) {
  const c0 = getCtx(ctx);
  const A = c0.AMB;
  const b = A.ball;
  p.x = x;
  p.y = y;
  b.owner = p;
  b.x = x;
  b.y = y;
  b.z = 0;
  b.vx = b.vy = b.vz = 0;
  b.shot = false;
  b.intended = null;
  b.offM = null;
  p.hold = 0;
  p.holdT = rr(0.35, 0.7);
  A.poss = p.team;
  A.last = p.team;
}

export function ambFat(p, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const m = M && typeof M.min === 'number' ? M.min : 0;
  return clamp((m - 20) / 70, 0, 1) * clamp(1.35 - ambOv(p, c0) / 90, 0.3, 0.95) * 0.16;
}

export function ambOv(p, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (p.ov) return p.ov;
  const o = p.ref && p.ref.ovr ? p.ref.ovr : (p.team ? M && M.oppStr : M && M.us) || 60;
  p.ov = clamp(Math.round(o + ((Math.round(p.ox * 7 + p.oy * 3) + p.team * 5) % 9) - 4), 35, 95);
  return p.ov;
}

export function ambSlide(p, dt, ctx) {
  const s = p.aslide;
  const T = s.T || 0.55;
  s.t += dt;
  const f = Math.max(0, 1 - s.t / (T - 0.05));
  p.x = clamp(p.x + s.vx * f * dt, 0, 105);
  p.y = clamp(p.y + s.vy * f * dt, 0, 68);
  p.vx = p.vy = 0;
  if (s.k) p.kick = 0.3 - 0.28 * Math.min(1, s.t / T);
  else p.slide = { t: s.t, vx: s.vx, vy: s.vy };
  if (s.t > T) {
    p.aslide = null;
    p.slide = null;
  }
}

export function ambDive(p, ctx) {
  const c0 = getCtx(ctx);
  const d = p.adv;
  const el = c0.AMB.t - d.t0;
  const u = clamp(el / 0.3, 0, 1);
  p.y = clamp(d.sy + d.dir * d.reach * u, 29.5, 38.5);
  p.vx = p.vy = 0;
  p.dive =
    d.z > 1.5
      ? { ox: 0, oz: Math.min(d.z, 2) * u * 0.75, a: d.dir * Math.min(1, u) }
      : { ox: 0, oz: Math.max(0.05, d.z * u * 0.55), a: d.dir * Math.min(1.45, 1.45 * u) };
  if (el > 1.15) {
    p.adv = null;
    p.dive = null;
  }
}

export function updAmb(dt, ctx) {
  const c0 = getCtx(ctx);
  const { AMB: A, M, G = 9.8 } = c0;
  const b = A.ball;
  const own = b.owner;
  A.t += dt;
  if (A.scr && A.scr.shot && !A.scr.goal && A.t - A.scr.shot > 1.6 && (!A.scr.free || c0.faDead(A))) {
    A.scr.done = 1;
  }
  if (M && M.ph === 'done') {
    b.owner = null;
    const f = Math.exp(-5 * dt);
    b.vx *= f;
    b.vy *= f;
    b.vz = 0;
    b.z = Math.max(0, b.z - dt * 4);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const p of A.pl) moveToPlayer(p, p.x, p.y, 0, dt, c0);
    return;
  }
  if (own) {
    A.poss = own.team;
    A.last = own.team;
  }
  const bu = [toU(0, b.x, c0), toU(1, b.x, c0)];
  const ch = [null, null];
  const cd = [1e9, 1e9];
  if (!own && !A.rs) {
    for (const p of A.pl) {
      if (p.role === 'gk' || (M && M.fullTeam && p === M.ftMe)) continue;
      const d = hyp(b.x + b.vx * 0.3 - p.x, b.y + b.vy * 0.3 - p.y);
      if (d < cd[p.team]) {
        cd[p.team] = d;
        ch[p.team] = p;
      }
    }
  }
  let pr = null;
  let pd = 1e9;
  let cv = null;
  let cvd = 1e9;
  if (own) {
    for (const p of A.pl) {
      if (p.team === own.team || p.role === 'gk') continue;
      const d = hyp(own.x - p.x, own.y - p.y);
      if (d < pd) {
        cv = pr;
        cvd = pd;
        pd = d;
        pr = p;
      } else if (d < cvd) {
        cvd = d;
        cv = p;
      }
    }
  }
  if (A.scr && (A.scr.ck || A.scr.fkk)) {
    pr = null;
    cv = null;
  }
  let so = null;
  if (own && A.scr && A.scr.free && own.team === A.scr.t && 105 - toU(own.team, own.x, c0) < 27) {
    let sd = 1e9;
    for (const p of A.pl) {
      if (p.team === own.team || p.line !== 'd' || p === pr || p.aslide) continue;
      const d = hyp(own.x - p.x, own.y - p.y);
      if (d < sd) {
        sd = d;
        so = p;
      }
    }
  }
  for (const p of A.pl) {
    p.kick = Math.max(0, p.kick - dt);
    if (p.thrArm > 0) p.thrArm -= dt;
    if (p.tkcd > 0) p.tkcd -= dt;
    if (M && M.fullTeam && p === M.ftMe) continue;
    if (p.adv) {
      ambDive(p, c0);
      continue;
    }
    if (p.aslide) {
      ambSlide(p, dt, c0);
      continue;
    }
    const t = p.team;
    const att = A.poss === t;
    const ub = bu[t];
    let tx;
    let ty;
    let spd = 5.2;
    let ambr = null;

    if (A.rs && p === A.rs.p) {
      tx = A.rs.x;
      ty = A.rs.y;
      spd = 11;
    } else if (p.frz > A.t) {
      tx = p.x;
      ty = p.y;
      spd = 0;
    } else if (p.wallT && A.t < p.wallT) {
      tx = p.x;
      ty = p.y;
      spd = 0;
    } else if (A.scr && A.scr.ck && p === A.scr.ck.p) {
      tx = p.x;
      ty = p.y;
      spd = 0;
      if (A.t - A.scr.ck.t0 > 1.5) {
        const h = c0.faHdr(A, A.scr.t);
        A.scr.ck = null;
        if (h) {
          A.scr.noOff = 1;
          ambPass(p, h, true, c0);
          A.scr.noOff = 0;
          b.hdr = h;
        }
      }
    } else if (A.scr && A.scr.fkk && p === A.scr.fkk.p) {
      tx = p.x;
      ty = p.y;
      spd = 0;
      if (A.t - A.scr.fkk.t0 > 1.8) {
        A.scr.fkk = null;
        c0.faFk(p, t);
      }
    } else if (p === so) {
      const gx = fromU(t, 0, c0);
      const dx = gx - own.x;
      const dy = 34 - own.y;
      const dl = hyp(dx, dy) || 1;
      tx = own.x + (dx / dl) * 1.3;
      ty = own.y + (dy / dl) * 1.3;
      spd = 6.6;
    } else if (p.role === 'gk') {
      const gu = clamp(ub * 0.06, 1.5, 7);
      tx = fromU(t, gu, c0);
      ty = 34 + (b.y - 34) * 0.18;
      spd = 3.5;
      if (b.shot && b.shotTeam !== t) {
        ty = clamp(b.shotY, 30.8, 37.2);
        spd = b.free ? (b.kt > 0.22 ? 3.2 : 0) : M && M.fullTeam ? (b.kt > 0.25 ? 3.5 : 0) : 6;
        const gx = fromU(t, 0, c0);
        const tg = (gx - b.x) / (b.vx || 1e-3);
        const dy = b.shotY - p.y;
        if (
          !b.gkDove &&
          (!(M && M.fullTeam) || b.kt > 0.25) &&
          tg > 0 &&
          tg < 0.42 &&
          Math.abs(dy) > 0.45
        ) {
          b.gkDove = true;
          const zt = clamp(b.z + b.vz * tg - 0.5 * G * tg * tg, 0.1, 2.3);
          p.adv = {
            t0: A.t,
            sy: p.y,
            dir: Math.sign(dy),
            reach:
              Math.min(
                Math.abs(dy),
                b.free
                  ? c0.faReach(t, tg, zt)
                  : M && M.fullTeam
                    ? clamp(2.1 - (hyp(b.vx, b.vy) - 24) * 0.08, 1.3, 2.1) - (b.curve ? 0.3 : 0)
                    : 2.1
              ) * (b.sg ? 0.7 : 1),
            z: zt,
          };
        }
      }
      if (own === p) {
        p.hold += dt;
        tx = p.x;
        ty = p.y;
        if (p.hold > p.holdT) {
          const ms = A.pl.filter((q) => q.team === t && q.role !== 'gk');
          const m =
            rand() < 0.6
              ? pick(ms.filter((q) => q.line === 'd'))
              : pick(ms.filter((q) => q.line === 'm'));
          ambPass(p, m, m.line !== 'd', c0);
        }
      }
    } else if (own === p && p.o2b && A.t - p.o2t < 3 && p.hold > 0.2 && A.scr && A.scr.free) {
      const bk = p.o2b;
      p.o2b = null;
      bk.o2run = null;
      ambPass(p, bk, false, c0);
    } else if (own === p && !A.scr && M && M.fullTeam && (ambr = c0.ambBrain(p, dt))) {
      c0.AMBR = ambr;
      tx = ambr.x;
      ty = ambr.y;
      spd = ambr.s;
    } else if (own === p) {
      p.hold += dt;
      const u = toU(t, p.x, c0);
      let side = 0;
      for (const q of A.pl) {
        if (q.team === t) continue;
        const du = toU(t, q.x, c0) - u;
        const dy = q.y - p.y;
        if (du > 0 && du < 4 && Math.abs(dy) < 2.2) side = dy > 0 ? -1 : 1;
      }
      tx = fromU(t, Math.min(u + 6, 99), c0);
      ty = clamp(p.y + side * 3 + (34 - p.y) * 0.05, 3, 65);
      spd = 6.4;
      const dGoal = 105 - u;
      const edge = p.y < 3 || p.y > 65;
      const scr = A.scr && A.scr.t === t && !A.scr.shot;
      const wg = scr && A.scr.free && A.scr.wing && !A.scr.crossed;
      if (wg) {
        if (Math.abs(p.y - 34) < 14) ty = clamp(p.y + (p.y < 34 ? -3 : 3), 3, 65);
        const h = c0.faHdr(A, t);
        if (Math.abs(p.y - 34) >= 12 && dGoal < 30 && h && toU(t, h.x, c0) > 83) {
          A.scr.crossed = 1;
          if (pr && pd < 2.6 && rand() < 0.35) {
            pr.kick = 0.3;
            if (c0.GS === 'match') c0.sfxQ('tackle');
            c0.faCorner(t, p.y);
            continue;
          }
          c0.faCross(p, h);
          continue;
        }
      }
      let alone = dGoal < 42;
      if (alone) {
        for (const q of A.pl) {
          if (q.team === t || q.role === 'gk') continue;
          if (toU(t, q.x, c0) > u - 0.5 && Math.abs(q.y - p.y) < 9) {
            alone = false;
            break;
          }
        }
      }
      if ((alone || (scr && dGoal < 34)) && !wg) ty = clamp(p.y + (34 - p.y) * 0.35, 3, 65);
      const frc = scr && A.scr.force;
      if (
        frc ||
        (alone
          ? dGoal < 15 || edge
          : (p.hold > p.holdT || edge || (pd < 1.4 && p.hold > 0.25)) &&
            !(scr && dGoal > 18 && p.hold < 2.5 && !edge && pd >= 1.4))
      ) {
        if (
          (frc || alone || (scr && dGoal < 19) || (!scr && dGoal < 24 && Math.abs(p.y - 34) < 16 && rand() < 0.4)) &&
          !(scr && A.scr.rec)
        ) {
          const gk = A.pl.find((q) => q.team !== t && q.role === 'gk');
          const fs = scr && A.scr.free;
          const sg = scr && A.scr.goal;
          const Y = fs
            ? c0.faAim(gk, dGoal, t)
            : sg
              ? gk.y > 34
                ? rr(30.9, 31.6)
                : rr(36.4, 37.1)
              : scr
                ? rand() < 0.5
                  ? clamp(gk.y + rr(-1, 1), 31, 37)
                  : pick([rr(28, 30), rr(38, 40)])
                : clamp(gk.y + rr(-1.2, 1.2), 31, 37);
          const gx = fromU(t, 105.3, c0);
          const D = hyp(gx - b.x, Y - b.y);
          const T = D / 22;
          b.owner = null;
          b.kicker = p;
          b.kt = 0;
          b.chk = new Set();
          b.intended = null;
          b.vx = (gx - b.x) / T;
          b.vy = (Y - b.y) / T;
          b.vz = ((fs ? c0.faZ(dGoal, t) : rr(0.4, 1.6)) + 0.5 * G * T * T) / T;
          b.shot = true;
          b.shotTeam = t;
          b.shotY = Y;
          b.free = fs ? 1 : 0;
          if (fs) c0.faBlock(p, t);
          b.gkDove = false;
          p.kick = 0.3;
          p.hold = 0;
          if (scr) {
            A.scr.shot = A.t;
            b.sg = sg;
          } else {
            b.sg = false;
          }
          if (c0.GS === 'match') {
            c0.sfxQ('shot');
            if (mgrMatch(c0) && M.ph === 'sim') ambShot(p, t, c0);
          }
        } else if (A.scr && A.scr.free && A.scr.t === t && c0.faThrough(p, t)) {
          // filtrante já disparado por faThrough
        } else {
          let best = null;
          let bs = -1e9;
          for (const m of A.pl) {
            if (m.team !== t || m === p || m.role === 'gk') continue;
            const D = hyp(m.x - p.x, m.y - p.y);
            if (D < 5 || D > 38) continue;
            let open = 9;
            for (const q of A.pl) if (q.team !== t) open = Math.min(open, hyp(q.x - m.x, q.y - m.y));
            let lane = 9;
            for (const q of A.pl) {
              if (q.team === t || q.role === 'gk') continue;
              const rx = q.x - p.x;
              const ry = q.y - p.y;
              const ux = (m.x - p.x) / D;
              const uy = (m.y - p.y) / D;
              const pp = rx * ux + ry * uy;
              if (pp > 1 && pp < D - 1) lane = Math.min(lane, Math.abs(rx * uy - ry * ux));
            }
            if (scr && toU(t, m.x, c0) < u - 2) continue;
            const sc =
              (toU(t, m.x, c0) - u) * 0.35 +
              Math.min(open, 6) * 1.2 +
              Math.min(lane, 3) * 1.5 -
              D * 0.06 +
              rand() * clamp(4.2 - ambOv(p, c0) / 28, 0.6, 3) +
              ambOv(m, c0) * 0.03 +
              (m.o2run ? 1.5 : 0) -
              ((lane < 1.2 ? 5 : 0) + (open < 2 ? 3 : 0));
            if (sc > bs) {
              bs = sc;
              best = m;
            }
          }
          if (best) ambPass(p, best, hyp(best.x - p.x, best.y - p.y) > 26 || rand() < 0.08, c0);
          else p.hold = 0;
        }
        p.holdT = rr(0.3, 0.8) * (pd < 2.5 ? 0.55 : 1) * clamp(1.3 - ambOv(p, c0) / 140, 0.7, 1.1);
      }
    } else if (!own && b.intended === p) {
      if (M && M.fullTeam) {
        const ic = c0.ambIcpt(p, 7.8);
        tx = ic.x;
        ty = ic.y;
        spd = 7.8;
      } else {
        tx = b.tx;
        ty = b.ty;
        spd = 6.4;
      }
    } else if (!own && p === ch[t] && !b.shot) {
      if (M && M.fullTeam) {
        const ic = c0.ambIcpt(p, 7.4);
        tx = ic.x;
        ty = ic.y;
        spd = 7.4;
      } else {
        const la = 0.2 + ambOv(p, c0) / 220;
        tx = b.x + b.vx * la;
        ty = b.y + b.vy * la;
        spd = 6.6;
      }
    } else if (own && own.team !== t && p === pr) {
      const sO = !!(A.scr && A.scr.t === own.team);
      const lk = sO && (A.scr.goal || !!A.scr.shot);
      const rc = sO && A.scr.rec;
      const la = 0.15 + ambOv(p, c0) / 300;
      tx = own.x + own.vx * la + (fromU(t, 0, c0) - own.x) * 0.04;
      ty = own.y + own.vy * la;
      spd = rc ? 9.2 : 7.0;
      if (!(p.tkcd > 0)) {
        if (lk) {
          if (pd < 1.6 && rand() < dt * 2.2) c0.ambTackleMiss(p, own);
        } else if (rc) {
          if (pd < 1.7 && rand() < dt * 4) c0.ambTackleWin(p, own);
        } else if (
          pd < 1.3 &&
          rand() <
            dt *
              (sO && A.scr.free
                ? 0.55 * Math.exp(-c0.faAdv(own.team) / 20)
                : sO
                  ? 0.35
                  : A.bias === t
                    ? 2.2
                    : 1.4)
        ) {
          c0.ambTackleWin(p, own);
        } else if (pd < 1.4 && rand() < dt * (sO ? 1.4 : 0.6)) {
          c0.ambTackleMiss(p, own);
        }
      }
    } else if (own && own.team !== t && p === cv && cvd < 20) {
      const gx = fromU(t, 0, c0);
      const dx = gx - own.x;
      const dy = 34 - own.y;
      const dl = hyp(dx, dy) || 1;
      const near = toU(t, own.x, c0) < 34;
      const cen = Math.abs(own.y - 34) < 14;
      const k = near && cen ? 0.9 : near ? 1.6 : 3.5;
      tx = own.x + (dx / dl) * k;
      ty = own.y + (dy / dl) * k;
      spd = near ? 6.8 : 5.6;
      if (!(p.tkcd > 0) && cvd < 1.4) {
        const sO = !!(A.scr && A.scr.t === own.team);
        const lk = sO && (A.scr.goal || !!A.scr.shot);
        if (lk) {
          if (rand() < dt * 1.2) c0.ambTackleMiss(p, own);
        } else if (
          rand() <
          dt *
            (sO && A.scr.rec
              ? 2.4
              : sO && A.scr.free
                ? 0.3 * Math.exp(-c0.faAdv(own.team) / 20)
                : sO
                  ? 0.25
                  : 0.9)
        ) {
          c0.ambTackleWin(p, own);
        }
      }
    } else if (p.o2run && A.t < p.o2run.t && own !== p) {
      tx = p.o2run.x;
      ty = p.o2run.y;
      spd = 7;
    } else if (
      att &&
      A.scr &&
      A.scr.free &&
      (A.scr.wing || A.scr.ckRun) &&
      A.scr.t === t &&
      !A.scr.shot &&
      p === c0.faHdr(A, t)
    ) {
      tx = fromU(t, Math.min(rr(92, 95), A.scr.ckRun ? 99 : c0.faOffLine(t) - 0.6), c0);
      ty = 34 + (b.y < 34 ? -1 : 1) * rr(0.5, 2.5);
      spd = 6.4;
    } else {
      const C = att ? clamp(ub + 8, 34, 80) : clamp(ub - 6, 26, 64);
      let u = C + p.ox + (att && p.line === 'f' ? 6 : 0) + (!att && p.line === 'd' ? -2 : 0);
      if (p.line === 'd') u = Math.max(u, att ? 20 : 7);
      u = clamp(u, 4, 101);
      let y0 = fromV(t, p.oy, c0) * 0.78 + 7.5;
      let ks = 0.32;
      if (!att && p.line === 'd') {
        u = Math.max(u, Math.min(ub - (ub < 28 ? 6 : 9), 38));
        u = clamp(u, 6, 101);
        const k = 0.5 + 0.3 * clamp((ub - 35) / 40, 0, 1);
        y0 = 34 + (y0 - 34) * k;
        ks = 0.42;
      } else if (!att && p.line === 'm') {
        u = Math.min(u + 3, Math.max(ub - 1.5, u - 6));
        y0 = 34 + (y0 - 34) * 0.75;
        ks = 0.45;
      }
      if (att && A.scr && A.scr.free && A.scr.t === t && p.line !== 'd') {
        u = Math.min(u, c0.faOffLine(t) - 0.6);
      }
      tx = fromU(t, u, c0);
      ty = clamp(y0 + (b.y - 34) * ks, 2, 66);
      if (att && p.line === 'd' && Math.abs(p.oy - 34) > 14 && toU(t, b.x, c0) > 50) {
        tx = fromU(t, clamp(toU(t, tx, c0) + 16, 0, 98), c0);
      }
      if (own && !att && p.line !== 'd') {
        const dB = hyp(p.x - b.x, p.y - b.y);
        if (dB < 15) {
          const w = 1 - dB / 15;
          tx += (b.x - tx) * 0.35 * w;
          ty += (b.y - ty) * 0.35 * w;
        }
      }
      if (M && M.fullTeam) {
        if (att && own && own !== p && own.team === t && p.line !== 'd') {
          const sp = c0.ambSupport(p, tx, ty, dt);
          if (sp) {
            tx = sp.x;
            ty = sp.y;
          }
        } else if (!att && own && p.line !== 'f') {
          const mk = c0.ambMark(p, tx, ty);
          if (mk) {
            tx = mk.x;
            ty = mk.y;
          }
        }
        if (att && own && own !== p && p.line !== 'd' && toU(t, tx, c0) > c0.faOffLine(t) - 0.3) {
          tx = fromU(t, c0.faOffLine(t) - 0.3, c0);
        }
      }
    }
    if (M && M.fullTeam && p.role !== 'gk' && !p.aslide && typeof tx === 'number' && typeof ty === 'number') {
      tx += Math.sin(A.t * 0.7 + p.ox * 0.9) * 2.4;
      ty += Math.cos(A.t * 0.55 + p.oy * 0.8) * 2.2;
      if (A.poss === t && p.line !== 'd') {
        tx += (t === 0 ? 1 : -1) * (2.5 + 2.5 * Math.sin(A.t * 0.35 + p.oy));
      }
    }
    spd *= (0.8 + ambOv(p, c0) / 300) * (1 - ambFat(p, c0));
    moveToPlayer(p, clamp(tx, 0.5, 104.5), clamp(ty, 0.5, 67.5), spd, dt, c0);
    p.x = clamp(p.x, 0, 105);
    p.y = clamp(p.y, 0, 68);
  }

  if (own && b.owner === own) {
    const sp = hyp(own.vx, own.vy);
    const fx = sp > 0.3 ? own.vx / sp : own.team === 0 ? 1 : -1;
    const fy = sp > 0.3 ? own.vy / sp : 0;
    b.x = own.x + fx * 0.55 + 0.2;
    b.y = own.y + fy * 0.55 + 0.25;
    b.z = 0;
    if (own.role === 'gk') {
      b.x = own.x + fx * 0.28;
      b.y = own.y + fy * 0.28 + 0.05;
      b.z = 1.1;
    }
    b.vx = own.vx;
    b.vy = own.vy;
    b.rot += sp * dt * 3;
    const scrO = !!(A.scr && A.scr.t === own.team);
    const lock = scrO && (A.scr.goal || !!A.scr.shot);
    if (own.role !== 'gk' && pr && pd < 0.85 && !lock && !(pr.tkcd > 0) && rand() < dt * 0.5) {
      c0.ambTackleWin(pr, own);
    }
  } else if (A.rs) {
    c0.ambRestart(dt);
  } else {
    const n = 4;
    const h = dt / n;
    for (let s = 0; s < n; s++) {
      stepPhys(b, h, c0);
      if (b.curve) {
        if (b.shot && !b.owner) b.vy += b.curve * h;
        else b.curve = 0;
      }
      b.kt += h;
      b.rot += hyp(b.vx, b.vy) * h * 2;
      if (b.shot && b.sg) {
        const gx = b.shotTeam === 0 ? 105.3 : -0.3;
        const T = (gx - b.x) / (b.vx || 1e-3);
        if (T > 0.03) b.vy = (b.shotY - b.y) / T;
      }
    }
    if (b.intended && b.z < 0.3 && hyp(b.vx, b.vy) < 1.5) b.intended = null;
    if (b.wallB) c0.faWall(A);
    if (b.shot && !b.sg && (b.kt > 2.2 || hyp(b.vx, b.vy) < 5)) b.shot = false;
    if (b.shot && b.sg) {
      if ((b.x > 104.7 || b.x < 0.3) && A.scr) {
        A.scr.done = 1;
        c0.NETS = 1;
        c0.NETY = b.y;
        c0.NETZ = clamp(b.z, 0.2, 2);
        c0.NETG = b.x > 52 ? 1 : -1;
        b.owner = null;
        b.vx = b.vy = b.vz = 0;
        b.shot = false;
        if (c0.GS === 'match') c0.sfx('net');
      }
    } else if (b.shot) {
      const gk = A.pl.find((q) => q.team !== b.shotTeam && q.role === 'gk');
      const onT = b.y > 30.6 && b.y < 37.4;
      if (
        hyp(gk.x - b.x, gk.y - b.y) < (b.free ? 0.8 : M && M.fullTeam ? 1.1 : 1.6) &&
        !((b.free || (M && M.fullTeam)) && b.z > 2.3)
      ) {
        ambGive(gk, gk.x, gk.y, c0);
        b.shot = false;
        if (c0.GS === 'match') c0.sfxQ('catch');
      } else if (
        (b.x < 0.8 || b.x > 104.2) &&
        b.free &&
        A.scr &&
        b.y > 30.66 &&
        b.y < 37.34 &&
        b.z < 2.44 &&
        !(Math.abs(gk.y - b.y) < 0.85 && b.z < (gk.adv ? 2.3 : 1.9))
      ) {
        A.scr.goal = 1;
        A.scr.done = 1;
        b.free = 0;
        c0.NETS = 1;
        c0.NETY = b.y;
        c0.NETZ = clamp(b.z, 0.2, 2);
        c0.NETG = b.x > 52 ? 1 : -1;
        b.owner = null;
        b.vx = b.vy = b.vz = 0;
        b.shot = false;
        if (c0.GS === 'match') c0.sfx('net');
      } else if (
        (b.x < 0.8 || b.x > 104.2) &&
        !onT &&
        b.free &&
        A.scr &&
        gk.adv &&
        Math.abs(gk.y - b.y) < 1.6 &&
        rand() < 0.6
      ) {
        b.free = 0;
        b.shot = false;
        gk.kick = 0.3;
        if (c0.GS === 'match') c0.sfxQ('catch');
        c0.faCorner(A.scr.t, b.y);
      } else if ((b.x < 0.8 || b.x > 104.2) && onT && b.free && A.scr && rand() < 0.4) {
        b.free = 0;
        b.shot = false;
        gk.kick = 0.3;
        if (c0.GS === 'match') c0.sfxQ('catch');
        c0.faCorner(A.scr.t, b.y);
      } else if (
        (b.x < 0.8 || b.x > 104.2) &&
        onT &&
        (!(M && M.fullTeam) || (Math.abs(gk.y - b.y) < 1.1 && b.z < 2.2))
      ) {
        b.vx = -b.vx * 0.25;
        b.vy = rr(-6, 6);
        b.vz = rr(1, 3);
        b.shot = false;
        b.kicker = gk;
        b.kt = 0;
        gk.kick = 0.3;
        if (c0.GS === 'match') c0.sfxQ('catch');
      }
    }
    if (
      M &&
      M.fullTeam &&
      b.shot &&
      (b.y < -0.3 ||
        b.y > 68.3 ||
        ((b.x < -0.3 || b.x > 105.3) && !(b.y > 30.6 && b.y < 37.4 && b.z < 2.5)))
    ) {
      b.shot = false;
    }
    if (!b.shot && (b.y < -0.3 || b.y > 68.3)) {
      const lt = b.kicker ? b.kicker.team : A.last;
      const t = A.scr && !A.scr.shot && !A.scr.free ? A.scr.t : 1 - lt;
      if (A.scr && A.scr.free && !A.scr.shot && t !== A.scr.t && !A.scr.recT) A.scr.recT = A.t;
      const y = b.y < 0 ? 0.05 : 67.95;
      const x = clamp(b.x, 3, 102);
      let q = null;
      let qd = 1e9;
      for (const p of A.pl) {
        if (p.team === t || p.role === 'gk' || (M && M.fullTeam && p === M.ftMe)) continue;
      }
      for (const p of A.pl) {
        if (p.team !== t || p.role === 'gk' || (M && M.fullTeam && p === M.ftMe)) continue;
        const d = hyp(p.x - x, p.y - y);
        if (d < qd) {
          qd = d;
          q = p;
        }
      }
      A.rs = { p: q, x, y, t0: A.t, thr: 1 };
      A.poss = t;
      return;
    } else if (!b.shot && (b.x < -0.3 || b.x > 105.3)) {
      const t = b.x < 0 ? 0 : 1;
      const gk = A.pl.find((q) => q.team === t && q.role === 'gk');
      A.rs = { p: gk, x: fromU(t, 5.5, c0), y: 34, t0: A.t };
      A.poss = t;
      return;
    }

    if (
      b.owner === null &&
      b.hdr &&
      A.scr &&
      A.scr.free &&
      !A.scr.shot &&
      hyp(b.hdr.x - b.x, b.hdr.y - b.y) < 2.2 &&
      b.z > 0.8 &&
      b.z < 2.4
    ) {
      c0.faHeader(b.hdr, A.scr.t);
    } else if (
      b.owner === null &&
      b.hdr &&
      A.scr &&
      A.scr.free &&
      !A.scr.shot &&
      hyp(b.hdr.x - b.x, b.hdr.y - b.y) < 1.7 &&
      b.z <= 0.8 &&
      b.kt > 0.25
    ) {
      c0.faVolley(b.hdr, A.scr.t);
    }
    if (b.owner === null) {
      for (const p of A.pl) {
        if (p === b.kicker && b.kt < 0.3) continue;
        if (p.role === 'gk' && !b.shot) continue;
        if (A.scr && !A.scr.shot && !A.scr.recT && !A.scr.free && p.team !== A.scr.t) continue;
        const d = hyp(p.x - b.x, p.y - b.y);
        const slow = hyp(b.vx, b.vy) < 7;
        const ft = !!(M && M.fullTeam);
        const ri0 =
          ft && p === M.ftMe
            ? slow
              ? 1.8
              : 1.15
            : b.intended === p
              ? 1.5
              : slow
                ? ft
                  ? 1.3
                  : 1.05
                : 0.8;
        if (d > ri0 || b.z > (b.intended === p ? 2.1 : 1.5)) continue;
        if (b.intended && p.team !== b.intended.team) {
          if (A.scr && A.scr.t === b.intended.team && !A.scr.recT && !A.scr.free) continue;
          if (b.chk.has(p)) continue;
          b.chk.add(p);
          if (
            rand() >
            (A.scr && A.scr.free && p.team !== A.scr.t
              ? 0.14 * Math.exp(-c0.faAdv(A.scr.t) / 20)
              : clamp(0.2 + (ambOv(p, c0) - ambOv(b.intended, c0)) / 250, 0.08, 0.4))
          ) {
            continue;
          }
        }
        if (b.shot) continue;
        if (A.scr && A.scr.free && p.team !== A.scr.t && !A.scr.recT && !A.scr.shot) {
          A.scr.recT = A.t;
        }
        if (A.scr && A.scr.free && A.scr.shot && p.team === A.scr.t && !A.scr.goal && (A.scr.reb || 0) < 2) {
          A.scr.shot = 0;
          A.scr.reb = (A.scr.reb || 0) + 1;
          A.scr.t0 = Math.max(A.scr.t0, A.t - 8);
        }
        if (b.offM === p && b.offT === p.team) {
          b.offM = null;
          c0.ambOffside(p);
          break;
        }
        b.offM = null;
        b.owner = p;
        p.hold = 0;
        p.holdT = rr(0.5, 1.5);
        A.poss = p.team;
        A.last = p.team;
        b.intended = null;
        break;
      }
    }
  }
}

export function longOn(ctx) {
  const c0 = getCtx(ctx);
  const { S, M } = c0;
  return !!(S && S.longM && M && !mgrMatch(c0) && !M.trial && M.comp !== 'train');
}

export function mnNow(ctx) {
  const c0 = getCtx(ctx);
  return Math.max(1, Math.min(120, Math.floor(c0.M.min) + 1));
}

export function tlAdd(t, me, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  M.tl = M.tl || [];
  M.tl.push({ t, m: mnNow(c0), me: me || M.pendMe || null });
  M.pendMe = null;
}

export function myAdd(k, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  M.my = M.my || [];
  if (M.my.length < 12) M.my.push({ k, m: mnNow(c0) });
}

export function ambAttack(t, goal, ctx) {
  const c0 = getCtx(ctx);
  const A = c0.AMB;
  if (!A) {
    if (goal) c0.evGoal(t);
    return;
  }
  if (A.rs) {
    A.rs = null;
    A.ball.thrHold = 0;
    for (const p of A.pl) {
      p.thrIn = 0;
      p.thrY = 0;
    }
  }
  const c =
    A.pl
      .filter((p) => p.team === t && p.line === 'm')
      .sort((a, b) => Math.abs(a.oy - 34) - Math.abs(b.oy - 34))[0] ||
    A.pl.find((p) => p.team === t && p.role !== 'gk');
  for (const p of A.pl) {
    if (p.role === 'gk') {
      p.x = fromU(p.team, 3, c0);
      p.y = 34;
      continue;
    }
    const u = toU(p.team, p.x, c0);
    p.x = fromU(
      p.team,
      p.team === t ? clamp(u, 30, 62) + (p.line === 'f' ? 8 : 0) : clamp(u, 8, 40),
      c0
    );
  }
  ambGive(c, fromU(t, rr(46, 56), c0), rr(20, 48), c0);
  c.holdT = rr(0.6, 1);
  const fr = goal === 'free';
  if (fr) goal = false;
  A.scr = {
    t,
    goal,
    free: fr ? 1 : 0,
    t0: A.t,
    shot: 0,
    end: 0,
    rec: !fr && !goal && rand() < 0.55,
    wing: fr && rand() < 0.4,
  };
  A.bias = t;
  c0.banner(c0.T(t ? 'oppChance' : 'chanceT'), '', 1.1);
  if (t) c0.sfx('whistle1');
}

export function ambScrTick(ctx) {
  const c0 = getCtx(ctx);
  const A = c0.AMB;
  const M = c0.M;
  const s = A && A.scr;
  if (!s) return false;
  if (s.recT && !s.done && A.t - s.recT > 1.8 && !s.fkk && !s.ck && !A.rs) s.done = 1;
  if (s.done) {
    A.scr = null;
    if (s.goal) c0.evGoal(s.t);
    else {
      M.wait = 0.6;
      setupAmb(M.k0, M.k1, 1 - s.t, c0);
    }
    return false;
  }
  if (s.goal && !s.shot && !s.force && A.t - s.t0 > 16) {
    s.force = 1;
    s.t0 = A.t - 10;
    return true;
  }
  if (A.t - s.t0 > (s.goal ? 16 : s.free ? (c0.faLive(A) ? 24 : 14) : 12)) {
    A.scr = null;
    if (s.goal) c0.evGoal(s.t);
    else M.wait = 0.3;
    return false;
  }
  return true;
}

export function simTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const { M, S, AMB, DECK } = c0;
  if (DECK && DECK.pause) return;
  {
    const f = c0.moFat();
    M.sta = Math.min(c0.staMax(f), (M.sta === undefined ? 1 : M.sta) + rdt * 0.06 * (1 - 0.35 * f));
  }
  if (ambScrTick(c0)) return;
  if (M.wait > 0) {
    M.wait -= rdt;
    return;
  }
  if (M.bench && !M.bench.in && M.min >= M.bench.sub) {
    M.bench.in = true;
    M.bench.b0 = M.sc[1];
    c0.banner('🔁 ' + c0.T('subInT'), c0.T('subInD', { m: M.bench.sub }), 2);
    c0.sfx('whistle1');
    M.wait = 1;
  }
  const prev = M.min;
  M.min += rdt * (mgrMatch(c0) ? 2.0 : 6.2 * c0.durSpd()) * M.fast;
  if (mgrMatch(c0) && AMB) {
    M.st2.poss[AMB.poss] += rdt;
    matchNoise(M.min - prev, c0);
    drainEnergy(M.min - prev, c0);
    if (Math.floor(M.min / 5) !== Math.floor(prev / 5)) renderFeed(c0);
  }
  if (!M.half && M.min >= 45) {
    M.min = 45;
    M.half = true;
    M.wait = 1.4;
    c0.banner(c0.T('half'), '', 1.3);
    c0.sfx('whistle2');
    feed('cm_half', { s: M.sc[0] + '-' + M.sc[1] }, 'hot', c0);
    c0.updSB();
    return;
  }
  while (M.ei < M.ev.length && M.ev[M.ei].m <= M.min) {
    const e = M.ev[M.ei++];
    if ((e.k === 'gu' || e.k === 'go' || e.k === 'va') && longOn(c0) && !M.skip) {
      M.min = e.m;
      c0.updSB();
      ambAttack(e.k === 'go' ? 1 : e.k === 'gu' ? 0 : e.t, e.k !== 'va', c0);
      return;
    }
    if (e.k === 'fa') {
      M.min = e.m;
      if (longOn(c0) && !M.skip && AMB) {
        c0.updSB();
        ambAttack(e.t, 'free', c0);
        return;
      }
      if (rand() < (M.faC ? M.faC[e.t] : 0.3)) {
        c0.evGoal(e.t);
        return;
      }
      continue;
    }
    if (e.k === 'va') continue;
    if (e.k === 'gu' || e.k === 'go') {
      M.min = e.m;
      c0.evGoal(e.k === 'gu' ? 0 : 1);
      return;
    }
    if (e.k === 'dc') {
      if (M.skip) continue;
      M.min = e.m;
      M.wait = 0.5;
      c0.updSB();
      c0.openDeck(c0.decisionDeck(e.id));
      c0.sfx('whistle1');
      return;
    }
    if (e.k === 'ch' || e.k === 'oc') {
      c0.fireChance(e);
      return;
    }
    if (e.k === 'inj') {
      if (M.skip) continue;
      const L = M.xi || c0.lineup();
      const p = pick(L.filter((q) => q.id !== 'me'));
      if (!p) continue;
      p.inj = ri(2, 5);
      M.injured = p;
      S.mgr.news.unshift({ k: 'inj', n: p.n, w: p.inj, r: S.round });
      M.min = e.m;
      M.wait = 0.5;
      c0.updSB();
      c0.sfx('ooh');
      feed('cm_inj', { a: c0.sname(p.n) }, 'bad', c0);
      c0.openDeck(c0.decisionDeck('inj'));
      return;
    }
    if (
      e.k === 'mo' &&
      M.skip &&
      S.pos === 'GK' &&
      c0.playsMoments() &&
      !c0.isMgr() &&
      !M.out &&
      !M.injDone &&
      !(M.bench && !M.bench.in) &&
      M.comp !== 'train'
    ) {
      M.min = e.m;
      if (rand() < gkSimP(c0)) {
        M.st.gc = (M.st.gc || 0) + 1;
        c0.evGoal(1);
        return;
      }
      if (rand() < 0.5) M.st.sv = (M.st.sv || 0) + 1;
      continue;
    }
    if (e.k === 'mo') {
      if (M.skip || M.redMe) continue;
      M.min = e.m;
      c0.startMoment(c0.pickMo());
      M.moN = (M.moN || 0) + 1;
      if (M.injMo === M.moN && c0.MO) {
        if (c0.MO.ai) M.injMo++;
        else c0.MO.injHere = 1;
      }
      c0.updSB();
      return;
    }
  }
  if (M.et && !M.et2 && M.min >= 105) {
    M.min = 105;
    M.et2 = true;
    M.wait = 1.4;
    c0.banner(c0.T('et2'), '', 1.3);
    c0.sfx('whistle2');
    c0.updSB();
    return;
  }
  if (M.min >= (M.et ? 121 : 91)) {
    M.min = M.et ? 120 : 90;
    c0.updSB();
    if (koTied(c0)) {
      if (!M.et) {
        etStart(c0);
        return;
      }
      c0.psoStart();
      return;
    }
    c0.finishMatch();
    return;
  }
  c0.updSB();
}

export function gkSimP(ctx) {
  const c0 = getCtx(ctx);
  const { S, M } = c0;
  const k = ['pac', 'dri', 'pos', 'pas', 'sho'].filter((x) => S.st[x] != null);
  const q = k.length ? k.reduce((s, x) => s + c0.statRaw(x), 0) / k.length : 60;
  return clamp(0.36 + ((M.oppStr || 60) - (M.us || 60)) / 120 - (q - 65) / 180, 0.12, 0.6);
}

export function koTied(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (!M || M.comp === 'train' || M.trial) return false;
  const [a, b] = M.sc;
  if (M.ko) return a === b;
  if (M.agg) return M.agg[0] + a === M.agg[1] + b;
  return false;
}

export function gkNoFreeGoals(ev, ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  if (
    !M ||
    c0.isMgr() ||
    S.pos !== 'GK' ||
    !c0.playsMoments() ||
    M.comp === 'train' ||
    M.out ||
    M.injDone ||
    (M.bench && !M.bench.in)
  ) {
    return ev;
  }
  return ev.filter((e) => e.k !== 'go' && !(e.k === 'fa' && e.t === 1));
}

export function etStart(ctx) {
  const c0 = getCtx(ctx);
  const { M, S } = c0;
  M.et = true;
  M.wait = 1.8;
  c0.banner('⏱️ ' + c0.T('etT'), c0.T('etD'), 2.2);
  c0.sfx('whistle2');
  c0.crowdRoar();
  const ev = gkNoFreeGoals(c0.chanceEvents(M.lu * 0.3, M.lo * 0.3, 3), c0).map((e) =>
    Object.assign(e, { m: Math.min(119, 90 + Math.round(((e.m - 3) / 86) * 29) + 1) })
  );
  if (
    c0.playsMoments() &&
    !c0.isMgr() &&
    !M.out &&
    !M.injDone &&
    !M.redMe &&
    !(M.bench && !M.bench.in) &&
    !M.skip
  ) {
    ev.push({ m: ri(94, 103), k: 'mo' });
    if (rand() < 0.6) ev.push({ m: ri(108, 118), k: 'mo' });
  }
  ev.sort((a, b) => a.m - b.m);
  M.ev = M.ev.slice(0, M.ei).concat(ev);
  c0.fa('extra_time', { comp: M.comp });
}
