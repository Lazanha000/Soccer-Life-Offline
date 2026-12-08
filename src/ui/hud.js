// src/ui/hud.js — HUD principal, placar (#sb), toast e banner (Fase 4)
// Preserva o HUD DOM idêntico ao da Fase 0.

const escFallback = (s) =>
  String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function getEl(id) {
  return typeof document !== 'undefined' ? document.getElementById(id) : null;
}

export function hud(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const S = c.S;
  if (!S) return;
  if (c.phBadge) c.phBadge();
  if (c.faRole) c.faRole();
  if (c.isMgr && c.isMgr() && c.mgrApplyBuilds) c.mgrApplyBuilds();

  const esc = c.esc || escFallback;
  const T = c.T || ((k) => k);
  const flag = c.flag || (() => '');
  const cmp = c.cmp || String;
  const OVR = c.OVR || (() => 0);
  const clubName = c.clubName || (() => '');
  const inCity = c.inCity || (() => false);
  const isMgr = c.isMgr || (() => false);
  const playsMoments = c.playsMoments || (() => false);
  const bonds = c.bonds || (() => ({ fam: 50, love: 50, team: 50 }));

  const st = getEl('st');
  if (st) {
    let bondsHtml = '';
    if (playsMoments()) {
      const B = bonds();
      const cls = (v) => (v >= 70 ? 'hi' : v >= 45 ? 'md' : 'lo');
      bondsHtml =
        '<span class="bd">👪<b class="' +
        cls(B.fam) +
        '">' +
        B.fam +
        '</b> ❤️<b class="' +
        cls(B.love) +
        '">' +
        B.love +
        '</b> 🤝<b class="' +
        cls(B.team) +
        '">' +
        B.team +
        '</b></span>';
    }
    st.innerHTML =
      (isMgr() && !inCity()
        ? '<span class="ov">👔 ' +
          Math.round(S.mgr.rep) +
          '</span><span>' +
          flag(S.nat) +
          ' ' +
          esc(S.name) +
          '</span><span>💰 ' +
          cmp(S.mgr.budget) +
          '</span>' +
          (S.mgr.pm ? '<span>OVR ' + OVR() + '</span>' : '')
        : '<span class="ov">OVR ' +
          OVR() +
          '</span><span>' +
          flag(S.nat) +
          ' ' +
          esc(S.name) +
          '</span><span>🪙 ' +
          cmp(S.coins) +
          '</span><span>👥 ' +
          cmp(S.fans) +
          '</span>' +
          bondsHtml) +
      '<span class="cl">' +
      esc(clubName(S.tier, S.club)) +
      ' · ' +
      esc(T('ageT', { n: S.age })) +
      '</span>';
  }
  if (c.setBar) c.setBar();
}

let toastTimer = 0;
export function toast(x, ms) {
  const t = getEl('toast');
  if (!t) return;
  t.classList.remove('low');
  t.textContent = x;
  t.classList.remove('hidden');
  t.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.style.opacity = 0;
  }, ms || 1800);
}

let bannerTimer = 0;
export function banner(a, b, dur, ctx = globalThis.__SL_CTX) {
  const e = getEl('ban');
  if (!e) return;
  const esc = (ctx && ctx.esc) || escFallback;
  e.innerHTML = '<b>' + esc(a) + '</b>' + (b ? '<small>' + esc(b) + '</small>' : '');
  e.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => e.classList.add('hidden'), (dur || 1.4) * 1000);
}

export function clearBannerTimer() {
  clearTimeout(bannerTimer);
}

export function sbSet(h) {
  const e = getEl('sb');
  if (!e) return;
  if (e._h !== h) {
    e._h = h;
    e.innerHTML = h;
  }
}

export function updSB(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  if (!M) return;
  const sbEl = getEl('sb');
  if (M.comp === 'demo') {
    if (sbEl) sbEl.classList.add('hidden');
    return;
  }
  const esc = c.esc || escFallback;
  const T = c.T || ((k) => k);
  const CTRY = c.CTRY || [];
  const TRIAL = c.TRIAL || [];
  const WXI = c.WXI || {};

  if (M.les && M.les.gk) {
    sbSet('<span class="tm">🧤 ' + esc(T('trialT')) + '</span><span class="mn">' + Math.min(M.les.i + 1, M.les.L.length) + '/' + M.les.L.length + '</span>');
    return;
  }
  if (M.les) {
    sbSet(
      '<span class="tm">' +
        esc(T('trialT')) +
        '</span><span class="mn">' +
        (({ pass: 2, shoot: 3, head: 4 })[(M.les.L[M.les.i] || {}).g] || 4) +
        '/4</span>'
    );
    return;
  }
  if (M.ctry) {
    sbSet('<span class="tm">' + esc(T('ctyT')) + '</span><span class="mn">' + Math.min(M.ctry.i + 1, CTRY.length) + '/' + CTRY.length + '</span>');
    return;
  }
  if (M.trial) {
    sbSet('<span class="tm">' + esc(T('trialT')) + '</span><span class="mn">' + (M.step + 1) + '/' + TRIAL.length + '</span>');
    return;
  }
  if (M.comp === 'train') {
    sbSet('<span class="tm">' + esc(T('train')) + ' · ' + esc(T('drill_' + M.drill)) + '</span><span class="mn">⭐ ' + M.succ + '</span>');
    return;
  }

  const h = M.home;
  const a = [M.usName, M.oppName];
  const kk = [M.k0, M.k1];
  const o = h ? [0, 1] : [1, 0];
  const ab = (n) => {
    const base = String(n)
      .replace(/^(FC|AC|Real|Inter|Union|Racing|Sporting|Olympique|Atlético|Deportivo|Dynamo) /, '')
      .slice(0, 3);
    return esc(base.upT ? base.upT() : base.toUpperCase());
  };
  const sbB = (idx) => {
    if (!M.abs && c.crestUrl) {
      const u = c.crestUrl({ name: a[idx] });
      if (u) return '<img class="crest sb-crest" src="' + u + '" alt="">';
    }
    return '<i style="background:' + kk[idx].sh + '"></i>';
  };
  const psoSum = c.psoSum || ((arr) => (arr || []).filter(Boolean).length);

  sbSet(
    '<span class="tm">' +
      sbB(o[0]) +
      (M.abs ? esc(M.abs[o[0]]) : ab(a[o[0]])) +
      '</span><span class="sc">' +
      M.sc[o[0]] +
      ' - ' +
      M.sc[o[1]] +
      '</span><span class="tm">' +
      (M.abs ? esc(M.abs[o[1]]) : ab(a[o[1]])) +
      sbB(o[1]) +
      '</span><span class="mn">' +
      (M.wx && M.wx !== 'clear' ? (WXI[M.wx] || '') + ' ' : '') +
      (M.pso
        ? '🎯 ' + psoSum(M.pso.K[o[0]]) + '-' + psoSum(M.pso.K[o[1]])
        : Math.min(M.et ? 120 : 90, Math.floor(M.min)) + "'") +
      '</span>'
  );
}

