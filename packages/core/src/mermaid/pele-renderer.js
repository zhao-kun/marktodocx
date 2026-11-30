import { render } from 'pele';

import {
  MERMAID_DOCX_DESCRIPTION_PREFIX,
  MERMAID_RENDER_SCALE,
} from '../constants.js';
import { resolveDocumentLayout } from '../style/document-layout.js';

export const MERMAID_FONT_FAMILY =
  'Noto Sans CJK SC, Microsoft YaHei, PingFang SC, Helvetica, Arial, sans-serif';

const STYLE_BOLD = 1;
const STYLE_MONO = 4;
const STYLE_SUB_OR_SUP = 24;

function isWideCodeUnit(code) {
  return (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0xd800 && code <= 0xdbff)
  );
}

function isZeroWidthCodeUnit(code) {
  return (
    code === 0x00ad ||
    (code >= 0x0300 && code <= 0x036f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0xdc00 && code <= 0xdfff) ||
    (code >= 0xfe00 && code <= 0xfe0f) ||
    code === 0xfeff
  );
}

function proportionalAsciiEm(ch) {
  if ("ilI|!.,:;'`".includes(ch)) return 0.3;
  if ('fjrt()[]{}/\\- '.includes(ch)) return 0.36;
  if ('mw'.includes(ch)) return 0.86;
  if ('MW'.includes(ch)) return 0.94;
  if ('@%&'.includes(ch)) return 0.88;
  if (ch >= 'A' && ch <= 'Z') return 0.7;
  if (ch >= '0' && ch <= '9') return 0.58;
  return 0.56;
}

/**
 * Deterministic pure-JS text measurer so Pele computes identical SVG geometry
 * across browsers, Node.js, operating systems, and CI environments regardless
 * of whether Canvas/OffscreenCanvas or specific host fonts are present.
 */
export const DETERMINISTIC_PELE_MEASURER = Object.freeze({
  width(text, size, style = 0) {
    const isMono = (style & STYLE_MONO) !== 0;
    const isBold = (style & STYLE_BOLD) !== 0;
    const effectiveSize = (style & STYLE_SUB_OR_SUP) !== 0 ? size / 1.2 : size;
    const boldScale = isBold && !isMono ? 1.06 : 1;

    let totalEm = 0;
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      if (code < 0x20 || isZeroWidthCodeUnit(code)) {
        continue;
      }
      if (code < 0x7f) {
        totalEm += isMono ? 0.62 : proportionalAsciiEm(text[index]) * boldScale;
      } else if (isWideCodeUnit(code)) {
        totalEm += isMono ? 1.2 : 1.02;
      } else {
        totalEm += isMono ? 0.62 : 0.6 * boldScale;
      }
    }

    return totalEm * effectiveSize;
  },
});

export function getPeleRenderOptions(index = 0) {
  return {
    fontFamily: MERMAID_FONT_FAMILY,
    responsive: false,
    idPrefix: `mermaid-diagram-${index}-`,
    measurer: DETERMINISTIC_PELE_MEASURER,
  };
}

export function extractSvgDimensionsFromMarkup(svg) {
  let svgWidth;
  let svgHeight;

  const viewBoxMatch = svg.match(/\bviewBox="([^"]+)"/);
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1].trim().split(/[\s,]+/);
    svgWidth = Number.parseFloat(parts[2]);
    svgHeight = Number.parseFloat(parts[3]);
  }

  if (!Number.isFinite(svgWidth) || svgWidth <= 0 || !Number.isFinite(svgHeight) || svgHeight <= 0) {
    const widthMatch = svg.match(/\bwidth="([\d.]+)"/);
    const heightMatch = svg.match(/\bheight="([\d.]+)"/);
    if (widthMatch) svgWidth = Number.parseFloat(widthMatch[1]);
    if (heightMatch) svgHeight = Number.parseFloat(heightMatch[1]);
  }

  return {
    width: Number.isFinite(svgWidth) && svgWidth > 0 ? svgWidth : 800,
    height: Number.isFinite(svgHeight) && svgHeight > 0 ? svgHeight : 600,
  };
}

export function renderMermaidSvg(code, index = 0) {
  if (typeof code !== 'string' || code.trim() === '') {
    throw new Error('Mermaid diagram source must be a non-empty string');
  }

  const result = render(code, getPeleRenderOptions(index));
  const fallbackDimensions = extractSvgDimensionsFromMarkup(result.svg);
  const width = Number.isFinite(result.width) && result.width > 0
    ? result.width
    : fallbackDimensions.width;
  const height = Number.isFinite(result.height) && result.height > 0
    ? result.height
    : fallbackDimensions.height;

  return {
    svg: result.svg,
    width,
    height,
    type: result.type,
    mermaidType: result.mermaidType,
  };
}

export function computeMermaidCanvasDimensions(width, height, scale = MERMAID_RENDER_SCALE) {
  const naturalWidth = Math.max(1, Math.round(width));
  const naturalHeight = Math.max(1, Math.round(height));

  return {
    naturalWidth,
    naturalHeight,
    canvasWidth: naturalWidth * scale,
    canvasHeight: naturalHeight * scale,
  };
}

export function computeMermaidDisplayDimensions(
  naturalWidth,
  naturalHeight,
  layoutMetrics = resolveDocumentLayout()
) {
  const safeWidth = Math.max(1, Math.round(naturalWidth));
  const safeHeight = Math.max(1, Math.round(naturalHeight));

  let displayWidth = Math.min(safeWidth, layoutMetrics.contentWidthPx);
  let displayHeight = Math.max(1, Math.round(safeHeight * (displayWidth / safeWidth)));

  if (displayHeight > layoutMetrics.contentHeightPx) {
    displayHeight = layoutMetrics.contentHeightPx;
    displayWidth = Math.max(1, Math.round(safeWidth * (displayHeight / safeHeight)));
  }

  return {
    naturalWidth: safeWidth,
    naturalHeight: safeHeight,
    displayWidth,
    displayHeight,
  };
}

export function buildMermaidImageTag(pngDataUri, displayWidth, displayHeight, index) {
  return [
    '<div class="mermaid-diagram">',
    `  <img src="${pngDataUri}" alt="${MERMAID_DOCX_DESCRIPTION_PREFIX}${index + 1}" width="${displayWidth}" height="${displayHeight}" style="width: ${displayWidth}px; height: ${displayHeight}px;" />`,
    '</div>',
  ].join('\n');
}
