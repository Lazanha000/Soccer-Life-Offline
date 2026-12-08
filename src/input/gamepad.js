// src/input/gamepad.js — Controle de gamepad (Fase 4)
// Extrai GPDEF, GPMAP, GPACT, leitura de botões/eixos, remapeamento e loop gpTick.

export const GPDEF = {
  shoot: 'b1',
  pass: 'b0',
  lob: 'b2',
  tackle: 'b1',
  swit: 'b4',
  drib: 'b3',
  sprint: 'b7',
  curve: 'b5',
  pause: 'b9',
  up: 'a1-',
  down: 'a1+',
  left: 'a0-',
  right: 'a0+',
};

export const GPACT = [
  ['shoot', 'Chutar'],
  ['pass', 'Passe rasteiro'],
  ['lob', 'Passe alto'],
  ['tackle', 'Desarme'],
  ['swit', 'Trocar jogador'],
  ['drib', 'Drible'],
  ['sprint', 'Correr'],
  ['curve', 'Chute com curva (segurar)'],
  ['pause', 'Pausa'],
  ['up', 'Cima'],
  ['down', 'Baixo'],
  ['left', 'Esquerda'],
  ['right', 'Direita'],
];

export const GPMAP = Object.assign({}, GPDEF);

export function loadGPMAP(target = GPMAP) {
  Object.assign(target, GPDEF);
  try {
    if (typeof localStorage !== 'undefined') {
      const sv = JSON.parse(localStorage.getItem('ft_pad') || 'null');
      if (sv && typeof sv === 'object') {
        for (const k in GPDEF) {
          if (typeof sv[k] === 'string') target[k] = sv[k];
        }
      }
    }
  } catch (e) {
    // Ignore malformed localStorage
  }
  return target;
}

export function gpSave(target = GPMAP) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ft_pad', JSON.stringify(target));
    }
  } catch (e) {
    // Ignore storage errors
  }
}

export function resetGPMAP(target = GPMAP) {
  Object.assign(target, GPDEF);
  gpSave(target);
  return target;
}

export function gpPad(GP = {}) {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
  const L = [...navigator.getGamepads()].filter((p) => p && p.connected);
  return L.find((p) => p.buttons.some((x) => x.pressed)) || L.find((p) => p.index === GP.idx) || L[0] || null;
}

export function gpVal(p, c) {
  if (!p || !c) return 0;
  if (c[0] === 'b') {
    const x = p.buttons[+c.slice(1)];
    return x ? x.value || (x.pressed ? 1 : 0) : 0;
  }
  const v = (p.axes[+c.slice(1, -1)] || 0) * (c.endsWith('-') ? -1 : 1);
  return v > 0 ? v : 0;
}

export function gpName(c) {
  if (!c) return '—';
  return c[0] === 'b' ? 'Botão ' + c.slice(1) : 'Eixo ' + c.slice(1, -1) + ' ' + c.slice(-1);
}

export function gpEv(t, code) {
  if (typeof document === 'undefined' || !document.body || typeof KeyboardEvent === 'undefined') return;
  document.body.dispatchEvent(new KeyboardEvent(t, { code, key: code, bubbles: true, cancelable: true }));
}

