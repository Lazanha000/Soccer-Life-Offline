// src/input/gamepad.js — Mapas de gamepad (Fase 4)
// Define GPMAP (Gamepad Mapping) e GPACT (Gamepad Actions).
// Exporta como globais para que o HTML original os encontre.

// GPDEF: defaults de gamepad (padrão genérico)
export const GPDEF = Object.assign(
  {},
  { shoot: 'b', pass: 'a', lob: 'y', tackle: 'x', swit: 'q', drib: 'f', sprint: 'shiftleft', up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', curve: 'l1', pause: 'start' }
);

// GPACT: labels para exibição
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
  ['right', 'Direita']
];

// Função para carregar GPMAP salvo ou usar defaults
export function loadGPMAP() {
  try {
    const saved = localStorage.getItem('ft_pad');
    if (saved) {
      const parsed = JSON.parse(saved);
      GPDEF.__assign(parsed);
      return;
    }
  } catch (e) {
    console.warn('Aviso: não foi possível carregar ft_pad do localStorage', e);
  }
  // Se nada for salvo, GPDEF já tem os defaults acima
}

// Chamar ao carregar o módulo para garantir que GPDEF tenha defaults
loadGPMAP();