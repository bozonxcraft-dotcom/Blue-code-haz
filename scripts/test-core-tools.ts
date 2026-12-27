import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {detectLanguage, formatCode} from '../src/lib/codeFormatter';
import {
  applyCssInline,
  bundleToSingleHtml,
  convertHtmlToJs,
  extractInlineCss,
  splitSingleHtml,
} from '../src/lib/codeConverter';
import {buildQrPayload, makeQrLabel, qrKindLabel} from '../src/lib/qrHelper';
import {classifyQrPayload, htmlToPlainText, plainTextToHtml} from '../src/lib/toolbox';
import {
  buildCapsToCtrlScript,
  buildDiagnosticScript,
  buildFnKeysScript,
  buildKeydConfigSample,
  buildLayoutScript,
  buildSwapAltSuperScript,
  buildUsbIdsIndex,
  parseLsusbOutput,
  PLATFORM_GUIDES,
  SAMPLE_LSUSB_OUTPUT,
} from '../src/lib/drivers';
import {
  buildPythonKeyboardDriver,
  CONTROLADORES_TRANSPARENCY_NOTICE,
  getOsFlowSteps,
  OPERATING_SYSTEMS,
  OS_NAMES,
  parseKeyMappings,
  parseVidPid,
} from '../src/lib/driversPro';
import {
  buildBuiltinModel,
  MODEL_3D_OPTIONS,
  parseObjText,
} from '../src/lib/graficador3d';
import {analyzeFileLinks} from '../src/lib/fileLinks';
import {
  AGENT_SPECIAL_SKILLS,
  ALL_AGENT_TOOLS,
  BLUE_CODET_TOOLS_INVENTORY,
  getEffectiveToolStatus,
} from '../src/lib/agentRegistry';
import {
  DEFAULT_CONVERTER_STATE,
  DEFAULT_QR_STATE,
  parseBackupFile,
  type QrState,
} from '../src/lib/storage';

let passed = 0;

