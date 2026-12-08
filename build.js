const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// 1. Read the resolved www/index.html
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

function replaceExact(label, from, to) {
  if (!inlinedHtml.includes(from)) {
    throw new Error(`Falha ao aplicar transformação [${label}]: trecho esperado não encontrado em www/index.html`);
  }
  inlinedHtml = inlinedHtml.replace(from, to);
  console.log(`OK: ${label}`);
}

function replaceBlock(label, startMarker, endMarker, replacement, includeEnd = false) {
  const s = inlinedHtml.indexOf(startMarker);
  if (s === -1) {
    throw new Error(`Falha ao localizar início de [${label}]: ${startMarker}`);
  }
  const e = inlinedHtml.indexOf(endMarker, s);
  if (e === -1) {
    throw new Error(`Falha ao localizar fim de [${label}]: ${endMarker}`);
  }
  const endIdx = includeEnd ? e + endMarker.length : e;
  inlinedHtml = inlinedHtml.slice(0, s) + replacement + inlinedHtml.slice(endIdx);
  console.log(`OK: ${label}`);
}

// 3. Fase 1: utilitários matemáticos providos por src/core/
replaceExact(
  'Fase 1 (core math/rng)',
  'const rand=Math.random,ri=(a,b)=>a+Math.floor(rand()*(b-a+1)),rr=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;',
  '// Utilitários matemáticos providos por src/core/ via main.js (Fase 1)'
);

// 4. Fase 2: loop determinístico com engineStep
replaceExact(
  'Fase 2 (engineStep)',
  'try{frame(rdt);FERR=0}catch(e){frameErr(e)}',
  'try{engineStep(rdt,frame);FERR=0}catch(e){frameErr(e)}'
);

// 5. Fase 4: extrair input/keymap (11v11 keyboard & FTMAP/FTACT)
replaceBlock(
  'Fase 4 (input/keymap 11v11)',
  "var FTPICK=false,FTK={},FTJ=null,FTWANT=false,FTWIRED=false,FTMIN=10;",
  "function ftRelease(){if(!M||!M.ftCh)return;const pw=ftPower();M.ftCh=0;ftShoot(pw,null,!!(FTK.KeyC||GP.curve))}\naddEventListener('keydown',function(e){\n    if(!FTREB)return;\n    e.preventDefault();e.stopImmediatePropagation();\n    if(e.code!=='Escape'){FTMAP[FTREB]=e.code;try{localStorage.setItem('ft_keys',JSON.stringify(FTMAP))}catch(x){}}\n    FTREB=null;\n    try{closeDeckQuiet();openDeck(ftKeysDeck())}catch(x){}\n},true);",
  `var FTPICK=false,FTK=globalThis.__SL_INPUT.FTK,FTJ=null,FTWANT=false,FTWIRED=false,FTMIN=10;
var FTMAP=globalThis.__SL_INPUT.FTMAP,FTDEF=globalThis.__SL_INPUT.FTDEF,FTREB=null;
function ftCharge(){const p=M&&M.fullTeam&&M.ph==='play'&&M.ftMe;if(p&&AMB&&AMB.ball.owner===p&&!M.ftCh)M.ftCh=performance.now()}
function ftPower(){return clamp((performance.now()-M.ftCh)/900,0.25,1)}
function ftRelease(){if(!M||!M.ftCh)return;const pw=ftPower();M.ftCh=0;ftShoot(pw,null,!!(FTK.KeyC||GP.curve))}`,
  true
);

replaceBlock(
  'Fase 4 (input/keymap ftKeysDeck)',
  "var FTACT=[['shoot','Chutar']",
  "function ftMobDeck(){",
  `var FTACT=globalThis.__SL_INPUT.FTACT;
function ftKeyName(c){return globalThis.__SL_INPUT.ftKeyName(c)}
function ftKeysDeck(wait){return globalThis.__SL_INPUT.ftKeysDeck(wait,globalThis.__SL_CTX)}\n`,
  false
);

