// src/rules/penalties.js — Disputa de pênaltis (PSO) (Fase 5)
// Extraído de www/index.html preservando regras, morte súbita e UI originais.

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function psoSum(k) {
  return k.reduce((t, x) => t + (x ? 1 : 0), 0);
}

export function psoDecided(K) {
  const n0 = K[0].length;
  const n1 = K[1].length;
  const g0 = psoSum(K[0]);
  const g1 = psoSum(K[1]);
  if (n0 <= 5 && n1 <= 5) {
    if (g0 > g1 + 5 - n1) return 'W';
    if (g1 > g0 + 5 - n0) return 'L';
    if (n0 === 5 && n1 === 5 && g0 !== g1) return g0 > g1 ? 'W' : 'L';
    return null;
  }
  if (n0 === n1 && g0 !== g1) return g0 > g1 ? 'W' : 'L';
  return null;
}

export function psoP(t, ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  return clamp(0.75 + ((t ? M.oppStr : M.us) - (t ? M.us : M.oppStr)) / 250, 0.62, 0.86);
}

export function psoPmKick(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const S = c0 ? c0.S : globalThis.S;
  const isMgr = (c0 && c0.isMgr) || globalThis.isMgr || (() => false);
  return (
    isMgr() &&
    !!(S && S.mgr && S.mgr.pm) &&
    M.comp !== 'intl' &&
    M.comp !== 'nq' &&
    M.hl !== false &&
    (M.xi || []).some((p) => p && p.id === 'me')
  );
}

export function psoGkTxt(P) {
  if (psoDecided([P.K[0], P.K[1].concat([false])]) === 'W') return 'psoSave';
  if (psoDecided([P.K[0], P.K[1].concat([true])]) === 'L') return 'psoSaveMust';
  return '';
}

export function psoSimRest(P, ctx) {
  const c0 = getCtx(ctx);
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const K = [P.K[0].slice(), P.K[1].slice()];
  for (const s of P.q) if (!s.me) K[s.t].push(s.ok);
  let t = K[P.first].length > K[1 - P.first].length ? 1 - P.first : P.first;
  let guard = 0;
  while (!psoDecided(K) && guard++ < 60) {
    const ok = rand() < psoP(t, c0);
    K[t].push(ok);
    P.q.push({ t, ok });
    t = 1 - t;
  }
  P.res = psoDecided(K) || (rand() < 0.5 ? 'W' : 'L');
}

export function psoPanel(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const $ =
    (c0 && c0.$) ||
    (typeof document !== 'undefined' ? (id) => document.getElementById(id) : () => null);
  let e = $('pso');
  if (!e && typeof document !== 'undefined') {
    const ban = $('ban');
    if (ban && ban.parentNode) {
      e = document.createElement('div');
      e.id = 'pso';
      e.style.cssText =
        'position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:6;background:rgba(4,8,20,.82);border:2px solid var(--gold);border-radius:12px;padding:8px 14px;font:700 calc(var(--u)*1.7) Nunito,sans-serif;color:#fff;pointer-events:none;white-space:nowrap';
      ban.parentNode.appendChild(e);
    }
  }
  if (!e) return;
  const P = M && M.pso;
  if (!P || M.ph === 'mo') {
    e.classList.add('hidden');
    return;
  }
  e.classList.remove('hidden');
  const row = (t, n) => {
    const k = P.K[t];
    const cells = [];
    for (let i = 0; i < Math.max(5, k.length); i++) {
      cells.push(
        i < k.length
          ? k[i]
            ? '<b style="color:#3ddc4a">●</b>'
            : '<b style="color:#ff4a3a">✕</b>'
          : '<span style="opacity:.35">○</span>'
      );
    }
    return (
      '<div style="display:flex;gap:6px;align-items:center"><span style="min-width:4.5em">' +
      esc(n) +
      '</span>' +
      cells.join('') +
      '<span style="margin-left:6px;color:var(--gold)">' +
      psoSum(k) +
      '</span></div>'
    );
  };
  e.innerHTML = row(0, M.usName.slice(0, 14)) + row(1, M.oppName.slice(0, 14));
}

