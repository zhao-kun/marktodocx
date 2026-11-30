import {
  MERMAID_RENDER_SCALE,
  buildMermaidImageTag,
  computeMermaidCanvasDimensions,
  computeMermaidDisplayDimensions,
  getPeleRenderOptions,
  renderMermaidSvg,
  resolveDocumentLayout,
} from '@marktodocx/core';

export function getMermaidConfig(index = 0) {
  return getPeleRenderOptions(index);
}

function loadSvgAsImage(svgString) {
  return new Promise((resolve, reject) => {
    const encoded = encodeURIComponent(svgString);
    const dataUri = `data:image/svg+xml;charset=utf-8,${encoded}`;
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (error) => reject(new Error(`Failed to load SVG as image: ${error}`));
    img.src = dataUri;
  });
}

export async function renderMermaidArtifacts(code, index, layoutMetrics = resolveDocumentLayout()) {
  const { svg, width, height } = renderMermaidSvg(code, index);
  const {
    naturalWidth,
    naturalHeight,
    canvasWidth,
    canvasHeight,
  } = computeMermaidCanvasDimensions(width, height, MERMAID_RENDER_SCALE);

  const img = await loadSvgAsImage(svg);
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);

  const { displayWidth, displayHeight } = computeMermaidDisplayDimensions(
    naturalWidth,
    naturalHeight,
    layoutMetrics
  );

  return {
    svg,
    pngDataUri: canvas.toDataURL('image/png'),
    naturalWidth,
    naturalHeight,
    displayWidth,
    displayHeight,
  };
}

export async function renderMermaidToImageTag(code, index, layoutMetrics = resolveDocumentLayout()) {
  const artifact = await renderMermaidArtifacts(code, index, layoutMetrics);
  return buildMermaidImageTag(artifact.pngDataUri, artifact.displayWidth, artifact.displayHeight, index);
}