// 6. Fase 4: extrair input/gamepad (GPDEF, GPMAP, GPACT, gpTick, gpKeys, ftPadDeck)
replaceBlock(
  'Fase 4 (input/gamepad)',
  "var GPDEF={shoot:'b1'",
  "function ftCtlDeck(){",
  `var GPDEF=globalThis.__SL_INPUT.GPDEF,GPMAP=globalThis.__SL_INPUT.GPMAP,GP={},GPREB=null,GPBASE=null;
var GPACT=globalThis.__SL_INPUT.GPACT;
function gpPad(){return globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl?globalThis.__SL_CTX._gpCtrl.gpPad():globalThis.__SL_INPUT.gpPad(GP)}
function gpVal(p,c){return globalThis.__SL_INPUT.gpVal(p,c)}
function gpName(c){return globalThis.__SL_INPUT.gpName(c)}
function gpSave(){return globalThis.__SL_INPUT.gpSave(GPMAP)}
function gpRedraw(){if(globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl)globalThis.__SL_CTX._gpCtrl.gpRedraw()}
function ftPadDeck(wait){return globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl?globalThis.__SL_CTX._gpCtrl.ftPadDeck(wait):null}
function gpEv(t,code){return globalThis.__SL_INPUT.gpEv(t,code)}
function gpKeys(on,hit,x,y){if(globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl)globalThis.__SL_CTX._gpCtrl.gpKeys(on,hit,x,y)}\n`,
  false
);

// 7. Fase 4: extrair ui/minimap & input/touch (ftWire)
replaceBlock(
  'Fase 4 (ui/minimap & ftWire)',
  "function drawMinimap(){",
  "function ftSetup(){",
  `function drawMinimap(){return globalThis.__SL_UI.drawMinimap(globalThis.__SL_CTX)}
function ftWire(){return globalThis.__SL_INPUT.ftWire(globalThis.__SL_CTX)}\n`,
  false
);

