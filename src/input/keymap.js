// src/input/keymap.js — Controles de teclado e mouse desktop (Fase 4)
// Extrai FTMAP, FTDEF, FTACT, remapeamento de teclas, controles 11v11 e atalhos desktopV1.

export const FTDEF = {
  shoot: 'KeyJ',
  pass: 'KeyK',
  lob: 'KeyL',
  tackle: 'KeyX',
  swit: 'KeyQ',
  drib: 'KeyF',
  sprint: 'ShiftLeft',
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
};

export const FTACT = [
  ['shoot', 'Chutar'],
  ['pass', 'Passe rasteiro'],
  ['lob', 'Passe alto'],
  ['tackle', 'Desarme'],
  ['swit', 'Trocar jogador'],
  ['drib', 'Drible'],
  ['sprint', 'Correr'],
  ['up', 'Mover para cima'],
  ['down', 'Mover para baixo'],
  ['left', 'Mover para a esquerda'],
  ['right', 'Mover para a direita'],
];

export const FTMAP = Object.assign({}, FTDEF);
export const FTK = {};

export function loadFTMAP(target = FTMAP) {
  Object.assign(target, FTDEF);
  try {
    if (typeof localStorage !== 'undefined') {
      const sv = JSON.parse(localStorage.getItem('ft_keys') || 'null');
      if (sv && typeof sv === 'object') {
        for (const k in FTDEF) {
          if (typeof sv[k] === 'string') target[k] = sv[k];
        }
      }
    }
  } catch (e) {
    // Ignore malformed localStorage entries
  }
  return target;
}

export function saveFTMAP(target = FTMAP) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ft_keys', JSON.stringify(target));
    }
  } catch (e) {
    // Ignore storage errors
  }
}

export function resetFTMAP(target = FTMAP) {
  Object.assign(target, FTDEF);
  saveFTMAP(target);
  return target;
}

export function ftKeyName(c) {
  if (!c) return '';
  return (
    {
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
      ShiftLeft: 'Shift',
      ShiftRight: 'Shift dir.',
      ControlLeft: 'Ctrl',
      Space: 'Espaço',
    }[c] || String(c).replace(/^Key/, '').replace(/^Digit/, '')
  );
}

export function ftKeysDeck(wait, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  return {
    title: 'Controles',
    pause: true,
    isPause: true,
    cards: [
      {
        art: 'match',
        title: 'Teclado (PC)',
        text: wait
          ? '<b>Aperte a nova tecla para "' + wait + '"</b> (Esc cancela)'
          : 'Toque numa ação e aperte a nova tecla. As setas também movem.',
        btns: [
          ...FTACT.map((a) => ({
            l: a[1] + ': ' + ftKeyName(FTMAP[a[0]]),
            fn: () => {
              if (c.setFTREB) c.setFTREB(a[0]);
              return { deck: ftKeysDeck(a[1], c) };
            },
          })),
          {
            l: '♻ Restaurar padrão',
            fn: () => {
              resetFTMAP(FTMAP);
              return { deck: ftKeysDeck(undefined, c) };
            },
          },
          {
            l: '↩ Voltar',
            cls: 'hot',
            fn: () => {
              if (c.setFTREB) c.setFTREB(null);
              return { deck: c.ftCtlDeck ? c.ftCtlDeck() : null };
            },
          },
        ],
      },
    ],
  };
}

export function wireKeyboard(ctx = globalThis.__SL_CTX) {
  if (typeof addEventListener === 'undefined') return;
  const c = ctx || {};

  addEventListener('keydown', function (e) {
    FTK[e.code] = 1;
    const M = c.M;
    if (!(M && M.fullTeam && M.ph === 'play')) return;
    if (e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    if (e.code === FTMAP.shoot && c.ftCharge) c.ftCharge();
    if (e.code === FTMAP.pass && c.ftPass) c.ftPass(false);
    if ((e.code === FTMAP.lob || e.code === 'KeyU' || e.code === 'KeyE') && c.ftPass) c.ftPass(true);
    if (e.code === FTMAP.tackle && c.ftTackle) c.ftTackle();
    if ((e.code === FTMAP.swit || e.code === 'Tab') && c.ftSwitch) c.ftSwitch(false);
    if (e.code === FTMAP.drib && c.ftDribble) c.ftDribble();
  });

  addEventListener('keyup', function (e) {
    FTK[e.code] = 0;
    if (e.code === FTMAP.shoot && c.ftRelease) c.ftRelease();
  });

  addEventListener(
    'keydown',
    function (e) {
      const ftReb = c.getFTREB ? c.getFTREB() : null;
      if (!ftReb) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== 'Escape') {
        FTMAP[ftReb] = e.code;
        saveFTMAP(FTMAP);
      }
      if (c.setFTREB) c.setFTREB(null);
      try {
        if (c.closeDeckQuiet) c.closeDeckQuiet();
        if (c.openDeck) c.openDeck(ftKeysDeck(undefined, c));
      } catch (x) {
        // Ignore deck errors
      }
    },
    true
  );

  for (const t of ['keydown', 'keyup']) {
    addEventListener(
      t,
      (e) => {
        const ftReb = c.getFTREB ? c.getFTREB() : null;
        const M = c.M;
        const modal = typeof document !== 'undefined' ? document.getElementById('modal') : null;
        if (
          !e.isTrusted ||
          ftReb ||
          (M && M.fullTeam && M.ph === 'play') ||
          c.GS !== 'match' ||
          (modal && !modal.classList.contains('hidden'))
        ) {
          return;
        }
        const a = Object.keys(FTMAP).find((k) => FTMAP[k] === e.code && FTDEF[k] !== e.code);
        if (!a) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat && c.gpEv) c.gpEv(t, FTDEF[a]);
      },
      true
    );
  }
}

