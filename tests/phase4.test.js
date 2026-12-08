// tests/phase4.test.js — Testes dos módulos input/ e ui/ e integridade do dist/index.html (Fase 4)

const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

async function loadModules() {
  const input = await import('../src/input/index.js');
  const ui = await import('../src/ui/index.js');
  return { input, ui };
}

describe('Fase 4 — input/keymap', () => {
  test('FTDEF, FTMAP e FTACT possuem ações completas de teclado', async () => {
    const { input } = await loadModules();
    assert.strictEqual(input.FTDEF.shoot, 'KeyJ');
    assert.strictEqual(input.FTDEF.pass, 'KeyK');
    assert.strictEqual(input.FTDEF.lob, 'KeyL');
    assert.strictEqual(input.FTMAP.shoot, 'KeyJ');
    assert.ok(Array.isArray(input.FTACT) && input.FTACT.length === 11);
    assert.strictEqual(input.ftKeyName('ArrowUp'), '↑');
    assert.strictEqual(input.ftKeyName('Space'), 'Espaço');
    assert.strictEqual(input.ftKeyName('KeyW'), 'W');
  });

  test('ftKeysDeck gera deck de remapeamento válido', async () => {
    const { input } = await loadModules();
    const deck = input.ftKeysDeck(undefined, { setFTREB: () => {}, ftCtlDeck: () => null });
    assert.strictEqual(deck.title, 'Controles');
    assert.strictEqual(deck.pause, true);
    assert.ok(deck.cards[0].btns.length >= 13);
  });
});

describe('Fase 4 — input/gamepad', () => {
  test('GPDEF, GPMAP e GPACT possuem defaults corretos e leitura de botões/eixos', async () => {
    const { input } = await loadModules();
    assert.strictEqual(input.GPDEF.shoot, 'b1');
    assert.strictEqual(input.GPDEF.pass, 'b0');
    assert.strictEqual(input.GPDEF.up, 'a1-');
    assert.ok(Array.isArray(input.GPACT) && input.GPACT.length === 13);

    const mockPad = {
      buttons: [{ pressed: true, value: 1 }, { pressed: false, value: 0.25 }],
      axes: [-0.8, 0.4],
    };
    assert.strictEqual(input.gpVal(mockPad, 'b0'), 1);
    assert.strictEqual(input.gpVal(mockPad, 'b1'), 0.25);
    assert.ok(Math.abs(input.gpVal(mockPad, 'a0-') - 0.8) < 1e-6);
    assert.strictEqual(input.gpVal(mockPad, 'a0+'), 0);
    assert.strictEqual(input.gpName('b1'), 'Botão 1');
    assert.strictEqual(input.gpName('a1-'), 'Eixo 1 -');
  });
});

describe('Fase 4 — input/touch', () => {
  test('joyR, joyBase, joyGrab e slidePow funcionam com parâmetros reais', async () => {
    const { input } = await loadModules();
    const r = input.joyR(360, { fix: 0, sz: 1 });
    assert.strictEqual(r, Math.min(46, 360 * 0.13));

    const b = input.joyBase(0, 640, 360, { fix: 0, sz: 1 });
    assert.ok(Math.abs(b.x - 640 * 0.12) < 1e-6);
    assert.ok(Math.abs(b.y - 360 * 0.66) < 1e-6);

    const grabbed = input.joyGrab({ x: 80, y: 240 }, 1, { CVL: 0, W: 640, H: 360, JOYF: { fix: 0, sz: 1 }, BTNM: false });
    assert.ok(grabbed && grabbed.id === 1);

    const sld = {
      pts: [
        { x: 300, y: 200, t: 0 },
        { x: 380, y: 150, t: 100 },
      ],
      L: 94.34,
      pk: 0.94,
      dur: 100,
    };
    const pw = input.slidePow(sld, 360);
    assert.ok(pw >= 0.25 && pw <= 1);
    assert.strictEqual(input.slideIsPass({ L: 40, dur: 120 }, 360), true);
  });
});

describe('Fase 4 — ui/ (hud, minimap, bar, panel, layoutEditor)', () => {
  test('ui/panel calcula modificadores táticos e gera HTML do campo', async () => {
    const { ui } = await loadModules();
    const M = {
      ins: { press: 'hi', tempo: 'fast', line: 'mid', long: false, waste: false },
      dmod: { a: 1, d: 1 },
      xi: [{ id: 'p1', n: 'Silva', pos: 'GK', yc: 0 }],
      en: { p1: 100 },
      rat: { p1: 7.4 },
    };
    const mod = ui.effMod(M);
    assert.ok(mod.a > 1 && mod.d < 1);

    const html = ui.matchPitchHTML({
      M,
      slotList: () => [{ pos: 'GK', k: 0, n: 1 }],
      sname: (n) => n,
    });
    assert.ok(html.includes('data-mslot="0"'));
    assert.ok(html.includes('7.4'));
  });

  test('ui/minimap e ui/bar desenham sem erros em contexto 2D simulado', async () => {
    const { ui } = await loadModules();
    const ops = [];
    const g = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: '',
      textBaseline: '',
      save: () => ops.push('save'),
      restore: () => ops.push('restore'),
      fillRect: () => ops.push('fillRect'),
      strokeRect: () => ops.push('strokeRect'),
      beginPath: () => {},
      arc: () => {},
      ellipse: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      setLineDash: () => {},
      fill: () => ops.push('fill'),
      stroke: () => ops.push('stroke'),
      fillText: () => {},
      strokeText: () => {},
    };
    const me = { x: 50, y: 34, team: 0 };
    ui.drawMinimap({
      g,
      W: 640,
      M: { ftMe: me },
      AMB: { pl: [me, { x: 70, y: 20, team: 1 }], ball: { x: 52, y: 34 } },
      FTJ: { x0: 100, y0: 200, x: 120, y: 190 },
    });
    assert.ok(ops.includes('fillRect'));
    assert.ok(ops.includes('fill'));

    const pos = ui.xhPos({ el: 0.2, w: 3, dr: 1, k: 'h', ph: 0, ph2: 0, sg: 1, head: false });
    assert.ok(Number.isFinite(pos.Y) && Number.isFinite(pos.Z));
  });
});

describe('Fase 4 — dist/index.html integridade', () => {
  test('dist/index.html preserva HUD da Fase 0, os 3 inputs e não contém marcadores de conflito', () => {
    const distPath = path.join(__dirname, '..', 'dist', 'index.html');
    const html = fs.readFileSync(distPath, 'utf8');
    assert.ok(html.length > 1000000, 'dist/index.html deve conter o jogo completo');
    assert.ok(!html.includes('<<<<<<<') && !html.includes('>>>>>>>'), 'sem marcadores de conflito');
    for (const id of ['id="hud"', 'id="sb"', 'id="joyB"', 'id="act"', 'id="bar"', 'id="mbtn"']) {
      assert.ok(html.includes(id), `dist/index.html deve conter ${id}`);
    }
    for (const key of ['FTMAP', 'FTACT', 'GPMAP', 'GPACT', 'JOYF', 'joyLayout', 'drawMinimap', 'benchDeck']) {
      assert.ok(html.includes(key), `dist/index.html deve referenciar ${key}`);
    }
  });
});