export function psoStart(ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const S = c0 ? c0.S : globalThis.S;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const pick = (c0 && c0.pick) || globalThis.pick || ((a) => a[0]);
  const clamp = (c0 && c0.clamp) || globalThis.clamp || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const playsMoments = (c0 && c0.playsMoments) || globalThis.playsMoments || (() => false);
  const isMgr = (c0 && c0.isMgr) || globalThis.isMgr || (() => false);
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const crowdTo = (c0 && c0.crowdTo) || globalThis.crowdTo || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);

  const pl =
    playsMoments() &&
    (!isMgr() || psoPmKick(c0)) &&
    !M.out &&
    !M.injDone &&
    !(M.bench && !M.bench.in) &&
    !M.skip;
  const gk = S.pos === 'GK';
  const first = pl && !gk ? 1 : rand() < 0.5 ? 0 : 1;
  const P = { K: [[], []], first, q: [], at: 2.4, gk, pl, live: false, res: null };
  M.pso = P;
  M.ph = 'pso';
  banner('🎯 ' + T('psoT'), '', 2.2);
  sfx('whistle2');
  crowdTo(0.3);
  fa('penalties', { comp: M.comp, play: pl ? 1 : 0 });

  if (pl && gk) {
    P.all = 1;
    P.mode = 'G';
  } else if (pl) {
    const mode = rand() < clamp(0.5 + (M.us - M.oppStr) / 100, 0.3, 0.7) ? 'A' : 'B';
    P.mode = mode;
    for (let tries = 0; tries < 400; tries++) {
      let U;
      let O;
      let nu;
      let no;
      if (!gk) {
        nu = 4;
        no = 5;
        if (mode === 'A') {
          U = rand() < 0.6 ? 4 : 3;
          O = U;
        } else {
          U = pick([2, 3, 3, 4, 4]);
          O = U + 1;
        }
      } else {
        nu = 5;
        no = 4;
        if (mode === 'A') {
          O = pick([2, 3, 3, 4]);
          U = O + 1;
        } else {
          O = rand() < 0.6 ? 4 : 3;
          U = O;
        }
      }
      const mk = (n, g) => {
        const a = Array(n).fill(true);
        let miss = n - g;
        while (miss > 0) {
          const i = Math.floor(rand() * n);
          if (a[i]) {
            a[i] = false;
            miss--;
          }
        }
        return a;
      };
      const A0 = mk(nu, U);
      const A1 = mk(no, O);
      const K = [[], []];
      const seq = [];
      let ok = true;
      for (let r = 0; r < 5 && ok; r++) {
        for (const t of [first, 1 - first]) {
          const src = t ? A1 : A0;
          if (K[t].length >= src.length) continue;
          K[t].push(src[K[t].length]);
          seq.push({ t, ok: K[t][K[t].length - 1] });
          if (psoDecided(K)) {
            ok = false;
            break;
          }
        }
      }
      if (ok) {
        P.q = seq.concat([{ me: 1 }]);
        break;
      }
    }
    if (!P.q.length) P.q = [{ me: 1 }];
  } else {
    psoSimRest(P, c0);
  }
  psoPanel(c0);
}

