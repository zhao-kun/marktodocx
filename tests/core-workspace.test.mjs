import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile as execFileCallback } from 'node:child_process';
import fs from 'node:fs/promises';
import { promisify } from 'node:util';

import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

import {
  BODY_FONT_FAMILY_OPTIONS,
  CODE_FONT_FAMILY_OPTIONS,
  DEFAULT_STYLE_OPTIONS,
  DOCUMENT_MARGIN_PRESET_ORDER,
  DOCUMENT_STYLE_PRESET_ORDER,
  IMAGE_EXTENSIONS,
  MERMAID_DOCX_DESCRIPTION_PREFIX,
  STYLE_SYNTAX_THEME_OPTIONS,
  assertCanonicalRenderedMermaidFragment,
  assertRuntimeContracts,
  assertValidStyleOptions,
  buildHtmlDocument,
  createMarkdownRenderer,
  extractMermaidBlocks,
  generateDocx,
  highlightCode,
  inlineLocalImages,
  normalizeStyleOptions,
  normalizeTables,
  renderMermaidSvg,
  resolveDocumentLayout,
  resolveDocumentStyle,
} from '@marktodocx/core';

import { createJsdomDomAdapter as createRuntimeNodeJsdomDomAdapter } from '@marktodocx/runtime-node';
import { validateDocxOoxml } from '../scripts/lib/ooxml-validator.mjs';

const execFile = promisify(execFileCallback);

function createJsdomRuntime() {
  return {
    dom: createRuntimeNodeJsdomDomAdapter(),
  };
}

function createDomParserRuntime() {
  const baseDom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
  return {
    dom: {
      parseHtml(html) {
        return new baseDom.window.DOMParser().parseFromString(html, 'text/html');
      },
      Node: baseDom.window.Node,
      NodeFilter: baseDom.window.NodeFilter,
    },
  };
}

async function runNodeEval(script) {
  try {
    const result = await execFile(process.execPath, ['--input-type=module', '--eval', script]);
    return { ok: true, ...result };
  } catch (error) {
    return {
      ok: false,
      stdout: error.stdout,
      stderr: error.stderr,
      message: error.message,
    };
  }
}

function bytesToBase64(bytes) {
  return Buffer.from(bytes).toString('base64');
}

test('core package exports resolve style presets and layout presets consistently', () => {
  const defaultStyle = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);
  const minimalStyle = resolveDocumentStyle({ preset: 'minimal', overrides: {} });
  const reportStyle = resolveDocumentStyle({ preset: 'report', overrides: {} });

  assert.equal(defaultStyle.preset, 'default');
  assert.equal(minimalStyle.preset, 'minimal');
  assert.equal(reportStyle.preset, 'report');
  assert.equal(DOCUMENT_STYLE_PRESET_ORDER.includes(reportStyle.preset), true);
  assert.equal(DOCUMENT_MARGIN_PRESET_ORDER.includes(resolveDocumentLayout(defaultStyle.page.marginPreset).marginPreset), true);
  assert.equal(minimalStyle.page.marginPreset, 'compact');
  assert.equal(reportStyle.page.marginPreset, 'wide');
});

test('normalizeStyleOptions canonicalizes ordering and assertValidStyleOptions rejects unsupported fields', () => {
  const normalized = normalizeStyleOptions({
    overrides: {
      code: {
        fontSizePt: 10,
        blockBackgroundColor: '#000000',
      },
    },
    preset: 'minimal',
  });

  assert.deepEqual(normalized, {
    overrides: {
      code: {
        blockBackgroundColor: '#000000',
        fontSizePt: 10,
      },
    },
    preset: 'minimal',
  });

  assert.doesNotThrow(() => assertValidStyleOptions(DEFAULT_STYLE_OPTIONS));
  assert.throws(() => assertValidStyleOptions({ preset: 'default', overrides: {}, extra: true }), /not a supported field/);
  assert.throws(() => assertValidStyleOptions({ preset: 'default', overrides: { code: { nope: true } } }), /not a supported field/);
  assert.throws(() => assertValidStyleOptions({ preset: 'bogus', overrides: {} }), /must be one of/);
});

test('runtime contract assertions accept valid adapters and reject invalid ones', () => {
  assert.doesNotThrow(() => {
    assertRuntimeContracts({
      dom: { parseHtml: () => ({}), Node: class {}, NodeFilter: {} },
    });
  });

  assert.throws(() => {
    assertRuntimeContracts({ dom: { parseHtml: 'nope' } });
  }, /runtime\.dom\.parseHtml must be a function/);

  assert.throws(() => {
    assertRuntimeContracts({ dom: { parseHtml: () => ({}), Node: 'nope' } });
  }, /runtime\.dom\.Node must be a constructor/);
});

