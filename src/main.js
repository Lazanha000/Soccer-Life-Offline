// src/main.js — Ponto de entrada do jogo (Fase 5)
// Expõe as funções puras de src/core/, o engine de timestep fixo de src/engine/,
// os módulos de src/input/ e src/ui/ (Fase 4), e os módulos de src/data/, src/audio/,
// src/persist/, src/ai/ e src/rules/ (Fase 5) no globalThis para o runtime do jogo.
import * as core from './core/index.js';
import { FIXED_DT, createFixedStepEngine } from './engine/index.js';
import * as input from './input/index.js';
import * as ui from './ui/index.js';
import * as data from './data/index.js';
import * as audio from './audio/index.js';
import * as persist from './persist/index.js';
import * as ai from './ai/index.js';
import * as rules from './rules/index.js';
import * as modes from './modes/index.js';

Object.assign(globalThis, {
  rand: core.rand,
  ri: core.ri,
  rr: core.rr,
  pick: core.pick,
  clamp: core.clamp,
  hyp: core.hyp,
  wrap: core.wrap,
  lerp: core.lerp,
  phys: core.phys,
  FIXED_DT,
});

// Engine de passo fixo persistente (reutilizado a cada frame)
let currentUpdateFn = null;
const engine = createFixedStepEngine((dt) => {
  if (currentUpdateFn) currentUpdateFn(dt);
});

globalThis.engineStep = (rdtReal, updateFn) => {
  currentUpdateFn = updateFn;
  engine.step(rdtReal);
};

globalThis.engineReset = () => {
  engine.reset();
};

// Módulos de Input (teclado, touch, gamepad)
globalThis.FTDEF = input.FTDEF;
globalThis.FTMAP = input.FTMAP;
globalThis.FTACT = input.FTACT;
globalThis.FTK = input.FTK;
globalThis.GPDEF = input.GPDEF;
globalThis.GPMAP = input.GPMAP;
globalThis.GPACT = input.GPACT;
globalThis.JOYF = input.JOYF;
globalThis.SLT = input.SLT;
globalThis.SLX = input.SLX;

// Módulos de UI (HUD, minimapa, barras, painel tático, editor de layout)
globalThis.HUD = ui.hud;
globalThis.MINIMAP = ui.drawMinimap;
globalThis.BAR = ui.updAct;
globalThis.PANEL = ui.benchDeck;

// Módulos da Fase 5 (data, audio, persist, ai, rules) + globais públicos
globalThis.LGS = data.LGS;
globalThis.LGF = data.LGF;
globalThis.FORMS = data.FORMS;
globalThis.POSW = data.POSW;
globalThis.WXP = data.WXP;
globalThis.WXK = data.WXK;
globalThis.WXI = data.WXI;
globalThis.BKFK = persist.BKFK;
globalThis.BKFH = persist.BKFH;
globalThis.VIBM = audio.VIBM;
globalThis.FAC = rules.FAC;
globalThis.vib = audio.vib;
globalThis.sfx = audio.sfx;
globalThis.crowdRoar = audio.crowdRoar;
globalThis.ambBrain = ai.ambBrain;
globalThis.ambSupport = ai.ambSupport;
globalThis.ambMark = ai.ambMark;
globalThis.faOffCheck = rules.faOffCheck;
globalThis.faOffLine = rules.faOffLine;

// Módulos da Fase 6 (modes: amb, mo, fullteam) + globais públicos
globalThis.moveTo = modes.moveTo;
globalThis.landView = modes.landView;
globalThis.drawAim = (ctx = globalThis.__SL_CTX) => modes.drawAim(ctx);
globalThis.startMoment = (type, mirror, ctx = globalThis.__SL_CTX) => modes.startMoment(type, mirror, ctx);
globalThis.moTick = (rdt, ctx = globalThis.__SL_CTX) => modes.moTick(rdt, ctx);
globalThis.updAmb = (dt, ctx = globalThis.__SL_CTX) => modes.updAmb(dt, ctx);
globalThis.simTick = (rdt, ctx = globalThis.__SL_CTX) => modes.simTick(rdt, ctx);
globalThis.updateFullTeam = (rdt, ctx = globalThis.__SL_CTX) => modes.updateFullTeam(rdt, ctx);
globalThis.startFullTeamMatch = (ctx = globalThis.__SL_CTX) => modes.startFullTeamMatch(ctx);

globalThis.__SL_INPUT = input;
globalThis.__SL_UI = ui;
globalThis.__SL_DATA = data;
globalThis.__SL_AUDIO = audio;
globalThis.__SL_PERSIST = persist;
globalThis.__SL_AI = ai;
globalThis.__SL_RULES = rules;
globalThis.__SL_MODES = modes;

let gpController = null;
let bound = false;

globalThis.__SL_BIND = (ctx) => {
  globalThis.__SL_CTX = ctx;
  if (ctx && 'WX' in ctx) {
    globalThis.WX = ctx.WX;
  }
  ctx.gpEv = input.gpEv;

  if (!gpController) {
    gpController = input.createGamepadController(ctx);
  }
  ctx._gpCtrl = gpController;

  if (!bound) {
    bound = true;
    input.wireKeyboard(ctx);
    gpController.start();
    input.wireActionButtons(ctx);
    ui.wireHudButtons(ctx);
    if (typeof addEventListener !== 'undefined') {
      addEventListener('resize', () => setTimeout(() => input.applyJoyF(ctx), 50));
      setTimeout(() => input.applyJoyF(ctx), 0);
    }
  }

  return { gpCtrl: gpController };
};
