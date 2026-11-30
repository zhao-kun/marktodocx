import test from 'node:test';
import assert from 'node:assert/strict';

import { renderMermaidSvg } from '@marktodocx/core';
import {
  createPuppeteerMermaidRenderer,
  renderMermaidToImageTagInNode,
} from '@marktodocx/runtime-node-mermaid';

test('runtime-node-mermaid renders a Mermaid diagram to an image tag using Pele', async () => {
  const rendered = await renderMermaidToImageTagInNode('graph TD\n  A-->B\n', 0);

  assert.match(rendered, /<div class="mermaid-diagram">/);
  assert.match(rendered, /data:image\/png;base64,/);
  assert.match(rendered, /Mermaid diagram 1/);
});

test('runtime-node-mermaid matches canonical core Pele SVG output and closes cleanly', async () => {
  const renderer = await createPuppeteerMermaidRenderer();
  const source = 'sequenceDiagram\n  Alice->>Bob: Ping\n  Bob-->>Alice: Pong\n';

  try {
    const artifact = await renderer.renderMermaidArtifacts(source, 1);
    const expected = renderMermaidSvg(source, 1);

    assert.equal(artifact.svg, expected.svg);
    assert.match(artifact.pngDataUri, /^data:image\/png;base64,/);

    const renderedTag = await renderer.renderMermaidToImageTag(source, 1);
    assert.match(renderedTag, /Mermaid diagram 2/);
  } finally {
    await renderer.close();
  }
});

test('runtime-node-mermaid injects bundled CJK Mermaid fonts into Pele SVG output when needed', async () => {
  const renderer = await createPuppeteerMermaidRenderer();

  try {
    const artifact = await renderer.renderMermaidArtifacts('graph TD\n  A[事故分析] --> B[恢复服务]\n', 0);
    assert.match(artifact.svg, /Marktodocx Mermaid CJK/);
    assert.match(artifact.svg, /--pele-font/);
    assert.match(artifact.pngDataUri, /^data:image\/png;base64,/);
  } finally {
    await renderer.close();
  }
});