test('dom normalization helpers require an explicit runtime adapter', () => {
  const html = '<p><img src="../images/diagram.png" /></p>';
  const resolvedStyle = resolveDocumentStyle({ preset: 'minimal', overrides: {} });
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);

  assert.throws(() => {
    inlineLocalImages(html, { 'docs/images/diagram.png': 'data:image/png;base64,AA==' }, 'docs/guides');
  }, /DOM runtime adapter is required/);

  assert.throws(() => {
    normalizeTables(html, resolvedStyle, layout);
  }, /DOM runtime adapter is required/);
});

test('inlineLocalImages and normalizeTables work with a jsdom runtime adapter', () => {
  const runtime = createJsdomRuntime();
  const resolvedStyle = resolveDocumentStyle({ preset: 'minimal', overrides: {} });
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);
  const html = '<p><img src="../images/diagram.png" /></p><blockquote><p>line 1\nline 2</p></blockquote><table><tr><th>A</th><td>B</td></tr></table>';

  const inlined = inlineLocalImages(html, { 'docs/images/diagram.png': 'data:image/png;base64,AA==' }, 'docs/guides', runtime);
  const normalized = normalizeTables(inlined, resolvedStyle, layout, runtime);

  assert.equal(inlined.includes('data:image/png;base64,AA=='), true);
  assert.equal(normalized.includes('blockquote-table'), true);
  assert.equal(normalized.includes(String(layout.contentWidthPx)), true);
  assert.equal(normalized.includes('background-color:'), true);
  assert.equal(normalized.includes('word-break: break-word'), true);
  assert.equal(normalized.includes('border-left: 4px solid'), true);
  assert.equal(normalized.includes('border-top: none'), true);
  assert.equal(normalized.includes('border-right: none'), true);
  assert.equal(normalized.includes('border-bottom: none'), true);
});

test('html normalization stays stable across supported DOM adapter implementations', () => {
  const runtimes = [createJsdomRuntime(), createDomParserRuntime()];
  const resolvedStyle = resolveDocumentStyle({ preset: 'minimal', overrides: {} });
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);
  const html = '<p><img src="../images/diagram.png" /></p><blockquote><p>line 1\nline 2</p></blockquote><table><tr><th>A</th><td>B</td></tr></table>';

  const outputs = runtimes.map((runtime) => {
    const inlined = inlineLocalImages(html, { 'docs/images/diagram.png': 'data:image/png;base64,AA==' }, 'docs/guides', runtime);
    return normalizeTables(inlined, resolvedStyle, layout, runtime);
  });

  assert.equal(outputs[0], outputs[1]);
});

test('markdown renderer utilities highlight code, extract Mermaid blocks, and enforce canonical Mermaid fragments', () => {
  const renderer = createMarkdownRenderer(resolveDocumentStyle(DEFAULT_STYLE_OPTIONS));
  const markdown = ['```mermaid', 'graph TD', '  A-->B', '```', '', '```js', 'const answer = 42;', '```'].join('\n');
  const highlighted = highlightCode('const answer = 42;\n', 'javascript');
  const mermaidBlocks = extractMermaidBlocks(markdown, renderer);
  const canonicalFragment = '<div class="mermaid-diagram">\n  <img src="data:image/png;base64,AA==" alt="Mermaid diagram 1" width="1" height="1" style="width: 1px; height: 1px;" />\n</div>';
  const rendered = renderer.render(markdown, { renderedMermaid: [canonicalFragment] });

  assert.equal(Array.isArray(highlighted), true);
  assert.equal(highlighted[0].includes('color:'), true);
  assert.deepEqual(mermaidBlocks, ['graph TD\n  A-->B\n']);
  assert.equal(rendered.includes('mermaid-diagram'), true);
  assert.equal(assertCanonicalRenderedMermaidFragment(canonicalFragment, 0), canonicalFragment);

  assert.throws(() => {
    renderer.render(markdown, { renderedMermaid: ['<img src="data:image/png;base64,AA==" alt="Mermaid diagram 1" />'] });
  }, /canonical <div class="mermaid-diagram"> wrapper/);
});

test('buildHtmlDocument and generateDocx return runtime-neutral bytes that the browser host can transport as base64', async () => {
  const resolvedStyle = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);
  const htmlDocument = buildHtmlDocument(`<p>${MERMAID_DOCX_DESCRIPTION_PREFIX}smoke</p>`, resolvedStyle);

  const bytes = await generateDocx(htmlDocument, resolvedStyle);
  // Browser-host byte identity is covered by the fixture parity gates; this unit test only asserts the transport encoding contract.
  const base64 = bytesToBase64(bytes);

  assert.equal(bytes instanceof Uint8Array, true);
  assert.equal(bytes.byteLength > 0, true);
  assert.equal(typeof base64, 'string');
  assert.equal(base64.length > 0, true);
});

