const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// 1. Read the original www/index.html
const originalHtml = fs.readFileSync('www/index.html', 'utf8');

// 2. Inline external scripts referenced by the HTML
function inlineExternalScripts(html) {
  const scriptRegex = /<script\s+src="([^"]+)"\s*><\/script>/g;
  return html.replace(scriptRegex, (match, src) => {
    const srcPath = path.join('www', src);
    if (fs.existsSync(srcPath)) {
      const content = fs.readFileSync(srcPath, 'utf8');
      return `<script>\n${content}\n</script>`;
    }
    console.warn(`Aviso: arquivo externo não encontrado: ${src}`);
    return match;
  });
}

let inlinedHtml = inlineExternalScripts(originalHtml);

// 3. Fase 1: remover a declaração local das consts utilitárias do HTML,
// pois elas agora são expostas como globais por src/main.js a partir de src/core/.
const utilDecl =
  'const rand=Math.random,ri=(a,b)=>a+Math.floor(rand()*(b-a+1)),rr=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;';
if (inlinedHtml.includes(utilDecl)) {
  inlinedHtml = inlinedHtml.replace(utilDecl, '// Utilitários matemáticos providos por src/core/ via main.js (Fase 1)');
  console.log('Declaração de utilitários removida do HTML (fornecida por src/core/)');
} else {
  console.warn('Aviso: declaração de utilitários não encontrada no HTML; mantendo original.');
}

// 3.5. Fase 2: substituir a chamada frame(rdt) no loop do jogo por
// engineStep(rdt, frame), que acumula o delta real e chama frame com FIXED_DT.
// Isso torna a física determinística independentemente do framerate.
const frameCall = 'try{frame(rdt);FERR=0}catch(e){frameErr(e)}';
if (inlinedHtml.includes(frameCall)) {
  inlinedHtml = inlinedHtml.replace(frameCall, 'try{engineStep(rdt,frame);FERR=0}catch(e){frameErr(e)}');
  console.log('Loop do jogo agora usa engineStep com timestep fixo (Fase 2)');
} else {
  console.warn('Aviso: chamada frame(rdt) no loop não encontrada; mantendo original.');
}

// 4. Escape the HTML for use as a JS string constant
function jsStringEscape(s) {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

// 5. Write src/legacy.js - the HTML as a JS module
fs.mkdirSync('src', { recursive: true });
const legacyJsContent = `// src/legacy.js — Conteúdo original de www/index.html embutido como string
// Gerado automaticamente pelo build.js na Fase 0. Não editar manualmente.
export default \`${jsStringEscape(inlinedHtml)}\`;
`;
fs.writeFileSync('src/legacy.js', legacyJsContent, 'utf8');
console.log('src/legacy.js gerado:', Math.round(legacyJsContent.length / 1024), 'KB');

// 6. Bundle com esbuild e criar dist/index.html
async function build() {
  const result = await esbuild.build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2017'],
    minify: true,
    sourcemap: false,
    outfile: 'dist/bundle.js',
  });

  // 7. Criar dist/index.html com template mínimo contendo canvas e bundle inline
  const bundleJs = fs.readFileSync('dist/bundle.js', 'utf8');
  const indexHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Soccer Life</title>
</head>
<body>
  <canvas id="cv" width="640" height="360" aria-label="Football pitch"></canvas>
  <script>${bundleJs}</script>
</body>
</html>`;

  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/index.html', indexHtml, 'utf8');
  console.log('dist/index.html gerado:', Math.round(indexHtml.length / 1024), 'KB');
  console.log('Build concluído com sucesso!');
}

build().catch(err => {
  console.error('Build falhou:', err);
  process.exit(1);
});