function test(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// ---------- Formateador (O(n) sin API) ----------
test('Formateador: detectLanguage identifica JSON, HTML, CSS y JS', () => {
  assert.equal(detectLanguage('{"ok": true, "n": 1}'), 'json');
  assert.equal(detectLanguage('<!doctype html><html><body>Hola</body></html>'), 'html');
  assert.equal(detectLanguage('.card { color: #fff; display: flex; }'), 'css');
  assert.equal(detectLanguage('const total = (a, b) => a + b;'), 'js');
  assert.equal(detectLanguage('   '), 'html');
});

test('Formateador: JSON válido formatea/minifica e inválido devuelve error legible', () => {
  const pretty = formatCode('{"a":1,"b":[2,3]}', 'json', 'beautify', '2', false);
  assert.equal(pretty.error, undefined);
  assert.ok(pretty.output.includes('\n  "a": 1'));

  const mini = formatCode('{\n  "a": 1,\n  "b": 2\n}', 'json', 'minify', '2', false);
  assert.equal(mini.output, '{"a":1,"b":2}');

  const bad = formatCode('{sinComillas: 1}', 'json', 'beautify', '2', false);
  assert.ok(Boolean(bad.error), 'Se esperaba error legible para JSON inválido');
});

test('Formateador: CSS minify preserva comentarios dentro de cadenas y elimina los externos', () => {
  const res = formatCode('/* fuera */ .a { color: #fff; content: "/* keep */"; }', 'css', 'minify', '2', true);
  assert.equal(res.output, '.a{color:#fff;content:"/* keep */"}');

  const beau = formatCode('.a{color:#fff;content:"/* keep */";}', 'css', 'beautify', '2', false);
  assert.ok(beau.output.includes('color: #fff;'));
  assert.ok(beau.output.includes('content: "/* keep */";'));
});

test('Formateador: JS beautify/minify respeta else/catch y cadenas de texto', () => {
  const beau = formatCode(
    'function f(x){if(x){return 1;}else{return 2;}}try{f(1);}catch(e){console.log(e);}',
    'js',
    'beautify',
    '2',
    false,
  );
  assert.ok(beau.output.includes('} else {'), beau.output);
  assert.ok(beau.output.includes('} catch(e) {') || beau.output.includes('} catch (e) {'), beau.output);

  const mini = formatCode('// comentario\nconst u = "https://ejemplo.com/*no*/"; function add(a,b){return a+b;}', 'js', 'minify', '2', true);
  assert.ok(mini.output.includes('"https://ejemplo.com/*no*/"'));
  assert.ok(!mini.output.includes('// comentario'));
});

test('Formateador: HTML beautify maneja <style>, <script> y etiquetas normales', () => {
  const res = formatCode(
    '<div><style>.x{color:red;}</style><script>if(true){const a=1;}</script><p>hola</p></div>',
    'html',
    'beautify',
    '2',
    false,
  );
  assert.ok(res.output.includes('<style>'));
  assert.ok(res.output.includes('color: red;'));
  assert.ok(res.output.includes('<script>'));
  assert.ok(res.output.includes('<p>'));
  assert.ok(res.output.includes('hola'));
  assert.ok(res.output.includes('</p>'));
});

test('Formateador: entrada enorme (~150 KB) procesa en < 500 ms', () => {
  const jsBig = 'function calc(a,b){if(a>b){return a*b+1;}else{return a+b;}}\n'.repeat(2500);
  const cssBig = '.card{display:flex;padding:12px;color:#fff;background:#111;content:"/* ok */";}\n'.repeat(1900);
  const htmlBig = '<section class="card"><h2>Titulo</h2><p>Texto <span>dato</span></p></section>\n'.repeat(1700);

  for (const [label, sample, lang] of [
    ['js', jsBig, 'js'],
    ['css', cssBig, 'css'],
    ['html', htmlBig, 'html'],
  ] as const) {
    const b = formatCode(sample, lang, 'beautify', '2', false);
    const m = formatCode(sample, lang, 'minify', '2', true);
    assert.ok(b.elapsedMs < 500, `${label} beautify tardó ${b.elapsedMs} ms`);
    assert.ok(m.elapsedMs < 500, `${label} minify tardó ${m.elapsedMs} ms`);
  }
});

// ---------- Convertidor ----------
test('Convertidor: unir y separar HTML/CSS/JS mantiene las tres capas', () => {
  const bundled = bundleToSingleHtml('<h1>Hola</h1>', 'h1 { color: blue; }', 'console.log("ok");', 'Mi Prueba');
  assert.ok(bundled.includes('<title>Mi Prueba</title>'));
  assert.ok(bundled.includes('<h1>Hola</h1>'));
  assert.ok(bundled.includes('h1 { color: blue; }'));
  assert.ok(bundled.includes('console.log("ok");'));

  const split = splitSingleHtml(bundled);
  assert.ok(split.html.includes('<h1>Hola</h1>'));
  assert.ok(split.css.includes('h1 { color: blue; }'));
  assert.ok(split.js.includes('console.log("ok");'));
});

test('Convertidor: HTML a JS en los 3 estilos y CSS inline ↔ bloque', () => {
  assert.ok(convertHtmlToJs('<div class="a">Hola</div>', 'template').includes('htmlTemplate'));
  // En Node sin DOMParser, el modo 'dom' cae con seguridad a 'template'; en navegador genera createElement
  const domOut = convertHtmlToJs('<p>Hola</p>', 'dom');
  assert.ok(domOut.includes('htmlTemplate') || domOut.includes('createElement'));
  assert.ok(convertHtmlToJs('<p>Hola</p>', 'inner-html').includes('innerHTML'));

  const inlined = applyCssInline('<p class="nota">Hola</p>', '.nota { color: red; font-size: 14px; }');
  assert.ok(typeof inlined.output === 'string' && inlined.output.includes('Hola'));

  const extracted = extractInlineCss('<p style="color: red; font-size: 14px;">Hola</p>');
  assert.ok(typeof extracted.html === 'string' && extracted.html.includes('Hola'));
});

// ---------- Generador QR y Navaja ----------
test('QR: construye payloads válidos para texto, Wi-Fi, correo, teléfono y WhatsApp', () => {
  const base: QrState = {...DEFAULT_QR_STATE};
  assert.equal(buildQrPayload({...base, kind: 'text', text: 'https://bluecodet.local'}), 'https://bluecodet.local');
  assert.equal(
    buildQrPayload({...base, kind: 'wifi', wifiSsid: 'MiRed', wifiPassword: 'clave123', wifiSecurity: 'WPA'}),
    'WIFI:T:WPA;S:MiRed;P:clave123;;',
  );
  assert.ok(buildQrPayload({...base, kind: 'email', emailTo: 'hola@ejemplo.com', emailSubject: 'Test'}).startsWith('mailto:hola@ejemplo.com'));
  assert.equal(buildQrPayload({...base, kind: 'phone', phone: '+573001234567'}), 'tel:+573001234567');
  assert.ok(buildQrPayload({...base, kind: 'whatsapp', waPhone: '+57 300 123 4567', waMessage: 'Hola'}).startsWith('https://wa.me/573001234567'));
  assert.ok(qrKindLabel('wifi').length > 0);
  assert.ok(makeQrLabel({...base, kind: 'wifi', wifiSsid: 'Casa'}).includes('Casa'));
});

test('Navaja: conversión HTML ↔ texto y clasificación segura de QR', () => {
  assert.equal(htmlToPlainText('<p>Hola <b>mundo</b></p>').trim(), 'Hola mundo');
  assert.ok(plainTextToHtml('Linea 1\n\nLinea 2').includes('<p>Linea 1</p>'));
  assert.equal(classifyQrPayload('https://sitio.com').kind, 'Enlace seguro');
  assert.ok(Boolean(classifyQrPayload('https://bit.ly/demo').warning));
  assert.ok(Boolean(classifyQrPayload('http://inseguro.com').warning));
  assert.equal(classifyQrPayload('WIFI:T:WPA;S:Red;P:1234;;').kind, 'Wi-Fi');
});

test('Respaldo JSON: parseBackupFile valida estructura y rechaza JSON inválido', () => {
  assert.throws(() => parseBackupFile('no-es-json'));
  const sample = JSON.stringify({
    app: 'Blue Codet',
    schemaVersion: 1,
    exportedAt: '2026-12-24T00:00:00.000Z',
    theme: 'dark',
    converter: DEFAULT_CONVERTER_STATE,
    qr: DEFAULT_QR_STATE,
    legal: {country: 'EU'},
  });
  const parsed = parseBackupFile(sample);
  assert.equal(parsed.theme, 'dark');
  assert.equal(parsed.legal?.country, 'EU');
});

// ---------- Bolsa de Valores híbrida, cabeceras e higiene ----------
test('Bolsa de Valores: archivos PWA, 6 empresas integradas, 4 fuentes y cero CDNs externos', () => {
  const bolsaDir = path.resolve('public/bolsa');
  const html = fs.readFileSync(path.join(bolsaDir, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(bolsaDir, 'sw.js'), 'utf8');
  const manifestRaw = fs.readFileSync(path.join(bolsaDir, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw) as {name: string; start_url: string; icons: Array<{src: string}>};

  assert.ok(manifest.name.includes('Bolsa'));
  assert.equal(manifest.start_url, './index.html');
  assert.ok(fs.existsSync(path.join(bolsaDir, 'icon.svg')));
  assert.ok(sw.includes('./index.html') && sw.includes('./manifest.json'));
  assert.ok(sw.includes('url.origin !== self.location.origin'), 'SW debe excluir orígenes externos');

  for (const ticker of ['"MA"', '"V"', '"MSFT"', '"KO"', '"AAPL"', '"COST"']) {
    assert.ok(html.includes(`ticker: ${ticker}`), `Falta empresa integrada ${ticker}`);
  }
  assert.ok(html.includes('https://stooq.com/q/d/l/'));
  assert.ok(html.includes('localStorage'));
  assert.ok(html.includes('indexedDB'));
  assert.ok(html.includes('Date,Open,High,Low,Close,Volume'));
  assert.ok(!/<script[^>]+src=["']https?:/i.test(html), 'No debe cargar scripts externos');
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html), 'No debe cargar hojas/fuentes externas');
});

test('Cabeceras e higiene: /bolsa/* alineado en _headers y netlify.toml y cero .md en public/', () => {
  const headers = fs.readFileSync(path.resolve('public/_headers'), 'utf8');
  const netlify = fs.readFileSync(path.resolve('netlify.toml'), 'utf8');
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');

  assert.ok(headers.includes('! X-Frame-Options') && headers.includes('X-Frame-Options: SAMEORIGIN'));
  assert.ok(headers.includes('! Content-Security-Policy') && headers.includes('https://stooq.com'));
  assert.ok(netlify.includes('for = "/bolsa/*"') && netlify.includes('X-Frame-Options = "SAMEORIGIN"'));
  assert.ok(netlify.includes('https://stooq.com'));
  assert.ok(indexHtml.includes('lang="es"') && indexHtml.includes('<title>'));

  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  const publicMds = walk(path.resolve('public')).filter((f) => f.toLowerCase().endsWith('.md'));
  assert.deepEqual(publicMds, [], `No debe haber archivos .md en public/: ${publicMds.join(', ')}`);
});

// ---------- Controladores (Navaja Completa) ----------
test('Controladores: índice usb.ids O(n), parseLsusbOutput y búsqueda integrada', () => {
  const customDb = '046d  Logitech, Inc.\n\tc52b  Unifying Receiver\nC 00  Human Interface Device\n';
  const index = buildUsbIdsIndex(customDb);
  assert.equal(index.vendorCount, 1);
  assert.equal(index.productCount, 1);

  const devices = parseLsusbOutput(SAMPLE_LSUSB_OUTPUT, index);
  assert.equal(devices.length, 5);
  assert.equal(devices[0].vendor, 'Logitech, Inc.');
  assert.equal(devices[0].model, 'Unifying Receiver');
  assert.equal(devices[1].vendor, 'Apple, Inc.');
  assert.equal(devices[3].vendor, 'Keychron');
});

test('Controladores: scripts incluyen explicación/deshacer y rechazan VID/PID inválidos', () => {
  const diag = buildDiagnosticScript();
  const layout = buildLayoutScript('latam');
  const fn = buildFnKeysScript();
  const caps = buildCapsToCtrlScript('046d', 'c52b');
  const swap = buildSwapAltSuperScript('05ac', '024f');
  const keyd = buildKeydConfigSample();

  for (const s of [diag, layout, fn, caps, swap, keyd]) {
    assert.ok(s.summary.length > 10 && s.undo.length > 10, `Falta resumen o deshacer en ${s.id}`);
    assert.ok(s.code.length > 20, `Script vacío en ${s.id}`);
  }
  assert.ok(caps.code.includes('b0003v046DpC52B*'));
  assert.ok(swap.code.includes('b0003v05ACp024F*'));
  assert.ok(layout.code.includes('setxkbmap latam'));

  // Protección anti-inyección: solo 4 caracteres hexadecimales
  assert.throws(() => buildCapsToCtrlScript('046d;rm', 'c52b'));
  assert.throws(() => buildSwapAltSuperScript('zz', '024f'));
  assert.equal(buildLayoutScript('invalid;ls' as never).code.includes('setxkbmap latam'), true);

  // Todas las 4 plataformas offline
  assert.deepEqual(
    PLATFORM_GUIDES.map((g) => g.id),
    ['windows', 'android', 'apple', 'smarttv'],
  );
  for (const g of PLATFORM_GUIDES) {
    assert.ok(g.connection.length > 0 && g.keyboardLanguage.length > 0 && g.limits.length > 0);
  }
});

// ---------- Controladores v2 / Pro ----------
test('Controladores Pro: 13 sistemas operativos, grafo de 5 pasos y aviso exacto de transparencia', () => {
  assert.equal(OS_NAMES.length, 13);
  for (const name of [
    'Windows',
    'Ubuntu',
    'Linux Mint',
    'Debian',
    'Fedora',
    'Arch',
    'macOS',
    'ChromeOS',
    'Android',
    'iOS / iPadOS',
    'Android TV / Google TV',
    'Samsung Tizen',
    'LG webOS',
  ]) {
    assert.ok(OPERATING_SYSTEMS[name], `Falta sistema ${name}`);
    const flow = getOsFlowSteps(name);
    assert.equal(flow.steps.length, 5);
    assert.equal(flow.details.length, 5);
  }
  assert.equal(getOsFlowSteps('Ubuntu').isLinux, true);
  assert.equal(getOsFlowSteps('Windows').isLinux, false);
  assert.ok(CONTROLADORES_TRANSPARENCY_NOTICE.includes('crea controladores de usuario para teclados en Linux'));
  assert.ok(CONTROLADORES_TRANSPARENCY_NOTICE.includes('prueba equipos HID compatibles'));
});

test('Controladores Pro: driver.py valida VID:PID, filtra inyecciones y documenta Ctrl+C', () => {
  assert.deepEqual(parseVidPid('046D:C31C'), {vid: '046d', pid: 'c31c'});
  assert.equal(parseVidPid('046d;rm'), null);

  const parsed = parseKeyMappings(
    'KEY_CAPSLOCK=KEY_LEFTCTRL\n# comentario\nimport os; os.system("id")\nKEY_ESC=KEY_CAPSLOCK',
  );
  assert.equal(parsed.valid.length, 2);
  assert.equal(parsed.ignoredLines, 1);

  const py = buildPythonKeyboardDriver('046d', 'c31c', 'KEY_CAPSLOCK=KEY_LEFTCTRL\nbad line');
  assert.equal(py.pairCount, 1);
  assert.equal(py.ignoredLines, 1);
  assert.ok(py.code.includes('0x046d, 0xc31c'));
  assert.ok(py.code.includes('e.KEY_CAPSLOCK: e.KEY_LEFTCTRL'));
  assert.ok(py.code.includes('Ctrl+C'));
  assert.ok(!py.code.includes('bad line'));
  assert.throws(() => buildPythonKeyboardDriver('zzzz', 'c31c', 'KEY_A=KEY_B'));
});

// ---------- Graficador 3D (Rendimiento de archivos) ----------
test('Graficador 3D: construye los 6 modelos integrados con Float32Array y partes', () => {
  assert.equal(MODEL_3D_OPTIONS.length, 6);
  for (const opt of MODEL_3D_OPTIONS) {
    const geom = buildBuiltinModel(opt.id);
    assert.ok(geom.segmentCount > 0, `Modelo ${opt.id} sin segmentos`);
    assert.equal(geom.segments.length, geom.segmentCount * 6);
    assert.equal(geom.parts.length, geom.segmentCount);
    assert.equal(geom.details.length, geom.segmentCount);
  }
  for (const carId of ['hiper', 'cuna', 'carrera'] as const) {
    const car = buildBuiltinModel(carId);
    assert.ok(car.segmentCount >= 600, `${carId} debe tener carrocería/ruedas/cabina/aero detallados`);
    for (const partCode of [1, 2, 3, 4]) {
      assert.ok(car.parts.includes(partCode), `${carId} debe incluir parte ${partCode}`);
    }
    assert.ok(car.details.includes(1) && car.details.includes(0), `${carId} debe separar estructura y detalle`);
  }
});

test('Graficador 3D: parser .obj soporta caras, índices negativos, normalización y rechaza vacíos', () => {
  const cubeObj = [
    '# Cubo simple',
    'v 0 0 0',
    'v 2 0 0',
    'v 2 2 0',
    'v 0 2 0',
    'f 1/1/1 2/2/1 3/3/1 4/4/1',
    'l -4 -3',
  ].join('\n');

  const geom = parseObjText(cubeObj, 'cubo.obj');
  assert.equal(geom.vertexCount, 4);
  assert.equal(geom.segmentCount, 5); // 4 aristas de cara cerrada + 1 línea
  assert.equal(geom.sourceName, 'cubo.obj');
  // Centrado en origen y escalado a tamaño máximo 4 -> coordenadas entre -2 y 2
  for (let i = 0; i < geom.segments.length; i += 1) {
    assert.ok(geom.segments[i] >= -2.01 && geom.segments[i] <= 2.01);
  }
  assert.throws(() => parseObjText('# vacío\n'));
});

test('Conexiones entre archivos: detecta enlaces HTML, CSS, JS y MD sin auto-enlaces', () => {
  const graph = analyzeFileLinks([
    {
      id: '1',
      name: 'index.html',
      path: 'sitio/index.html',
      extension: '.html',
      size: 200,
      content:
        '<link rel="stylesheet" href="./styles.css"><script src="app.js"></script><a href="index.html">self</a><img src="https://ejemplo.com/externa.png">',
    },
    {
      id: '2',
      name: 'styles.css',
      path: 'sitio/styles.css',
      extension: '.css',
      size: 120,
      content: '@import "theme.css"; body { background: url("./bg.png"); }',
    },
    {
      id: '3',
      name: 'theme.css',
      path: 'sitio/theme.css',
      extension: '.css',
      size: 60,
      content: ':root { color: blue; }',
    },
    {
      id: '4',
      name: 'app.js',
      path: 'sitio/app.js',
      extension: '.js',
      size: 90,
      content: 'import {ok} from "./utils"; fetch("./data.json");',
    },
    {
      id: '5',
      name: 'utils.ts',
      path: 'sitio/utils.ts',
      extension: '.ts',
      size: 40,
      content: 'export const ok = true;',
    },
    {
      id: '6',
      name: 'data.json',
      path: 'sitio/data.json',
      extension: '.json',
      size: 20,
      content: '{}',
    },
  ]);

  assert.equal(graph.nodes.length, 6);
  assert.equal(graph.totalLinks, 5);
  assert.ok(graph.edges.some((e) => e.from === '1' && e.to === '2' && e.kind === 'estilo'));
  assert.ok(graph.edges.some((e) => e.from === '1' && e.to === '4' && e.kind === 'script'));
  assert.ok(graph.edges.some((e) => e.from === '2' && e.to === '3' && e.kind === 'estilo'));
  assert.ok(graph.edges.some((e) => e.from === '4' && e.to === '5' && e.kind === 'import'));
  assert.ok(graph.edges.some((e) => e.from === '4' && e.to === '6' && e.kind === 'fetch'));
  assert.ok(!graph.edges.some((e) => e.from === e.to), 'No debe crear auto-enlaces');
});

test('Agente dormido: inventario completo, habilidades y todas desactivadas sin conexión', () => {
  assert.equal(AGENT_SPECIAL_SKILLS.length, 2);
  assert.ok(BLUE_CODET_TOOLS_INVENTORY.length >= 16);
  assert.equal(ALL_AGENT_TOOLS.length, AGENT_SPECIAL_SKILLS.length + BLUE_CODET_TOOLS_INVENTORY.length);

  const cyber = AGENT_SPECIAL_SKILLS.find((s) => s.id === 'skill_cyber_defense');
  const calc = AGENT_SPECIAL_SKILLS.find((s) => s.id === 'skill_calc_algorithms');
  assert.ok(cyber && cyber.limits?.includes('reemplaza una auditoría profesional'));
  assert.ok(calc && calc.readiness === 'pendiente_motor');

  // Sin conexión con el PC: absolutamente todas dicen "Disponible al conectar"
  for (const tool of ALL_AGENT_TOOLS) {
    assert.ok(tool.name && tool.purpose && tool.inputs, `Faltan campos en ${tool.id}`);
    const dormant = getEffectiveToolStatus(tool, false, 3);
    assert.equal(dormant.enabled, false);
    assert.equal(dormant.badge, 'Disponible al conectar');
  }

  // Conectado con nivel 1: aplicar requiere nivel 3, internet apagado dice requiere internet
  const proposals = ALL_AGENT_TOOLS.find((t) => t.id === 'tool_proposals_git');
  assert.ok(proposals && proposals.requiresApproval === true);
  assert.equal(getEffectiveToolStatus(proposals!, true, 1).badge, 'requiere nivel 3');
  assert.equal(getEffectiveToolStatus(proposals!, true, 3).badge, 'lista (requiere aprobación)');

  const webTool = ALL_AGENT_TOOLS.find((t) => t.id === 'tool_optional_web');
  assert.ok(webTool);
  assert.equal(getEffectiveToolStatus(webTool!, true, 1, false).badge, 'requiere internet');
  assert.equal(getEffectiveToolStatus(webTool!, true, 1, true).badge, 'lista (requiere aprobación)');

  const usbTool = ALL_AGENT_TOOLS.find((t) => t.id === 'tool_controllers');
  assert.ok(usbTool);
  assert.equal(getEffectiveToolStatus(usbTool!, true, 3, true).badge, 'pendiente (bloqueada hasta lista blanca USB/HID)');
});

console.log(`\nOK [test-core-tools]: ${passed} pruebas aprobadas.`);
