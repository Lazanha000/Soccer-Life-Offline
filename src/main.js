// src/main.js — Ponto de entrada do jogo (Fase 4)
// Expõe as funções puras de src/core/, o engine de timestep fixo de src/engine/,
// e os módulos extraídos de src/input/ e src/ui/ no globalThis para o runtime do jogo.
import * as core from './core/index.js';
import { FIXED_DT, createFixedStepEngine } from './engine/index.js';
import * as input from './input/index.js';
import * as ui from './ui/index.js';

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

globalThis.__SL_INPUT = input;
globalThis.__SL_UI = ui;

let gpController = null;
let bound = false;

globalThis.__SL_BIND = (ctx) => {
  globalThis.__SL_CTX = ctx;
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
