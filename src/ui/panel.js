// src/ui/panel.js — Painel tático do treinador, formações, substituições e notas (Fase 4)
// Extrai INS, teamEnergy, insMod, effMod, matchPitchHTML, subInDeck, benchDeck, subOutDeck, ambReform, ratingsHTML e speedCycle.

import { clamp } from '../core/index.js';

export const INS = {
  press: ['low', 'mid', 'hi'],
  tempo: ['slow', 'mid', 'fast'],
  line: ['deep', 'mid', 'hi'],
};

const escFallback = (s) =>
  String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function teamEnergy(M) {
  if (!M || !M.en) return 1;
  const L = (M.xi || []).filter((p) => M.en[p.id] !== undefined);
  if (!L.length) return 1;
  return L.reduce((t, p) => t + M.en[p.id], 0) / L.length / 100;
}

export function insMod(M) {
  const i = (M && M.ins) || {};
  let a = 1;
  let d = 1;
  if (i.press === 'hi') {
    a *= 1.15;
    d *= 0.9;
  }
  if (i.press === 'low') {
    a *= 0.9;
    d *= 1.1;
  }
  if (i.tempo === 'fast') {
    a *= 1.1;
    d *= 0.95;
  }
  if (i.tempo === 'slow') {
    a *= 0.94;
    d *= 1.05;
  }
  if (i.line === 'hi') {
    a *= 1.06;
    d *= 0.9;
  }
  if (i.line === 'deep') {
    a *= 0.92;
    d *= 1.1;
  }
  if (i.long) {
    a *= 1.05;
    d *= 0.96;
  }
  if (i.waste) {
    a *= 0.7;
    d *= 0.72;
  }
  return { a, d };
}

export function effMod(M) {
  const dm = (M && M.dmod) || { a: 1, d: 1 };
  const im = insMod(M);
  const en = teamEnergy(M);
  const fa = 0.72 + 0.28 * en;
  const fd = 1.4 - 0.4 * en;
  return { a: dm.a * im.a * fa, d: dm.d * im.d * fd };
}

export function matchPitchHTML(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  const L = (M && M.xi) || (c.lineup ? c.lineup() : []);
  const sl = c.slotList ? c.slotList() : [];
  const sname = c.sname || ((n) => n);
  const esc = c.esc || escFallback;
  const X = { GK: 9, DF: 31, MF: 56, FW: 81 };
  let h =
    '<div class="pv"><i style="left:0;top:20%;width:16%;height:60%"></i><i style="right:0;top:20%;width:16%;height:60%"></i><i style="left:50%;top:0;height:100%;width:0"></i><i class="c"></i>';
  sl.forEach((q, i) => {
    const p = L[i];
    if (!p) return;
    const r = (M && M.rat && M.rat[p.id]) || 6;
    const e = M && M.en && M.en[p.id] !== undefined ? M.en[p.id] : 100;
    h +=
      '<button data-mslot="' +
      i +
      '" class="' +
      (r >= 7 ? 'ok' : r < 6 ? 'low' : '') +
      '" style="left:' +
      X[q.pos] +
      '%;top:' +
      ((q.k + 0.5) / q.n) * 100 +
      '%">' +
      esc(sname(p.n)) +
      '<br>' +
      r.toFixed(1) +
      (p.yc ? ' 🟨' : '') +
      '<i class="en"><b class="' +
      (e >= 60 ? 'g' : e >= 35 ? 'y' : 'r') +
      '" style="width:' +
      Math.round(e) +
      '%"></b></i></button>';
  });
  return h + '</div>';
}

export function ambReform(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const AMB = c.AMB;
  const S = c.S;
  if (!AMB || !(c.mgrMatch && c.mgrMatch()) || !S || !S.mgr) return;
  const F = c.ambForm ? c.ambForm(S.mgr.form) : [];
  AMB.pl
    .filter((p) => p.team === 0)
    .forEach((p, i) => {
      if (F[i]) {
        p.line = F[i][0];
        p.ox = F[i][1];
        p.oy = F[i][2];
      }
    });
}

export function ratingsHTML(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  const S = c.S;
  if (!M || !S || !S.mgr) return '<table class="fin"></table>';
  const xi = M.xi || (c.lineup ? c.lineup() : []);
  const L = xi.concat((M.subbed || []).map((id) => S.mgr.squad.find((p) => p.id === id)).filter((p) => p && !xi.includes(p)));
  const sname = c.sname || ((n) => n);
  const esc = c.esc || escFallback;
  const T = c.T || ((k) => k);
  let h = '<table class="fin">';
  for (const p of L) {
    const r = M.rat[p.id];
    if (r === undefined) continue;
    h +=
      '<tr><td>' +
      esc(sname(p.n)) +
      ' <small>' +
      esc(T('mp_' + p.pos)) +
      (M.en && M.en[p.id] !== undefined ? ' · ' + Math.round(M.en[p.id]) + '%' : '') +
      '</small>' +
      (p.mg ? ' ⚽' + p.mg : '') +
      (p.ma ? ' 👟' + p.ma : '') +
      (p.yc ? ' 🟨' : '') +
      (p.off ? ' 🟥' : '') +
      '</td><td class="' +
      (r >= 7 ? 'pos' : r < 6 ? 'neg' : '') +
      '">' +
      r.toFixed(1) +
      '</td></tr>';
  }
  return h + '</table>';
}