// 8. Fase 4: extrair JOYF, ui/layoutEditor (joyLayout), input/touch (CTRL/btn*/joy*/slide*), ui/bar (drawBtnAim/drawJoyAim/drawJoy/drawSlide)
replaceBlock(
  'Fase 4 (JOYF & ui/layoutEditor)',
  "var JOYF={fix:0,sz:1};",
  "var RPLY=false;",
  `var JOYF=globalThis.__SL_INPUT.JOYF;
function saveJoyF(){return globalThis.__SL_INPUT.saveJoyF(globalThis.__SL_CTX)}
function joyR(){return globalThis.__SL_INPUT.joyR(H,JOYF)}
function joyBase(){return globalThis.__SL_INPUT.joyBase(CVL,W,H,JOYF)}
function joyGrab(p,id){return globalThis.__SL_INPUT.joyGrab(p,id,globalThis.__SL_CTX)}
function applyJoyF(){return globalThis.__SL_INPUT.applyJoyF(globalThis.__SL_CTX)}
let JLAY=null;
function joyLayout(){return globalThis.__SL_UI.joyLayout(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (input/touch ctrl & btnDown/Up)',
  "var CTRL='touch',BTNM=false,SLM=false;",
  "const HGS=5;",
  `const _ctrl0=globalThis.__SL_INPUT.loadCtrlMode(MOB);
var CTRL=_ctrl0.CTRL,BTNM=_ctrl0.BTNM,SLM=_ctrl0.SLM,JOY=null,JSH=null;
function setCtrl(k){return globalThis.__SL_INPUT.setCtrlMode(k,globalThis.__SL_CTX)}
function btnDown(kind){return globalThis.__SL_INPUT.btnDown(kind,globalThis.__SL_CTX)}
function btnAimY(){return globalThis.__SL_INPUT.btnAimY(globalThis.__SL_CTX)}
function btnUp(kind){return globalThis.__SL_INPUT.btnUp(kind,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/bar drawBtnAim & drawJoy)',
  "function drawBtnAim(){",
  "const SLX={",
  `function drawBtnAim(){return globalThis.__SL_UI.drawBtnAim(globalThis.__SL_CTX)}
function joyTick(){return globalThis.__SL_INPUT.joyTick(globalThis.__SL_CTX)}
function drawJoyAim(){return globalThis.__SL_UI.drawJoyAim(globalThis.__SL_CTX)}
function drawJoyAim0(){return globalThis.__SL_UI.drawJoyAim0(globalThis.__SL_CTX)}
function drawJoy(){return globalThis.__SL_UI.drawJoy(globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 4 (SLX & sx)',
  'const SLX={"name":{"pt":"Deslizar"},"helpT":{"pt":"Chute deslizando"},"helpD":{"pt":"Polegar esquerdo: mover o jogador.|Polegar direito: deslize na tela para chutar.|Direção = para onde você desliza.|Velocidade do deslize = força e altura.|Traço em curva = efeito na bola.|Deslize curto e rápido = passe."},"ok":{"pt":"Entendi"},"hint":{"pt":"Joystick: mover · deslize na tela: chutar (curto e rápido = passe) · depois toque na bola"},"cross":{"pt":"Corra até o círculo amarelo com o joystick e chegue antes do zagueiro, depois deslize para o gol"},"tr_shoot":{"pt":"Deslize na tela em direção ao alvo, depois toque na bola onde quer chutar"},"tr_pass":{"pt":"Deslize curto e rápido na direção do companheiro marcado"},"wait":{"pt":"Aguarde o início da jogada…"}};\nfunction sx(k){const o=SLX[k];return o[LANGS[LI]]||o.en}',
  'const SLX=globalThis.__SL_INPUT.SLX;\nfunction sx(k){return globalThis.__SL_INPUT.sx(k,globalThis.__SL_CTX)}'
);

replaceBlock(
  'Fase 4 (input/touch slide & joyPass/Shoot)',
  "const SLT={min:24,",
  "const spotGeom=()=>({x:96,y:H/2+20,r:60});",
  `const SLT=globalThis.__SL_INPUT.SLT;var SLD=null;
function slk(){return globalThis.__SL_INPUT.slk(H)}
function slWait(){return globalThis.__SL_INPUT.slWait(globalThis.__SL_CTX)}
function slideDown(p,id){return globalThis.__SL_INPUT.slideDown(p,id,globalThis.__SL_CTX)}
function slideMove(p){return globalThis.__SL_INPUT.slideMove(p,globalThis.__SL_CTX)}
function slideUp(p){return globalThis.__SL_INPUT.slideUp(p,globalThis.__SL_CTX)}
function drawSlide(){return globalThis.__SL_UI.drawSlide(globalThis.__SL_CTX)}
var MAIMT=null;function mAim(){if(!MAIMT||!MO||!MO.ball)return null;const b=MO.ball,dx=MAIMT.x-b.x,dy=MAIMT.y-b.y,l=hyp(dx,dy);return l<0.8?null:{x:dx/l,y:dy/l}}
function joyShotDir(){return globalThis.__SL_INPUT.joyShotDir(globalThis.__SL_CTX)}
function joyPass(lob){return globalThis.__SL_INPUT.joyPass(lob,globalThis.__SL_CTX)}
function joyShootDown(){return globalThis.__SL_INPUT.joyShootDown(globalThis.__SL_CTX)}
function joyShootUp(){return globalThis.__SL_INPUT.joyShootUp(globalThis.__SL_CTX)}\n`,
  false
);

// 9. Fase 4: extrair ui/panel (INS, teamEnergy, insMod, effMod, matchPitchHTML, subInDeck, benchDeck, subOutDeck, ambReform, ratingsHTML, speedCycle)
replaceBlock(
  'Fase 4 (ui/panel)',
  "function teamEnergy(){",
  "function ambNames(){",
  `const INS=globalThis.__SL_UI.INS;
function teamEnergy(){return globalThis.__SL_UI.teamEnergy(M)}
function insMod(){return globalThis.__SL_UI.insMod(M)}
function effMod(){return globalThis.__SL_UI.effMod(M)}
function matchPitchHTML(){return globalThis.__SL_UI.matchPitchHTML(globalThis.__SL_CTX)}
function subInDeck(i){return globalThis.__SL_UI.subInDeck(i,globalThis.__SL_CTX)}
function benchDeck(){return globalThis.__SL_UI.benchDeck(globalThis.__SL_CTX)}
function subOutDeck(pin){return globalThis.__SL_UI.subOutDeck(pin,globalThis.__SL_CTX)}
function ambReform(){return globalThis.__SL_UI.ambReform(globalThis.__SL_CTX)}
function ratingsHTML(){return globalThis.__SL_UI.ratingsHTML(globalThis.__SL_CTX)}
function speedCycle(){return globalThis.__SL_UI.speedCycle(globalThis.__SL_CTX)}\n`,
  false
);

// 10. Fase 4: extrair ui/hud (showMatchUI, sbSet, updSB, hud, toast, banner e botões HUD)
replaceExact(
  'Fase 4 (ui/hud showMatchUI)',
  "function showMatchUI(){$('bar').classList.add('hidden');$('hud').classList.add('hidden');$('sb').classList.remove('hidden');$('mbtn').classList.remove('hidden');$('ffB').classList.toggle('hidden',M.comp==='train'||mgrMatch());$('ffB').classList.remove('gold');$('ffB').textContent='⏩';const mm=mgrMatch();$('feed').classList.toggle('hidden',!mm);$('benchB').classList.toggle('hidden',!mm);$('benchB').textContent='📋 '+T('benchT');updSB()}",
  'function showMatchUI(){return globalThis.__SL_UI.showMatchUI(globalThis.__SL_CTX)}'
);

replaceBlock(
  'Fase 4 (ui/hud scoreboard & match buttons)',
  "$('pauseB').onclick=()=>{sfx('click');openPause()};",
  "// partita lunga",
  `function sbSet(h){return globalThis.__SL_UI.sbSet(h)}
function updSB(){return globalThis.__SL_UI.updSB(globalThis.__SL_CTX)}
$('phB').onclick=()=>{sfx('click');phHome()};
$('phone').addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b){if(e.target.id==='phone')phClose();return}const a=b.dataset.ph;sfx('click');if(a==='close')phClose();else if(a==='back'){PHV.who=null;PHV.typing=false;phRender()}else if(a==='o'){PHV.who=b.dataset.w;PHV.typing=false;const P=phS();if(P.un&&P.un[PHV.who]){delete P.un[PHV.who];save();phBadge()}phRender();phPlay(PHV.who)}else if(a==='pick')phPick(+b.dataset.i);else if(a==='inv'){PHV.inv=PHV.who;phRender()}else if(a==='invx'){PHV.inv=null;phRender()}else if(a==='invgo')invGo(PHV.who,b.dataset.k);else if(a==='act')phAct(b.dataset.a)});\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/bar updAct & touch action buttons)',
  "let ACTH='';",
  "const TJ=k=>",
  `let ACTH='';
function hwBtn(){return globalThis.__SL_UI.hwBtn(globalThis.__SL_CTX)}
function updAct(){return globalThis.__SL_UI.updAct(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/hud hud, toast, banner)',
  "function hud(){if(!S)return;",
  "let FT0=null;function titleFont(){",
  `function hud(){return globalThis.__SL_UI.hud(globalThis.__SL_CTX)}
