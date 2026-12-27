import assert from 'node:assert/strict';
import {
  decodePdfName,
  inspectBrowserFile,
  inspectFileBytes,
  INSPECTOR_DISCLAIMER,
  MAX_FILE_INSPECT_BYTES,
} from '../src/lib/fileRiskInspector';
import {inspectBinaryBuffer} from '../server/file-risk-check.mjs';

const enc = new TextEncoder();
let passed = 0;

async function run(name: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. GIF real inofensivo (1x1 transparente)
const REAL_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00,
  0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0x2c,
  0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02,
  0x02, 0x44, 0x01, 0x00, 0x3b,
]);

// 2. PDF inofensivo sin /JBIG2Decode, sin compresión ni cifrado
const PLAIN_PDF = enc.encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Count 0 >> endobj\n%%EOF\n',
);

// 3. PDF inofensivo con /JBIG2Decode literal
const JBIG2_PDF = enc.encode(
  '%PDF-1.7\n1 0 obj << /Type /XObject /Filter /JBIG2Decode /Length 0 >> stream\nendstream\nendobj\n%%EOF\n',
);

// 4. PDF inofensivo con /JBIG2Decode codificado con # (#4a = J, #44 = D)
const JBIG2_HEX_PDF = enc.encode(
  '%PDF-1.7\n1 0 obj << /Filter /#4aBIG2#44ecode /Length 0 >> stream\nendstream\nendobj\n%%EOF\n',
);

// 5. PDF inofensivo con flujo comprimido (/FlateDecode)
const COMPRESSED_PDF = enc.encode(
  '%PDF-1.6\n1 0 obj << /Filter /FlateDecode /Length 0 >> stream\nendstream\nendobj\n%%EOF\n',
);

// 6. PDF inofensivo cifrado (/Encrypt)
const ENCRYPTED_PDF = enc.encode(
  '%PDF-1.6\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Encrypt 2 0 R >>\n%%EOF\n',
);

// 7. PDF inofensivo con etiquetas activas literales y codificadas con #
const ACTIVE_PDF = enc.encode(
  '%PDF-1.7\n1 0 obj << /OpenAction 2 0 R /Names << /EmbeddedFile 3 0 R >> >> endobj\n2 0 obj << /S /JavaScript /JS (1) >> endobj\n3 0 obj << /S /Launch >> endobj\n%%EOF\n',
);
const ACTIVE_HEX_PDF = enc.encode(
  '%PDF-1.7\n1 0 obj << /#4fpenAction 2 0 R /S /#4aavaScript >> endobj\n%%EOF\n',
);

await run('GIF real: reconoce formato GIF y nunca dice "seguro"', () => {
  const r = inspectFileBytes('gato.gif', REAL_GIF);
  assert.equal(r.detectedFormat, 'gif');
  assert.equal(r.extensionMismatch, false);
  assert.equal(r.pdfMasqueradedAsImage, false);
  assert.equal(r.verdict, 'sin_hallazgos_basicos');
  assert.equal(/seguro/i.test(r.verdictLabel.replace(/no garantiza que sea seguro/i, '')), false);
  assert.match(INSPECTOR_DISCLAIMER, /Pegasus/i);
});

await run('PDF renombrado a .gif: alerta por cambio de extensión', () => {
  const r = inspectFileBytes('foto_vacaciones.gif', PLAIN_PDF);
  assert.equal(r.detectedFormat, 'pdf');
  assert.equal(r.extensionMismatch, true);
  assert.equal(r.pdfMasqueradedAsImage, true);
  assert.equal(r.verdict, 'revisar');
  assert.ok(r.findings.some((f) => f.code === 'pdf_as_image'));
});

await run('PDF sin /JBIG2Decode: no dispara alerta JBIG2', () => {
  const r = inspectFileBytes('documento.pdf', PLAIN_PDF);
  assert.equal(r.detectedFormat, 'pdf');
  assert.equal(r.jbig2Detected, false);
  assert.equal(r.encrypted, false);
  assert.equal(r.compressedFilters.length, 0);
  assert.equal(r.verdict, 'sin_hallazgos_basicos');
});

await run('PDF con /JBIG2Decode: marca "revisar", nunca "infectado"', () => {
  const r = inspectFileBytes('prueba_jbig2.pdf', JBIG2_PDF);
  assert.equal(r.jbig2Detected, true);
  assert.equal(r.jbig2Obfuscated, false);
  assert.equal(r.verdict, 'revisar');
  const finding = r.findings.find((f) => f.code === 'pdf_jbig2');
  assert.ok(finding);
  assert.equal(finding.level, 'revisar');
  assert.equal(/está infectado|archivo infectado/i.test(finding.title), false);
});

