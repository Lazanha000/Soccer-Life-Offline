// src/main.js — Ponto de entrada do jogo (Fase 4)
// Expõe as funções puras de src/core/ e o engine de timestep fixo de
// src/engine/, bem como as funções de input e UI de src/input/ e src/ui/
// para que o HTML original (ainda embutido em src/legacy.js) as encontre
// ao ser injetado, depois injeta o HTML.
import * as core from './core/index.js';
import { FIXED_DT, createFixedStepEngine } from './engine/index.js';
import * as input from './input/index.js';
import * as ui from './ui/index.js';
import htmlContent from './legacy.js';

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

// Engine de passo fixo
const engine = createFixedStepEngine(() => {});
globalThis.engineStep = (rdtReal, updateFn) => {
  const stepEngine = createFixedStepEngine(updateFn);
  stepEngine.step(rdtReal);
};

// Input globals (FTMAP, FTACT, GPMAP, GPACT)
globalThis.FTMAP = input.FTMAP;
globalThis.FTACT = input.FTACT;
globalThis.GPMAP = input.GPMAP;
globalThis.GPACT = input.GPACT;

// UI globals (hud, minimap, bar, panel)
globalThis.HUD = ui.hud;
globalThis.MINIMAP = ui.minimap;
globalThis.BAR = ui.bar;
globalThis.PANEL = ui.panel;