function toast(x,ms){return globalThis.__SL_UI.toast(x,ms)}
function banner(a,b,dur){return globalThis.__SL_UI.banner(a,b,dur,globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 4 (ui/hud #st & #fsB handlers)',
  "$('st').addEventListener('click',e=>{if(e.target.closest('.bd')&&!DECK&&!CER){sfx('click');openDeck({title:T('bondT'),cards:[bondCard()]})}});\n$('fsB').onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}catch(e){}};",
  '// Handlers de #st e #fsB providos por src/ui/hud.js via __SL_BIND'
);

// 11. Injetar __SL_BIND(ctx) logo antes de bootStep('stad', ...)
const bindSnippet = `globalThis.__SL_BIND({
  get S(){return S},set S(v){S=v},
  get M(){return M},set M(v){M=v},
  get MO(){return MO},set MO(v){MO=v},
  get AMB(){return AMB},set AMB(v){AMB=v},
  get DECK(){return DECK},set DECK(v){DECK=v},
  get GS(){return GS},set GS(v){GS=v},
  get W(){return W},get H(){return H},get CVL(){return CVL},
  get g(){return g},get cv(){return cv},get cam(){return cam},
  get CAML(){return CAML},set CAML(v){CAML=v},
  get DECKX(){return DECKX},get CER(){return CER},
  get CTRL(){return CTRL},set CTRL(v){CTRL=v},
  get BTNM(){return BTNM},set BTNM(v){BTNM=v},
  get SLM(){return SLM},set SLM(v){SLM=v},
  get JOY(){return JOY},set JOY(v){JOY=v},
  get JSH(){return JSH},set JSH(v){JSH=v},
  get SLD(){return SLD},set SLD(v){SLD=v},
  get JOYF(){return JOYF},get JLAY(){return JLAY},set JLAY(v){JLAY=v},
  get ACTH(){return ACTH},set ACTH(v){ACTH=v},
  get FTJ(){return FTJ},set FTJ(v){FTJ=v},
  get FTWIRED(){return FTWIRED},set FTWIRED(v){FTWIRED=v},
  getFTREB:()=>FTREB,setFTREB:v=>{FTREB=v},
  getGP:()=>GP,setGP:v=>{GP=v},
  get LANGS(){return LANGS},get LI(){return LI},get META(){return META},
  get FORMS(){return FORMS},get CTRY(){return CTRY},get TRIAL(){return TRIAL},get WXI(){return WXI},
  get DEMOIN(){return DEMOIN},get SYN(){return SYN},
  T,esc,auResume,sfx,vib,save,saveMeta,fa,toast,openDeck,closeDeckQuiet,setBar,
  cpos,P3,vecToWorld,snowHalo,mAim,stat,canKick,mateHas,callBall,passTarget,bestPass,passMe,kickHead,kickMe,xhFire,setHint,simPath,kickParams,headParams,
  doFeint,doSlide,pressCall,
  ftCharge,ftRelease,ftPass,ftTackle,ftSwitch,ftDribble,ftShoot,ftCtlDeck,
  phBadge,faRole,mgrApplyBuilds,isMgr,mgrMatch,playsMoments,inCity,hwDate,OVR,flag,cmp,bonds,clubName,crestUrl,psoSum,
  lineup,slotList,sname,pfit,fmStr,morStr,skHTML,bench,doSub,ambForm,regenGoals,feedDeck,optionsDeck,openPause,bondCard,speedCycle,benchDeck
});\n`;

replaceExact(
  'Fase 4 (__SL_BIND)',
  "bootStep('stad',",
  bindSnippet + "bootStep('stad',"
);

// 12. Substituir script desktopV1 pela versão modularizada em src/input/keymap.js
replaceBlock(
  'Fase 4 (desktopV1)',
  '<script id="desktopV1">',
  '</script>',
  '<script id="desktopV1">if(globalThis.__SL_INPUT)globalThis.__SL_INPUT.initDesktopInput(window.SLB,globalThis.__SL_CTX);</script>',
  true
);

// 13. Escapar HTML e escrever src/legacy.js (mantido para referência)
function jsStringEscape(s) {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

fs.mkdirSync('src', { recursive: true });
const legacyJsContent = `// src/legacy.js — Conteúdo processado de www/index.html (Fase 4)
// Gerado automaticamente pelo build.js. Não editar manualmente.
export default \`${jsStringEscape(inlinedHtml)}\`;
`;
fs.writeFileSync('src/legacy.js', legacyJsContent, 'utf8');
console.log('src/legacy.js gerado:', Math.round(legacyJsContent.length / 1024), 'KB');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 14. Bundle com esbuild e injetar diretamente no HTML final em dist/index.html
async function build() {
  fs.mkdirSync('dist', { recursive: true });
  await esbuild.build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2017'],
    minify: true,
    sourcemap: false,
    outfile: 'dist/bundle.js',
  });

  const bundleJs = fs.readFileSync('dist/bundle.js', 'utf8');
  const headCloseIdx = inlinedHtml.indexOf('</head>');
  if (headCloseIdx === -1) {
    throw new Error('Tag </head> não encontrada no HTML');
  }
  const finalHtml =
    inlinedHtml.slice(0, headCloseIdx) +
    `<script>\n${bundleJs}\n</script>\n` +
    inlinedHtml.slice(headCloseIdx);

  fs.writeFileSync('dist/index.html', finalHtml, 'utf8');

  // Copiar assets estáticos de www/ para dist/ para funcionamento completo via HTTP ou standalone
  for (const dir of ['audio', 'escudos', 'fonts', 'img', 'phone', 'wiki', 'vendor']) {
    copyDirRecursive(path.join('www', dir), path.join('dist', dir));
  }
  if (fs.existsSync('www/privacy-policy.html')) {
    fs.copyFileSync('www/privacy-policy.html', 'dist/privacy-policy.html');
  }

  console.log('dist/bundle.js gerado:', Math.round(bundleJs.length / 1024), 'KB');
  console.log('dist/index.html gerado:', Math.round(finalHtml.length / 1024), 'KB');
  console.log('Build concluído com sucesso!');
}

build().catch((err) => {
  console.error('Build falhou:', err);
  process.exit(1);
});