test('core surface still exposes the browser-host style and constants API directly', () => {
  const resolvedFromCore = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);

  assert.equal(typeof resolvedFromCore.body.fontFamily, 'string');
  assert.equal(IMAGE_EXTENSIONS instanceof Map, true);
  assert.equal(IMAGE_EXTENSIONS.get('.png'), 'image/png');
});

test('shared styleOptions schema stays aligned with the exported code enums', async () => {
  const schemaPath = new URL('../packages/core/src/style/style-options.schema.json', import.meta.url);
  const schema = JSON.parse(await fs.readFile(schemaPath, 'utf8'));

  assert.deepEqual(schema.required ?? [], []);
  assert.deepEqual(schema.properties.preset.enum, DOCUMENT_STYLE_PRESET_ORDER);
  assert.deepEqual(schema.$defs.textFontFamily.enum, [...new Set([...BODY_FONT_FAMILY_OPTIONS, ...CODE_FONT_FAMILY_OPTIONS])]);
  assert.deepEqual(schema.$defs.codeFontFamily.enum, CODE_FONT_FAMILY_OPTIONS);
  assert.deepEqual(schema.$defs.codeStyle.properties.syntaxTheme.enum, STYLE_SYNTAX_THEME_OPTIONS);
  assert.equal(schema.properties.overrides.type, 'object');
});

test('docx generator requires Buffer on the DOCX execution path in browser-like environments', async () => {
  const moduleHref = new URL('../packages/core/src/docx/docx-generator.js', import.meta.url).href;
  const html = '<!DOCTYPE html><html><body><p>x</p></body></html>';

  const missingBuffer = await runNodeEval(`
    delete globalThis.Buffer;
    const mod = await import(${JSON.stringify(moduleHref)});
    await mod.generateDocx(${JSON.stringify(html)});
  `);
  assert.equal(missingBuffer.ok, false);
  assert.match(`${missingBuffer.stderr || ''}${missingBuffer.message || ''}`, /Buffer|html-to-docx|loaded zip file/i);

  const restoredBuffer = await runNodeEval(`
    delete globalThis.Buffer;
    globalThis.Buffer = (await import('node:buffer')).Buffer;
    const mod = await import(${JSON.stringify(moduleHref)});
    await mod.generateDocx(${JSON.stringify(html)});
    process.stdout.write('ok');
  `);
  assert.equal(restoredBuffer.ok, true);
  assert.equal(restoredBuffer.stdout, 'ok');
});

test('renderMermaidSvg renders deterministic Pele SVGs for flowcharts, sequence diagrams, and CJK labels', () => {
  const flow = renderMermaidSvg('flowchart TD\n  A[Start] --> B[End]\n', 0);
  const flowRepeat = renderMermaidSvg('flowchart TD\n  A[Start] --> B[End]\n', 0);
  const sequence = renderMermaidSvg('sequenceDiagram\n  Alice->>Bob: Hello\n', 1);
  const cjk = renderMermaidSvg('flowchart TD\n  A[事故分析] --> B[恢复服务]\n', 2);

  assert.equal(flow.svg, flowRepeat.svg);
  assert.match(flow.svg, /class="pele /);
  assert.equal(flow.width > 0 && flow.height > 0, true);
  assert.equal(sequence.type, 'sequence');
  assert.match(cjk.svg, /事故分析/);
  assert.throws(() => renderMermaidSvg('not a valid mermaid diagram syntax !!!', 0));
});

test('table inline backtick code stays within a single paragraph across DOM adapters and generated DOCX', async () => {
  const resolvedStyle = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);
  const md = createMarkdownRenderer(resolvedStyle);
  const markdown = [
    '| Key | Value |',
    '| :--- | ---: |',
    '| `only_code` | `leading` followed by text |',
    '| 层数（`L`） | **bold** and `inline_flag` |',
    '| `line1`<br>line2 | `a` and `b` |',
  ].join('\n');

  const rawHtml = md.render(markdown);
  const jsdomNormalized = normalizeTables(rawHtml, resolvedStyle, layout, createJsdomRuntime());
  const domParserNormalized = normalizeTables(rawHtml, resolvedStyle, layout, createDomParserRuntime());
  assert.equal(jsdomNormalized, domParserNormalized);

  const htmlDoc = buildHtmlDocument(jsdomNormalized, resolvedStyle);
  const docxBytes = await generateDocx(htmlDoc, resolvedStyle, layout);
  assert.deepEqual(await validateDocxOoxml(docxBytes), []);

  const zip = await JSZip.loadAsync(docxBytes);
  const documentXml = await zip.file('word/document.xml').async('string');
  const cells = [...documentXml.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((match) => match[0]);

  assert.equal(cells.length, 8);
  for (const cell of cells) {
    const paragraphCount = (cell.match(/<w:p(?:\s|>|\/)/g) || []).length;
    assert.equal(paragraphCount, 1, `Expected 1 paragraph in table cell, got ${paragraphCount}:\n${cell}`);
  }
});

test('generateDocx produces Microsoft Word compliant OOXML for blockquotes, tables, and images', async () => {
  const resolvedStyle = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);
  const md = createMarkdownRenderer(resolvedStyle);
  const oneByOnePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0ioAAAAASUVORK5CYII=';
  const mermaidFragment = `<div class="mermaid-diagram">\n  <img src="${oneByOnePng}" alt="Mermaid diagram 1" width="1" height="1" style="width: 1px; height: 1px;" />\n</div>`;
  const markdown = [
    '# OOXML Compliance Test',
    '',
    '> Blockquote line 1',
    '> Blockquote line 2',
    '',
    '| A | B | C |',
    '| --- | --- | --- |',
    '| `x` y | 2 | 3 |',
    '',
    '```mermaid',
    'flowchart TD',
    '  A --> B',
    '```',
  ].join('\n');

  const rendered = md.render(markdown, { renderedMermaid: [mermaidFragment] });
  const normalized = normalizeTables(rendered, resolvedStyle, layout, createJsdomRuntime());
  const htmlDoc = buildHtmlDocument(normalized, resolvedStyle);
  const docxBytes = await generateDocx(htmlDoc, resolvedStyle, layout);

  const errors = await validateDocxOoxml(docxBytes);
  assert.deepEqual(errors, []);
});