export function psoTick(rdt, ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const DECK = c0 ? c0.DECK : globalThis.DECK;
  const rand = (c0 && c0.rand) || globalThis.rand || Math.random;
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const crowdRoar = (c0 && c0.crowdRoar) || globalThis.crowdRoar || (() => {});
  const tifoGoal = (c0 && c0.tifoGoal) || globalThis.tifoGoal || (() => {});
  const sfx = (c0 && c0.sfx) || globalThis.sfx || (() => {});
  const finishMatch = (c0 && c0.finishMatch) || globalThis.finishMatch || (() => {});
  const startMoment = (c0 && c0.startMoment) || globalThis.startMoment || (() => {});
  const updSB = (c0 && c0.updSB) || globalThis.updSB || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const $ =
    (c0 && c0.$) ||
    (typeof document !== 'undefined' ? (id) => document.getElementById(id) : () => null);

  const P = M.pso;
  if (!P || (DECK && DECK.pause)) return;
  P.at -= rdt * (M.skip ? 4 : 1);
  if (P.at > 0) return;

  if (P.all && !P.res && !P.q.length) {
    const d = psoDecided(P.K);
    if (d) P.res = d;
    else if (P.K[0].length + P.K[1].length >= 40) psoSimRest(P, c0);
    else {
      const t = P.K[P.first].length > P.K[1 - P.first].length ? 1 - P.first : P.first;
      P.q.push(t === 1 ? { me: 1 } : { t: 0, ok: rand() < psoP(0, c0) });
    }
  }
  if (M.skip && P.q.length && P.q[0].me) {
    P.q.shift();
    psoSimRest(P, c0);
  }
  const s = P.q.shift();
  if (!s) {
    if (P.res && !P.endT) {
      P.endT = 1;
      const w = P.res === 'W';
      banner('🏆 ' + T('psoW', { t: w ? M.usName : M.oppName }), '', 2.4);
      if (w) {
        crowdRoar();
        tifoGoal();
      } else {
        sfx('bad');
      }
      P.at = 2.6;
      return;
    }
    if (P.endT) {
      const e = $('pso');
      if (e) e.classList.add('hidden');
      finishMatch();
    }
    return;
  }

  if (s.me) {
    const txt = P.all
      ? psoGkTxt(P)
      : P.gk
        ? P.mode === 'A'
          ? 'psoSave'
          : 'psoSaveMust'
        : P.mode === 'A'
          ? 'psoWin'
          : 'psoMust';
    const sub = txt ? T(txt) : '';
    banner('🎯 ' + T('psoT'), sub, 2.2);
    P.at = 99;
    setTimeout(() => {
      const curCtx = getCtx(ctx);
      const curM = curCtx ? curCtx.M : globalThis.M;
      if (!curM || curM.pso !== P) return;
      P.live = true;
      startMoment(P.gk ? 'penk' : 'pen');
      const mo = curCtx ? curCtx.MO : globalThis.MO;
      if (mo) {
        mo.rpDone = true;
        mo.pso = 1;
        if (!P.gk) mo.pl = mo.pl.filter((p) => p.me || p.role === 'gk');
        mo.clutch = false;
      }
      banner('🎯 ' + T('psoT'), sub, 1.6);
      psoPanel(curCtx);
    }, 2200);
    return;
  }

  P.K[s.t].push(s.ok);
  sfx(s.ok ? 'kick' : 'ooh');
  if (s.ok && s.t === 0) crowdRoar();
  if (
    P.K[1 - P.first].length === 5 &&
    P.K[P.first].length === 5 &&
    !psoDecided(P.K) &&
    !P.sd
  ) {
    P.sd = 1;
    banner(T('psoSD'), '', 1.4);
  }
  psoPanel(c0);
  updSB();
  P.at = 1.0;
}

export function psoAfterKick(r, ctx) {
  const c0 = getCtx(ctx);
  const M = c0 ? c0.M : globalThis.M;
  const crowdTo = (c0 && c0.crowdTo) || globalThis.crowdTo || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const banner = (c0 && c0.banner) || globalThis.banner || (() => {});
  const updSB = (c0 && c0.updSB) || globalThis.updSB || (() => {});
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const $ =
    (c0 && c0.$) ||
    (typeof document !== 'undefined' ? (id) => document.getElementById(id) : () => null);

  const P = M.pso;
  P.live = false;
  if (c0) c0.MO = null;
  else globalThis.MO = null;
  M.ph = 'pso';
  const hint = $('hint');
  if (hint) hint.classList.add('hidden');
  const mbtn = $('mbtn');
  if (mbtn) mbtn.classList.remove('hidden');
  crowdTo(0.3);

  if (P.gk && r === 'gksave') M.st.psv = (M.st.psv || 0) + 1;
  if (P.gk) P.K[1].push(r === 'conceded' || r === 'goal');
  else P.K[0].push(r === 'goal');

  fa('penalty_decisive', {
    gk: P.gk ? 1 : 0,
    mode: P.mode,
    ok: (P.gk ? !(r === 'conceded' || r === 'goal') : r === 'goal') ? 1 : 0,
  });

  P.q = [];
  P.res = psoDecided(P.K);
  if (!P.res && !P.all) psoSimRest(P, c0);
  if (P.all && !P.res && P.K[0].length === 5 && P.K[1].length === 5 && !P.sd) {
    P.sd = 1;
    banner(T('psoSD'), '', 1.4);
  }
  P.at = 1.2;
  psoPanel(c0);
  updSB();
}