export function subInDeck(i, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  const T = c.T || ((k) => k);
  const esc = c.esc || escFallback;
  const pfit = c.pfit || (() => 0);
  const fmStr = c.fmStr || (() => '');
  const morStr = c.morStr || (() => '');
  const skHTML = c.skHTML || (() => '');
  const L = (M && M.xi) || (c.lineup ? c.lineup() : []);
  const out = L[i];
  if (!out) return benchDeck(c);
  const benchList = c.bench ? c.bench() : [];
  const cands = benchList
    .filter((p) => !(M.subbed || []).includes(p.id))
    .sort((a, b) => (b.pos === out.pos) - (a.pos === out.pos) || pfit(b) - pfit(a));

  return {
    title: T('benchT'),
    pause: true,
    rebuild: () => subInDeck(i, c),
    cards: [
      {
        art: 'player',
        data: { p: out },
        raw: true,
        title: T('subWho', { n: out.n }),
        text:
          esc(
            T('mp_' + out.pos) +
              ' · ' +
              T('rating') +
              ' ' +
              (M.rat[out.id] || 6).toFixed(1) +
              ' · ' +
              T('energyT') +
              ' ' +
              Math.round(M.en && M.en[out.id] !== undefined ? M.en[out.id] : 100) +
              '%'
          ) + skHTML(out),
        btns: cands
          .map((p) => ({
            l: '🔁 ' + p.n + ' · ' + T('mp_' + p.pos) + ' ' + p.ovr,
            d: fmStr(p) + ' ' + morStr(p) + ' ' + Math.round(p.mor),
            cls: p.pos === out.pos ? 'hot' : '',
            fn: () => {
              if ((M.subs || 0) >= 3) {
                if (c.toast) c.toast(T('subsDone'));
                return 'keep';
              }
              if (c.doSub) c.doSub(p, out);
              return { deck: benchDeck(c) };
            },
          }))
          .concat([{ l: '‹ ' + T('backT'), fn: () => ({ deck: benchDeck(c) }) }]),
      },
    ],
  };
}

export function subOutDeck(pin, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  const T = c.T || ((k) => k);
  const esc = c.esc || escFallback;
  const fmStr = c.fmStr || (() => '');
  const xi = (M && M.xi) || (c.lineup ? c.lineup() : []);
  const L = xi
    .filter((p) => p.id !== 'me' && !(M.subbed || []).includes(p.id))
    .sort((a, b) => (b.pos === pin.pos) - (a.pos === pin.pos) || (M.rat[a.id] || 6) - (M.rat[b.id] || 6));

  return {
    title: T('benchT'),
    pause: true,
    rebuild: () => subOutDeck(pin, c),
    cards: [
      {
        art: 'player',
        data: { p: pin },
        title: T('subOut', { n: pin.n }),
        text: esc(T('subOutD')),
        btns: L.map((o) => ({
          l: '⬅️ ' + o.n + ' · ' + T('mp_' + o.pos) + ' ' + o.ovr,
          d: T('rating') + ' ' + (M.rat[o.id] || 6).toFixed(1) + ' ' + fmStr(o),
          cls: o.pos === pin.pos ? 'hot' : '',
          fn: () => {
            if (c.doSub) c.doSub(pin, o);
            return { deck: benchDeck(c) };
          },
        })).concat([{ l: '‹ ' + T('backT'), fn: () => ({ deck: benchDeck(c) }) }]),
      },
    ],
  };
}