export const DESKTOP_MV = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export const DESKTOP_BT = {
  KeyJ: 'jsB',
  Space: 'jsB',
  KeyK: 'jpB',
  KeyL: 'jcB',
  KeyF: 'ftB',
  KeyX: 'tkB',
  ShiftLeft: 'spB',
  ShiftRight: 'spB',
  KeyC: 'cpB',
  KeyQ: 'swB',
  Tab: 'swB',
  KeyU: 'lpB',
  KeyE: 'lpB',
};

export const DESKTOP_HELPS = {
  pt: {
    t: 'Atalhos do teclado',
    r: [
      ['Mover', 'W A S D ou setas'],
      ['Chutar (segure = força, solte = chuta)', 'Espaço ou J'],
      ['Passe', 'K'],
      ['Efeito', 'L'],
      ['Correr', 'Shift'],
      ['Finta (perto do defensor)', 'F'],
      ['Carrinho (sem a bola)', 'X'],
      ['Pausa', 'P ou Esc'],
      ['Menus', '← → trocam de cartão · Enter confirma · Esc fecha · 1–9 escolhem'],
      ['Mouse', 'roda do mouse navega nos cartões · arraste a tela para mover a câmera'],
      ['Ajuda', 'H ou F1'],
    ],
  },
};

let desktopInitialized = false;