test('list items with nested code blocks, tables, blockquotes, continuation paragraphs, and Mermaid diagrams are preserved', async () => {
  const resolvedStyle = resolveDocumentStyle(DEFAULT_STYLE_OPTIONS);
  const layout = resolveDocumentLayout(resolvedStyle.page.marginPreset);
  const md = createMarkdownRenderer(resolvedStyle);
  const oneByOnePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0ioAAAAASUVORK5CYII=';
  const mermaidFragment = `<div class="mermaid-diagram">\n  <img src="${oneByOnePng}" alt="Mermaid diagram 1" width="1" height="1" style="width: 1px; height: 1px;" />\n</div>`;

  const markdown = [
    '1. First step.',
    '',
    '   ```bash',
    '   ./update-guiyang.sh --plan',
    '   ```',
    '',
    '   | 从哪里取 | 取什么 |',
    '   | --- | --- |',
    '   | `site.test.json` | 节点名称和 `config.json` |',
    '',
    '2. Second step.',
    '',
    '   Continuation paragraph under step 2.',
    '',
    '   > Nested quote inside step 2.',
    '',
    '   ```mermaid',
    '   flowchart TD',
    '     A --> B',
    '   ```',
    '',
    '   - Nested bullet A',
    '   - Nested bullet B',
    '',
    '3. Third step.',
    '',
    '## Custom start',
    '',
    '5. Custom start step.',
  ].join('\n');

  const rawHtml = md.render(markdown, { renderedMermaid: [mermaidFragment] });
  const jsdomNormalized = normalizeTables(rawHtml, resolvedStyle, layout, createJsdomRuntime());
  const domParserNormalized = normalizeTables(rawHtml, resolvedStyle, layout, createDomParserRuntime());
  assert.equal(jsdomNormalized, domParserNormalized);

  const htmlDoc = buildHtmlDocument(jsdomNormalized, resolvedStyle);
  const docxBytes = await generateDocx(htmlDoc, resolvedStyle, layout);
  assert.deepEqual(await validateDocxOoxml(docxBytes), []);

  const zip = await JSZip.loadAsync(docxBytes);
  const documentXml = await zip.file('word/document.xml').async('string');
  const numberingXml = await zip.file('word/numbering.xml').async('string');

  assert.equal(documentXml.includes('First step.'), true);
  assert.equal(documentXml.includes('update-guiyang.sh'), true);
  assert.equal(documentXml.includes('从哪里取'), true);
  assert.equal(documentXml.includes('site.test.json'), true);
  assert.equal(documentXml.includes('Continuation paragraph under step 2.'), true);
  assert.equal(documentXml.includes('Nested quote inside step 2.'), true);
  assert.equal(documentXml.includes('Mermaid diagram 1'), true);
  assert.equal(documentXml.includes('Nested bullet A'), true);
  assert.equal(documentXml.includes('Third step.'), true);
  assert.equal(documentXml.includes('Custom start step.'), true);

  const starts = [...numberingXml.matchAll(/<w:abstractNum w:abstractNumId="\d+">[\s\S]*?<w:start w:val="(\d+)"\/>[\s\S]*?<w:numFmt w:val="([^"]+)"\/>/g)]
    .map((match) => `${match[2]}:${match[1]}`);
  assert.deepEqual(starts, ['decimal:1', 'decimal:2', 'bullet:1', 'decimal:3', 'decimal:5']);
});