export function benchDeck(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const S = c.S;
  const M = c.M;
  const m = S.mgr;
  const T = c.T || ((k) => k);
  const esc = c.esc || escFallback;
  const FORMS = c.FORMS || {};
  const fmStr = c.fmStr || (() => '');
  const morStr = c.morStr || (() => '');
  const cards = [];
  const ins = M.ins || (M.ins = { press: 'mid', tempo: 'mid', line: 'mid', long: false, waste: false });

  cards.push({
    art: 'form',
    data: { f: m.form },
    title: T('onPitchT') + ' · ' + (M.subs || 0) + '/3',
    text: '<small>' + esc(T('onPitchD')) + '</small>' + matchPitchHTML(c),
    raw: true,
    wide: true,
    btns: [],
  });

  const cand = (c.bench ? c.bench() : []).filter((p) => !(M.subbed || []).includes(p.id)).slice(0, 8);
  cards.push({
    art: 'stats',
    title: T('subsT', { n: M.subs || 0 }),
    text: esc((M.subs || 0) >= 3 ? T('subsDone') : T('subIn')),
    btns:
      (M.subs || 0) >= 3
        ? []
        : cand.map((p) => ({
            l: '🔁 ' + p.n + ' · ' + T('mp_' + p.pos) + ' ' + p.ovr,
            d: fmStr(p) + ' ' + morStr(p) + ' ' + Math.round(p.mor),
            fn: () => ({ deck: subOutDeck(p, c) }),
          })),
  });

  cards.push({
    art: 'form',
    data: { f: m.form },
    cls: 'tac',
    title: T('tacticsT') + ' · ' + m.form,
    text: esc(T('benchFormD')),
    row: true,
    btns: Object.keys(FORMS).map((k) => ({
      l: k,
      cls: m.form === k ? 'hot' : '',
      fn: () => {
        if (m.form === k) {
          if (c.toast) c.toast(T('selT'));
          return 'keep';
        }
        m.form = k;
        ambReform(c);
        if (c.save) c.save();
        return 'refresh';
      },
    })),
  });

  cards.push({
    art: 'stats',
    title: T('mentT'),
    text: esc(T('mentD')),
    row: true,
    btns: ['def', 'bal', 'att'].map((k) => ({
      l: T('ment_' + k),
      cls: m.ment === k ? 'hot' : '',
      fn: () => {
        if (m.ment === k) {
          if (c.toast) c.toast(T('selT'));
          return 'keep';
        }
        m.ment = k;
        M.mod = effMod(M);
        if (c.regenGoals) c.regenGoals();
        if (c.save) c.save();
        return 'refresh';
      },
    })),
  });

  for (const k in INS) {
    cards.push({
      art: 'mic',
      title: T('ins_' + k),
      text: esc(T('insD_' + k)),
      row: true,
      btns: INS[k].map((v) => ({
        l: T('ins_' + k + '_' + v),
        cls: ins[k] === v ? 'hot' : '',
        fn: () => {
          if (ins[k] === v) {
            if (c.toast) c.toast(T('selT'));
            return 'keep';
          }
          ins[k] = v;
          M.mod = effMod(M);
          if (c.regenGoals) c.regenGoals();
          return 'refresh';
        },
      })),
    });
  }

  cards.push({
    art: 'mic',
    title: T('ins_more'),
    text: esc(T('insD_more')),
    btns: [
      {
        l: (ins.long ? '✅ ' : '⬜ ') + T('ins_long'),
        fn: () => {
          ins.long = !ins.long;
          M.mod = effMod(M);
          if (c.regenGoals) c.regenGoals();
          return 'refresh';
        },
      },
      {
        l: (ins.waste ? '✅ ' : '⬜ ') + T('ins_waste'),
        fn: () => {
          ins.waste = !ins.waste;
          M.mod = effMod(M);
          if (c.regenGoals) c.regenGoals();
          return 'refresh';
        },
      },
    ],
  });

  cards.push({
    art: 'how',
    cls: 'how',
    title: T('hlT'),
    text: esc(T('hlD')),
    row: true,
    btns: [
      {
        l: T('hlWatch'),
        cls: M.hl !== false ? 'hot' : '',
        fn: () => {
          M.hl = true;
          return 'refresh';
        },
      },
      {
        l: T('hlSkip'),
        cls: M.hl === false ? 'hot' : '',
        fn: () => {
          M.hl = false;
          return 'refresh';
        },
      },
    ],
  });

  cards.push({
    art: 'stats',
    title: T('ratingsT'),
    text: ratingsHTML(c),
    raw: true,
    btns: [{ l: '📰 ' + T('feedT'), fn: () => ({ deck: c.feedDeck ? c.feedDeck() : null }) }],
  });

  return { title: T('benchT'), pause: true, rebuild: () => benchDeck(c), cards };
}

export function speedCycle(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  if (!M || M.skip) return;
  const n = M.fast >= 8 ? 1 : M.fast >= 4 ? 8 : M.fast >= 2 ? 4 : 2;
  M.fast = n;
  if (c.META) c.META.spd = n;
  if (c.saveMeta) c.saveMeta();
  if (typeof document !== 'undefined') {
    const ffB = document.getElementById('ffB');
    if (ffB) {
      ffB.textContent = n + 'x';
      ffB.classList.toggle('gold', n > 1);
    }
  }
}