export function showMatchUI(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const M = c.M;
  const T = c.T || ((k) => k);
  const mm = c.mgrMatch ? c.mgrMatch() : false;
  const hide = (id, cond) => {
    const e = getEl(id);
    if (e) e.classList.toggle('hidden', !!cond);
  };
  hide('bar', true);
  hide('hud', true);
  hide('sb', false);
  hide('mbtn', false);
  hide('ffB', (M && M.comp === 'train') || mm);
  const ffB = getEl('ffB');
  if (ffB) {
    ffB.classList.remove('gold');
    ffB.textContent = '⏩';
  }
  hide('feed', !mm);
  hide('benchB', !mm);
  const benchB = getEl('benchB');
  if (benchB) benchB.textContent = '📋 ' + T('benchT');
  updSB(c);
}

export function wireHudButtons(ctx = globalThis.__SL_CTX) {
  if (typeof document === 'undefined') return;
  const c = ctx || {};
  const langB = getEl('langB');
  if (langB) {
    langB.onclick = () => {
      const DECK = c.DECK;
      if (DECK && DECK.pause) return;
      if (Date.now() - (c.DECKX || 0) < 450) return;
      if (c.openDeck && c.optionsDeck) c.openDeck(c.optionsDeck());
    };
  }
  const st = getEl('st');
  if (st) {
    st.addEventListener('click', (e) => {
      if (e.target.closest('.bd') && !c.DECK && !c.CER) {
        if (c.sfx) c.sfx('click');
        if (c.openDeck && c.bondCard && c.T) c.openDeck({ title: c.T('bondT'), cards: [c.bondCard()] });
      }
    });
  }
  const fsB = getEl('fsB');
  if (fsB) {
    fsB.onclick = () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      } catch (e) {}
    };
  }
  const camB = getEl('camB');
  if (camB) {
    camB.onclick = () => {
      const next = ((c.CAML || 0) + 1) % 5;
      c.CAML = next;
      try {
        localStorage.setItem('ps_cam5', String(next));
      } catch (e) {}
      if (c.sfx) c.sfx('click');
      if (c.T) toast('🎥 ' + c.T('camT') + ': ' + c.T('camL' + next));
      if (c.fa) c.fa('camera_zoom', { level: next, where: 'match' });
    };
  }
  const ffB = getEl('ffB');
  if (ffB) {
    ffB.onclick = () => {
      const M = c.M;
      if (!M || M.skip) return;
      if (c.mgrMatch && c.mgrMatch()) {
        if (c.speedCycle) c.speedCycle();
      } else {
        M.fast = M.fast > 1 ? 1 : 4;
        ffB.classList.toggle('gold', M.fast > 1);
      }
    };
  }
  const pauseB = getEl('pauseB');
  if (pauseB) {
    pauseB.onclick = () => {
      if (c.sfx) c.sfx('click');
      if (c.openPause) c.openPause();
    };
  }
  const feedEl = getEl('feed');
  if (feedEl) {
    feedEl.onclick = () => {
      const M = c.M;
      const DECK = c.DECK;
      if (M && c.mgrMatch && c.mgrMatch() && M.ph !== 'done' && !(DECK && DECK.pause)) {
        if (c.sfx) c.sfx('click');
        if (c.openDeck && c.feedDeck) c.openDeck(c.feedDeck());
      }
    };
  }
  const benchB = getEl('benchB');
  if (benchB) {
    benchB.onclick = () => {
      const M = c.M;
      const DECK = c.DECK;
      if (M && c.mgrMatch && c.mgrMatch() && M.ph !== 'done' && !(DECK && DECK.pause)) {
        if (c.sfx) c.sfx('click');
        if (c.openDeck && c.benchDeck) c.openDeck(c.benchDeck());
      }
    };
  }
}