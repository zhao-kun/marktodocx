import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import puppeteer from 'puppeteer';
import {
  MERMAID_RENDER_SCALE,
  buildMermaidImageTag,
  computeMermaidCanvasDimensions,
  computeMermaidDisplayDimensions,
  renderMermaidSvg,
  resolveDocumentLayout,
} from '@marktodocx/core';

const BUNDLED_MERMAID_CJK_FONT_FAMILY = 'Marktodocx Mermaid CJK';
const BUNDLED_MERMAID_LATIN_FONT_FAMILY = 'Marktodocx Mermaid Latin';
const MERMAID_FONT_STACK = [
  `"${BUNDLED_MERMAID_LATIN_FONT_FAMILY}"`,
  `"${BUNDLED_MERMAID_CJK_FONT_FAMILY}"`,
  '"Noto Sans SC"',
  '"Noto Sans CJK SC"',
  '"Microsoft YaHei"',
  '"PingFang SC"',
  'Helvetica',
  'Arial',
  'sans-serif',
].join(', ');

let bundledMermaidFontFaceCssPromise;

function diagramNeedsBundledCjkFont(code) {
  return /[\u3000-\u303F\u3400-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(code);
}

function getDefaultLaunchOptions({
  allowNoSandbox = process.env.MARKTODOCX_PUPPETEER_NO_SANDBOX === '1' || process.env.CI === 'true',
  args: extraArgs = [],
} = {}) {
  const sandboxArgs = allowNoSandbox ? ['--no-sandbox', '--disable-setuid-sandbox'] : [];
  const mergedArgs = [...new Set([
    ...sandboxArgs,
    ...(Array.isArray(extraArgs) ? extraArgs : []),
  ])];

  return {
    headless: 'new',
    args: mergedArgs,
  };
}

function getBundledNotoSansScFontPath(fileName) {
  if (typeof import.meta.resolve === 'function') {
    return fileURLToPath(import.meta.resolve(`@fontsource/noto-sans-sc/files/${fileName}`));
  }

  return fileURLToPath(new URL(`../../../node_modules/@fontsource/noto-sans-sc/files/${fileName}`, import.meta.url));
}

async function getBundledMermaidFontFaceCss() {
  if (!bundledMermaidFontFaceCssPromise) {
    bundledMermaidFontFaceCssPromise = (async () => {
      const [latinFontBytes, cjkFontBytes] = await Promise.all([
        fs.readFile(getBundledNotoSansScFontPath('noto-sans-sc-latin-400-normal.woff2')),
        fs.readFile(getBundledNotoSansScFontPath('noto-sans-sc-chinese-simplified-400-normal.woff2')),
      ]);

      const latinFontDataUri = `data:font/woff2;base64,${latinFontBytes.toString('base64')}`;
      const cjkFontDataUri = `data:font/woff2;base64,${cjkFontBytes.toString('base64')}`;

      return [
        '@font-face {',
        `  font-family: '${BUNDLED_MERMAID_LATIN_FONT_FAMILY}';`,
        '  font-style: normal;',
        '  font-display: block;',
        '  font-weight: 400;',
        `  src: url(${JSON.stringify(latinFontDataUri)}) format('woff2');`,
        '}',
        '@font-face {',
        `  font-family: '${BUNDLED_MERMAID_CJK_FONT_FAMILY}';`,
        '  font-style: normal;',
        '  font-display: block;',
        '  font-weight: 400;',
        `  src: url(${JSON.stringify(cjkFontDataUri)}) format('woff2');`,
        '}',
        ':root, svg {',
        `  --marktodocx-mermaid-font-family: ${MERMAID_FONT_STACK};`,
        `  --pele-font: ${MERMAID_FONT_STACK};`,
        '}',
        'svg, svg *, text, tspan, foreignObject, foreignObject *, body, div, span, p {',
        '  font-family: var(--marktodocx-mermaid-font-family) !important;',
        '}',
      ].join('\n');
    })();
  }

  return bundledMermaidFontFaceCssPromise;
}

export async function createPuppeteerMermaidRenderer({
  launchOptions,
  viewport = { width: 1600, height: 1200, deviceScaleFactor: 1 },
} = {}) {
  const resolvedLaunchOptions = launchOptions || {};
  const defaultLaunchOptions = getDefaultLaunchOptions(resolvedLaunchOptions);
  const browser = await puppeteer.launch({
    ...defaultLaunchOptions,
    ...resolvedLaunchOptions,
    args: defaultLaunchOptions.args,
  });

  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto('about:blank');

  async function renderArtifacts(code, index, layoutMetrics = resolveDocumentLayout()) {
    const { svg, width, height } = renderMermaidSvg(code, index);
    const {
      naturalWidth,
      naturalHeight,
      canvasWidth,
      canvasHeight,
    } = computeMermaidCanvasDimensions(width, height, MERMAID_RENDER_SCALE);
    const { displayWidth, displayHeight } = computeMermaidDisplayDimensions(
      naturalWidth,
      naturalHeight,
      layoutMetrics
    );

    const bundledMermaidFontFaceCss = diagramNeedsBundledCjkFont(code)
      ? await getBundledMermaidFontFaceCss()
      : '';

    const rasterized = await page.evaluate(
      async ({ svgSource, canvasWidth: widthPx, canvasHeight: heightPx, bundledMermaidFontFaceCss: fontFaceCss }) => {
        function loadSvgAsImage(svgString) {
          return new Promise((resolve, reject) => {
            const encoded = encodeURIComponent(svgString);
            const dataUri = `data:image/svg+xml;charset=utf-8,${encoded}`;
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load SVG as image'));
            img.src = dataUri;
          });
        }

        function injectSvgFontFaceStyles(rawSvg, css) {
          if (typeof css !== 'string' || css.trim() === '') {
            return rawSvg;
          }

          const parser = new DOMParser();
          const svgDoc = parser.parseFromString(rawSvg, 'image/svg+xml');
          const svgEl = svgDoc.documentElement;
          const namespaceUri = 'http://www.w3.org/2000/svg';
          let defs = svgEl.querySelector('defs');

          if (!defs) {
            defs = svgDoc.createElementNS(namespaceUri, 'defs');
            svgEl.insertBefore(defs, svgEl.firstChild);
          }

          const styleEl = svgDoc.createElementNS(namespaceUri, 'style');
          styleEl.setAttribute('type', 'text/css');
          styleEl.textContent = css;
          defs.prepend(styleEl);

          return new XMLSerializer().serializeToString(svgEl);
        }

        const resolvedSvg = injectSvgFontFaceStyles(svgSource, fontFaceCss);
        const image = await loadSvgAsImage(resolvedSvg);

        const canvas = document.createElement('canvas');
        canvas.width = widthPx;
        canvas.height = heightPx;
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, widthPx, heightPx);
        context.drawImage(image, 0, 0, widthPx, heightPx);

        return {
          svg: resolvedSvg,
          pngDataUri: canvas.toDataURL('image/png'),
        };
      },
      {
        svgSource: svg,
        canvasWidth,
        canvasHeight,
        bundledMermaidFontFaceCss,
      }
    );

    return {
      svg: rasterized.svg,
      pngDataUri: rasterized.pngDataUri,
      naturalWidth,
      naturalHeight,
      displayWidth,
      displayHeight,
    };
  }

  return {
    async renderMermaidArtifacts(code, index, layoutMetrics = resolveDocumentLayout()) {
      return renderArtifacts(code, index, layoutMetrics);
    },
    async renderMermaidToImageTag(code, index, layoutMetrics = resolveDocumentLayout()) {
      const artifact = await renderArtifacts(code, index, layoutMetrics);
      return buildMermaidImageTag(artifact.pngDataUri, artifact.displayWidth, artifact.displayHeight, index);
    },
    async close() {
      await page.close();
      await browser.close();
    },
  };
}

export async function renderMermaidArtifactsInNode(code, index, layoutMetrics = resolveDocumentLayout(), options) {
  const renderer = await createPuppeteerMermaidRenderer(options);
  try {
    return await renderer.renderMermaidArtifacts(code, index, layoutMetrics);
  } finally {
    await renderer.close();
  }
}

export async function renderMermaidToImageTagInNode(code, index, layoutMetrics = resolveDocumentLayout(), options) {
  const renderer = await createPuppeteerMermaidRenderer(options);
  try {
    return await renderer.renderMermaidToImageTag(code, index, layoutMetrics);
  } finally {
    await renderer.close();
  }
}