export function initDesktopInput(SLB = typeof window !== 'undefined' ? window.SLB : null, ctx = globalThis.__SL_CTX) {
  if (desktopInitialized || typeof document === 'undefined' || typeof window === 'undefined' || !SLB) return;
  desktopInitialized = true;

  let fine = false;
  try {
    fine = matchMedia('(any-pointer:fine)').matches;
  } catch (e) {
    fine = false;
  }
  const forced = /[?&]pc=1/.test(location.search);
  let isMob = false;
  try {
    isMob = !!SLB.MOB;
  } catch (e) {
    isMob = false;
  }
  if (!forced && (isMob || !fine)) return;

  const root = document.documentElement;
  root.classList.add('dk');
  const $ = (i) => document.getElementById(i);
  let held = {};
  const typing = (t) => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  const pt = /^pt/i.test(navigator.language || '');
  const vis = (el) => !!el && el.offsetParent !== null && !el.classList.contains('hidden');
  const fire = (id, type) => {
    const el = $(id);
    if (!vis(el)) return false;
    try {
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 99,
          pointerType: 'mouse',
          isPrimary: true,
        })
      );
    } catch (e) {
      return false;
    }
    return true;
  };
  const modalOpen = () => {
    const m = $('modal');
    return !!m && !m.classList.contains('hidden');
  };
  const minigame = () => {
    try {
      return !!(SLB.SKI || SLB.SURF || SLB.MG);
    } catch (e) {
      return false;
    }
  };
  const canMove = () => {
    try {
      const MO = SLB.MO;
      const M = SLB.M;
      return SLB.GS === 'match' && !!M && M.ph === 'mo' && !!MO && !MO.ai && !MO.res && !modalOpen() && !minigame();
    } catch (e) {
      return false;
    }
  };

  function releaseKbd() {
    try {
      const J = SLB.JOY;
      const MO = SLB.MO;
      if (J && J.id === 'kbd') {
        SLB.JOY = null;
        if (MO) {
          MO.meT = null;
          if (MO.ball.owner !== MO.me) MO.joyStop = true;
        }
      }
    } catch (e) {
      // Ignore bridge errors
    }
  }

  function loop() {
    try {
      let x = 0;
      let y = 0;
      for (const k in held) {
        if (held[k] && DESKTOP_MV[k]) {
          x += DESKTOP_MV[k][0];
          y += DESKTOP_MV[k][1];
        }
      }
      if ((x || y) && canMove()) {
        if (SLB.CTRL !== 'joy') SLB.CTRL = 'joy';
        const J = SLB.JOY;
        if (!J || J.id === 'kbd') {
          const B = SLB.joyBase();
          const r = SLB.joyR();
          const l = Math.hypot(x, y) || 1;
          const nx = B.x + (x / l) * r * 0.9;
          const ny = B.y + (y / l) * r * 0.9;
          if (J) {
            J.x = nx;
            J.y = ny;
          } else {
            SLB.JOY = { id: 'kbd', x0: B.x, y0: B.y, x: nx, y: ny, dir: null, fix: 1 };
          }
        }
      } else {
        releaseKbd();
      }
    } catch (e) {
      // Ignore loop errors
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function centerCard() {
    const cs = [].slice.call(document.querySelectorAll('#modal .cd')).filter(vis);
    if (!cs.length) return null;
    const mid = innerWidth / 2;
    let best = null;
    let bd = 1e9;
    cs.forEach((c) => {
      const r = c.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bd) {
        bd = d;
        best = c;
      }
    });
    return best;
  }

  function menuKey(e) {
    const c = e.code;
    if (c === 'Escape') {
      const hb = [].slice.call(document.querySelectorAll('#modal .mhead button')).filter(vis).pop();
      if (hb) {
        hb.click();
        return true;
      }
      return false;
    }
    if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'KeyA' || c === 'KeyD') {
      const l = c === 'ArrowLeft' || c === 'KeyA';
      const nb = document.querySelector('.nav.' + (l ? 'l' : 'r'));
      if (vis(nb)) {
        nb.click();
        return true;
      }
      const dk = document.querySelector('#modal .deck');
      if (dk) {
        dk.scrollBy({ left: (l ? -1 : 1) * Math.min(360, innerWidth * 0.4), behavior: 'smooth' });
        return true;
      }
      return false;
    }
    if (/^(Digit|Numpad)[1-9]$/.test(c)) {
      const n = +c.slice(-1) - 1;
      const pa = [].slice.call(document.querySelectorAll('#prs .prsA button')).filter(vis);
      if (pa[n]) {
        pa[n].click();
        return true;
      }
      const cd = centerCard();
      const bs = cd ? [].slice.call(cd.querySelectorAll('.btns button')).filter(vis) : [];
      if (bs[n]) {
        bs[n].click();
        return true;
      }
      return false;
    }
    if (c === 'Enter' || c === 'NumpadEnter') {
      let b = null;
      const card = modalOpen() ? centerCard() : null;
      if (card) b = card.querySelector('.btns .hot,.btns .gold');
      if (!b) b = [].slice.call(document.querySelectorAll('#prs .prsA button.hot,#prs .prsSkip')).filter(vis)[0];
      if (!b && !modalOpen()) b = [].slice.call(document.querySelectorAll('#bar button.hot')).filter(vis)[0];
      if (vis(b)) {
        b.click();
        return true;
      }
      return false;
    }
    return false;
  }

  let kbShoot = false;
  addEventListener('keydown', function (e) {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'F1' || e.key === '?' || e.code === 'KeyH') {
      toggleHelp();
      e.preventDefault();
      return;
    }
    if (e.code === 'Escape' && $('kbhelp') && !$('kbhelp').classList.contains('hidden')) {
      toggleHelp();
      e.preventDefault();
      return;
    }
    try {
      if (ctx && ctx.auResume) ctx.auResume();
    } catch (_) {}
    if (modalOpen() || ($('prs') && vis($('prs')))) {
      if (!e.repeat && menuKey(e)) e.preventDefault();
      return;
    }
    if (minigame()) return;
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
      const pb = $('pauseB');
      if (vis(pb) && SLB.GS === 'match') {
        pb.click();
        e.preventDefault();
        return;
      }
    }
    if (DESKTOP_MV[e.code]) {
      held[e.code] = 1;
      if (canMove()) e.preventDefault();
      return;
    }
    if (SLB.SLM && canMove() && (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK')) {
      e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'KeyK') SLB.joyPass();
        else {
          kbShoot = true;
          SLB.joyShootDown();
        }
      }
      return;
    }
    const id = DESKTOP_BT[e.code];
    if (id) {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (fire(id, 'pointerdown')) e.preventDefault();
      return;
    }
    if (e.code === 'Enter' && !e.repeat && menuKey(e)) e.preventDefault();
  });

  addEventListener('keyup', function (e) {
    delete held[e.code];
    if (kbShoot && (e.code === 'Space' || e.code === 'KeyJ')) {
      kbShoot = false;
      try {
        SLB.joyShootUp();
      } catch (_) {}
    }
    const id = DESKTOP_BT[e.code];
    if (id === 'jsB' || id === 'jcB') fire(id, 'pointerup');
  });

  const cvEl = $('cv');
  let msDown = false;
  function msOk() {
    try {
      const MO = SLB.MO;
      const M = SLB.M;
      return (
        SLB.GS === 'match' &&
        !!M &&
        M.ph === 'mo' &&
        !!MO &&
        !MO.ai &&
        !MO.res &&
        !MO.aim &&
        !MO.gkMode &&
        !MO.gkLive &&
        !MO.gk2 &&
        !MO.static &&
        !(MO.frozen > 0) &&
        SLB.CTRL === 'joy' &&
        !SLB.BTNM &&
        !SLB.SLM &&
        !modalOpen() &&
        !minigame()
      );
    } catch (e) {
      return false;
    }
  }
  function msGround(e) {
    const r = cvEl.getBoundingClientRect();
    return SLB.toGround(((e.clientX - r.left) * SLB.W) / r.width, ((e.clientY - r.top) * SLB.H) / r.height);
  }
  document.addEventListener(
    'pointermove',
    function (e) {
      if (e.pointerType !== 'mouse' || e.target !== cvEl) return;
      try {
        SLB.MAIMT = msOk() || msDown ? msGround(e) : null;
      } catch (_) {}
    },
    true
  );
  if (cvEl) {
    cvEl.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') {
        try {
          SLB.MAIMT = null;
        } catch (_) {}
      }
    });
    cvEl.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
  }
  document.addEventListener(
    'pointerdown',
    function (e) {
      if (e.pointerType !== 'mouse' || e.target !== cvEl || !msOk()) return;
      try {
        if (ctx && ctx.auResume) ctx.auResume();
      } catch (_) {}
      SLB.MAIMT = msGround(e);
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.button === 2) {
        SLB.joyPass();
        return;
      }
      if (e.button === 0) {
        msDown = true;
        SLB.joyShootDown();
      }
    },
    true
  );
  document.addEventListener(
    'pointerup',
    function (e) {
      if (e.pointerType !== 'mouse' || !msDown) return;
      msDown = false;
      try {
        SLB.joyShootUp();
      } catch (_) {}
    },
    true
  );
  addEventListener('blur', function () {
    held = {};
    releaseKbd();
    fire('jsB', 'pointerup');
    fire('jcB', 'pointerup');
    if (msDown) {
      msDown = false;
      try {
        SLB.joyShootUp();
      } catch (_) {}
    }
  });
  document.addEventListener(
    'wheel',
    function (e) {
      const t = e.target;
      if (!t || !t.closest) return;
      const dk = t.closest('.deck');
      if (!dk) return;
      const cd = t.closest('.cd');
      if (cd && cd.scrollHeight > cd.clientHeight + 4) {
        const top = cd.scrollTop <= 0 && e.deltaY < 0;
        const bot = cd.scrollTop + cd.clientHeight >= cd.scrollHeight - 1 && e.deltaY > 0;
        if (!top && !bot) return;
      }
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      dk.scrollLeft += e.deltaY * 1.1;
    },
    { passive: false }
  );

  const HELP = DESKTOP_HELPS.pt;
  function toggleHelp() {
    let h = $('kbhelp');
    if (!h) {
      h = document.createElement('div');
      h.id = 'kbhelp';
      h.className = 'hidden';
      h.innerHTML =
        '<div class="kbc"><div class="kbt">' +
        HELP.t +
        '</div>' +
        HELP.r.map((r) => '<div class="kbr"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') +
        '<button class="hot" id="kbx">OK</button></div>';
      const app = $('app');
      if (app) app.appendChild(h);
      h.addEventListener('click', function (ev) {
        if (ev.target === h || ev.target.id === 'kbx') toggleHelp();
      });
    }
    h.classList.toggle('hidden');
  }

  const uiBar = globalThis.__SL_UI && globalThis.__SL_UI.kbBar;
  const runKbBar = () => {
    if (uiBar) uiBar(SLB, modalOpen, minigame);
  };
  setInterval(runKbBar, 400);

  function addBtn() {
    const sp = document.querySelector('#hud .sp');
    if (!sp || $('kbB')) return;
    const b = document.createElement('button');
    b.id = 'kbB';
    b.className = 'dim';
    b.title = HELP.t;
    b.setAttribute('aria-label', HELP.t);
    b.textContent = '⌨';
    b.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
    });
    b.addEventListener('click', toggleHelp);
    sp.insertBefore(b, sp.firstChild);
  }
  addBtn();
  addEventListener('load', addBtn);

  try {
    if (!localStorage.getItem('ps_kbhint')) {
      localStorage.setItem('ps_kbhint', '1');
      setTimeout(function () {
        try {
          if (ctx && ctx.toast) {
            ctx.toast(pt ? 'Dica: aperte H para ver os atalhos do teclado' : 'Tip: press H to see keyboard shortcuts');
          }
        } catch (e) {}
      }, 2500);
    }
  } catch (e) {}
}

loadFTMAP();