export function createGamepadController(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  let GP = {};
  let GPREB = null;
  let GPBASE = null;
  const GPSENT = {};
  let started = false;

  function gpRedraw() {
    if (c.closeDeckQuiet) c.closeDeckQuiet();
    if (c.openDeck) c.openDeck(ftPadDeck());
  }

  function ftPadDeck(wait) {
    const p = gpPad(GP);
    return {
      title: 'Controles',
      pause: true,
      isPause: true,
      cards: [
        {
          art: 'match',
          title: 'Controle (gamepad)',
          text:
            (wait
              ? '<b>Aperte o botão ou mova o analógico para "' + wait + '"</b> (Esc cancela)'
              : (p ? 'Conectado: ' + p.id.replace(/[<>&]/g, '') : 'Nenhum controle detectado. Conecte e aperte um botão.') +
                '<br>Escolha uma ação para trocar o botão.'),
          btns: [
            ...GPACT.map((a) => ({
              l: a[1] + ': ' + gpName(GPMAP[a[0]]),
              fn: () => {
                GPREB = a;
                GPBASE = null;
                return { deck: ftPadDeck(a[1]) };
              },
            })),
            {
              l: '♻ Restaurar padrão',
              fn: () => {
                GPREB = null;
                resetGPMAP(GPMAP);
                return { deck: ftPadDeck() };
              },
            },
            {
              l: '↩ Voltar',
              cls: 'hot',
              fn: () => {
                GPREB = null;
                return { deck: c.ftCtlDeck ? c.ftCtlDeck() : null };
              },
            },
          ],
        },
      ],
    };
  }

  function gpKeys(on, hit, x, y) {
    const modal = typeof document !== 'undefined' ? document.getElementById('modal') : null;
    const menu = modal ? !modal.classList.contains('hidden') : false;
    const want = {};
    const dirs = { ArrowLeft: x < -0.5, ArrowRight: x > 0.5, ArrowUp: y < -0.5, ArrowDown: y > 0.5 };
    for (const k in dirs) {
      if (dirs[k]) want[k] = !GPSENT[k];
    }
    const pairs = menu
      ? [
          ['pass', 'Enter'],
          ['shoot', 'Escape'],
        ]
      : [
          ['shoot', 'Space'],
          ['pass', 'KeyK'],
          ['lob', 'KeyU'],
          ['curve', 'KeyL'],
          ['drib', 'KeyF'],
          ['tackle', 'KeyX'],
          ['swit', 'KeyQ'],
          ['sprint', 'ShiftLeft'],
          ['pause', 'KeyP'],
        ];
    for (const [a, code] of pairs) {
      if (on[a]) want[code] = hit(a);
    }
    for (const code in GPSENT) {
      if (!(code in want)) {
        delete GPSENT[code];
        gpEv('keyup', code);
      }
    }
    for (const code in want) {
      if (want[code] && !GPSENT[code]) {
        GPSENT[code] = 1;
        gpEv('keydown', code);
      }
    }
  }

  function gpTick() {
    if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(gpTick);
    const p = gpPad(GP);
    if (!p) {
      GP = {};
      if (c.setGP) c.setGP(GP);
      return;
    }
    GP.idx = p.index;
    if (c.setGP) c.setGP(GP);

    if (GPREB) {
      if (!c.DECK) {
        GPREB = null;
        return;
      }
      const now = {
        b: p.buttons.map((x) => x.value || (x.pressed ? 1 : 0)),
        a: [...p.axes],
      };
      if (!GPBASE) {
        GPBASE = now;
        return;
      }
      let code = null;
      now.b.forEach((v, i) => {
        if (v < 0.3) GPBASE.b[i] = 0;
        else if (!code && v > 0.6 && !(GPBASE.b[i] > 0.3)) code = 'b' + i;
      });
      now.a.forEach((v, i) => {
        const d = v - GPBASE.a[i];
        if (!code && Math.abs(d) > 0.6 && Math.abs(v) > 0.6) code = 'a' + i + (v < 0 ? '-' : '+');
      });
      if (code) {
        GPMAP[GPREB[0]] = code;
        gpSave(GPMAP);
        GPREB = null;
        GP.lock = true;
        gpRedraw();
      }
      return;
    }

    if (GP.lock) {
      if (p.buttons.some((x) => x.pressed)) return;
      GP.lock = false;
    }

    const on = {};
    for (const a of GPACT) on[a[0]] = gpVal(p, GPMAP[a[0]]) > 0.5;
    const was = GP.on || on;
    const hit = (k) => on[k] && !was[k];
    GP.on = on;
    GP.sprint = on.sprint;
    GP.curve = on.curve;
    const std = p.mapping === 'standard';
    const dir = (k, i) => Math.max(gpVal(p, GPMAP[k]), std ? gpVal(p, 'b' + i) : 0);
    const x = dir('right', 15) - dir('left', 14);
    const y = dir('down', 13) - dir('up', 12);
    const l = Math.hypot(x, y);
    GP.move = l > 0.25 ? [x / l, y / l, Math.max(0.5, Math.min(1, l))] : null;
    if (c.setGP) c.setGP(GP);

    const M = c.M;
    const DECK = c.DECK;
    if (!(M && M.fullTeam && M.ph === 'play' && !(DECK && !DECK.pause))) {
      gpKeys(on, hit, x, y);
      return;
    }
    gpKeys({}, () => false, 0, 0);
    if (hit('pause')) {
      if (DECK) {
        if (c.closeDeckQuiet) c.closeDeckQuiet();
      } else if (c.openDeck && c.ftCtlDeck) {
        c.openDeck(c.ftCtlDeck());
      }
      return;
    }
    if (DECK && DECK.pause) return;
    const AMB = c.AMB;
    const own = AMB && AMB.ball.owner === M.ftMe;
    if (hit('shoot') && c.ftCharge) c.ftCharge();
    if (!on.shoot && was.shoot && c.ftRelease) c.ftRelease();
    if (hit('pass') && c.ftPass) c.ftPass(false);
    if (hit('lob') && c.ftPass) c.ftPass(true);
    if (hit('tackle') && !own && c.ftTackle) c.ftTackle();
    if (hit('swit') && c.ftSwitch) c.ftSwitch(false);
    if (hit('drib') && c.ftDribble) c.ftDribble();
  }

  function start() {
    if (started) return;
    started = true;
    if (typeof addEventListener !== 'undefined') {
      addEventListener(
        'keydown',
        (e) => {
          if (GPREB && e.code === 'Escape') {
            e.stopImmediatePropagation();
            GPREB = null;
            gpRedraw();
          }
        },
        true
      );
    }
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(gpTick);
    }
  }

  return {
    get GP() {
      return GP;
    },
    get GPREB() {
      return GPREB;
    },
    gpPad: () => gpPad(GP),
    gpVal,
    gpName,
    gpSave: () => gpSave(GPMAP),
    gpRedraw,
    ftPadDeck,
    gpTick,
    gpKeys,
    start,
  };
}

loadGPMAP();