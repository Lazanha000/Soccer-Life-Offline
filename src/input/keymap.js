// src/input/keymap.js — Mapas de teclado (Fase 4)
// Define FTMAP (Free Team - 11v11) e FTACT (controles de teclado padrão).
// Exporta como globais para que o HTML original (src/legacy.js) os encontre.

// FTMAP: livremente personalizável via localStorage.getItem('ft_keys')
// Valores padrão (se nada for salvo):
export const FTDEF = Object.assign(
  {}, // será preenchido pelo build/HTML
  { shoot: 'KeyJ', pass: 'KeyK', lob: 'KeyL', tackle: 'KeyX', swit: 'KeyQ', drib: 'KeyF', sprint: 'ShiftLeft', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }
);

// FTACT: padrão para controles de tela (teclado + mouse/joypad referência)
export const FTACT = [
  ['shoot', 'Chutar'],
  ['pass', 'Passe rasteiro'],
  ['lob', 'Passe alto'],
  ['tackle', 'Desarme'],
  ['swit', 'Trocar jogador'],
  ['drib', 'Drible'],
  ['sprint', 'Correr'],
  ['up', 'Cima'],
  ['down', 'Baixo'],
  ['left', 'Esquerda'],
  ['right', 'Direita']
];

// Função para carregar FTMAP salvo ou usar defaults
export function loadFTMAP() {
  try {
    const saved = localStorage.getItem('ft_keys');
    if (saved) {
      const parsed = JSON.parse(saved);
      FTDEF.__assign(parsed); // cópia profunda aproximada
      return;
    }
  } catch (e) {
    console.warn('Aviso: não foi possível carregar ft_keys do localStorage', e);
  }
  // Se nada for salvo, FTDEF já tem os defaults acima
}

// Chamar ao carregar o módulo para garantir que FTDEF tenha defaults
loadFTMAP();