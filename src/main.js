// src/main.js — Ponto de entrada do jogo (Fase 2)
// Expõe as funções puras de src/core/ e o engine de timestep fixo de
// src/engine/ como globais para que o HTML original (ainda embutido em
// src/legacy.js) as encontre ao ser injetado, depois injeta o HTML.
import * as core from './core/index.js';
import { FIXED_DT, createFixedStepEngine } from './engine/index.js';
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

// Instância global do engine de passo fixo. O loop do HTML (modificado pelo
// build.js) chama engineStep(rdtReal, frame) para rodar a física com dt fixo.
const engine = createFixedStepEngine(() => {});
globalThis.engineStep = (rdtReal, updateFn) => {
  // Recria o engine com o updateFn atual a cada frame (o HTML passa frame).
  const stepEngine = createFixedStepEngine(updateFn);
  stepEngine.step(rdtReal);
};

document.open();
document.write(htmlContent);
document.close();