await run('PDF con /#4aBIG2#44ecode (escape #): decodifica y alerta como "revisar"', () => {
  assert.equal(decodePdfName('#4aBIG2#44ecode').decoded, 'JBIG2Decode');
  assert.equal(decodePdfName('#4aBIG2#44ecode').hadHexEscape, true);
  const r = inspectFileBytes('ofuscado.pdf', JBIG2_HEX_PDF);
  assert.equal(r.jbig2Detected, true);
  assert.equal(r.jbig2Obfuscated, true);
  assert.equal(r.verdict, 'revisar');
});

await run('PDF comprimido (/FlateDecode): avisa revisión incompleta y nunca da limpio', () => {
  const r = inspectFileBytes('comprimido.pdf', COMPRESSED_PDF);
  assert.ok(r.compressedFilters.length > 0);
  assert.equal(r.verdict, 'revisar');
  assert.ok(r.findings.some((f) => f.code === 'pdf_compressed'));
});

await run('PDF cifrado (/Encrypt): avisa partes cifradas y nunca da limpio', () => {
  const r = inspectFileBytes('cifrado.pdf', ENCRYPTED_PDF);
  assert.equal(r.encrypted, true);
  assert.equal(r.verdict, 'revisar');
  assert.ok(r.findings.some((f) => f.code === 'pdf_encrypted'));
});

await run('Archivo mayor al límite de lectura: trunca y pide revisar', () => {
  const r = inspectFileBytes('enorme.pdf', PLAIN_PDF, MAX_FILE_INSPECT_BYTES + 1024);
  assert.equal(r.truncated, true);
  assert.equal(r.verdict, 'revisar');
  assert.ok(r.findings.some((f) => f.code === 'truncated'));
});

await run('Agente local (server/file-risk-check.mjs): mismas alertas y SHA-256 en Buffer', () => {
  const disguised = inspectBinaryBuffer('animacion.gif', Buffer.from(JBIG2_HEX_PDF));
  assert.equal(disguised.pdfMasqueradedAsImage, true);
  assert.equal(disguised.jbig2Detected, true);
  assert.equal(disguised.jbig2Obfuscated, true);
  assert.equal(disguised.verdict, 'revisar');
  assert.match(disguised.sha256, /^[0-9a-f]{64}$/);
  assert.equal(disguised.sha256Scope, 'archivo_completo');
  assert.match(disguised.disclaimer, /Pegasus/i);
});

await run('PDF con marcas activas (/JavaScript, /JS, /OpenAction, /Launch, /EmbeddedFile)', () => {
  const r = inspectFileBytes('accion.pdf', ACTIVE_PDF);
  assert.equal(r.verdict, 'revisar');
  for (const tag of ['JavaScript', 'JS', 'OpenAction', 'Launch', 'EmbeddedFile']) {
    assert.ok(r.riskyPdfTags.includes(tag), `Falta etiqueta ${tag}`);
  }
  const finding = r.findings.find((f) => f.code === 'pdf_active_content');
  assert.ok(finding);
  assert.equal(finding.level, 'revisar');
  assert.equal(/infectado/i.test(finding.title), false);

  const hex = inspectFileBytes('accion_hex.pdf', ACTIVE_HEX_PDF);
  assert.ok(hex.riskyPdfTags.includes('OpenAction'));

  const agentRes = inspectBinaryBuffer('accion.pdf', Buffer.from(ACTIVE_PDF));
  assert.ok(agentRes.riskyPdfTags.includes('JavaScript'));
  assert.ok(agentRes.findings.includes('pdf_activo_revisar'));
});

await run('SHA-256 local en inspectBrowserFile coincide con el agente local', async () => {
  const file = new File([PLAIN_PDF], 'documento.pdf', {type: 'application/pdf'});
  const browserReport = await inspectBrowserFile(file);
  const agentReport = inspectBinaryBuffer('documento.pdf', Buffer.from(PLAIN_PDF));
  assert.match(browserReport.sha256 ?? '', /^[0-9a-f]{64}$/);
  assert.equal(browserReport.sha256, agentReport.sha256);
  assert.equal(browserReport.sha256Scope, 'archivo_completo');
});

console.log(`\nOK [test-file-risk]: ${passed} pruebas aprobadas.`);
