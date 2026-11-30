import JSZip from 'jszip';
import { parseXml } from '@marktodocx/core';

const ORDERED_CHILDREN = {
  'w:tblPr': [
    'w:tblStyle', 'w:tblpPr', 'w:tblOverlap', 'w:bidiVisual',
    'w:tblStyleRowBandSize', 'w:tblStyleColBandSize', 'w:tblW', 'w:jc',
    'w:tblCellSpacing', 'w:tblInd', 'w:tblBorders', 'w:shd', 'w:tblLayout',
    'w:tblCellMar', 'w:tblLook', 'w:tblCaption', 'w:tblDescription', 'w:tblPrChange',
  ],
  'w:tblBorders': ['w:top', 'w:left', 'w:start', 'w:bottom', 'w:right', 'w:end', 'w:insideH', 'w:insideV'],
  'w:tblCellMar': ['w:top', 'w:left', 'w:start', 'w:bottom', 'w:right', 'w:end'],
  'w:tcMar': ['w:top', 'w:left', 'w:start', 'w:bottom', 'w:right', 'w:end'],
  'w:tcPr': [
    'w:cnfStyle', 'w:tcW', 'w:gridSpan', 'w:hMerge', 'w:vMerge',
    'w:tcBorders', 'w:shd', 'w:noWrap', 'w:tcMar', 'w:textDirection',
    'w:tcFitText', 'w:vAlign', 'w:hideMark', 'w:headers',
    'w:cellIns', 'w:cellDel', 'w:cellMerge', 'w:tcPrChange',
  ],
  'w:tcBorders': ['w:top', 'w:left', 'w:start', 'w:bottom', 'w:right', 'w:end', 'w:insideH', 'w:insideV', 'w:tl2br', 'w:tr2bl'],
  'w:trPr': [
    'w:cnfStyle', 'w:divId', 'w:gridBefore', 'w:gridAfter', 'w:wBefore', 'w:wAfter',
    'w:cantSplit', 'w:trHeight', 'w:tblHeader', 'w:tblCellSpacing', 'w:jc',
    'w:hidden', 'w:ins', 'w:del', 'w:trPrChange',
  ],
  'w:pPr': [
    'w:pStyle', 'w:keepNext', 'w:keepLines', 'w:pageBreakBefore', 'w:framePr',
    'w:widowControl', 'w:numPr', 'w:suppressLineNumbers', 'w:pBdr', 'w:shd',
    'w:tabs', 'w:suppressAutoHyphens', 'w:kinsoku', 'w:wordWrap',
    'w:overflowPunct', 'w:topLinePunct', 'w:autoSpaceDE', 'w:autoSpaceDN',
    'w:bidi', 'w:adjustRightInd', 'w:snapToGrid', 'w:spacing', 'w:ind',
    'w:contextualSpacing', 'w:mirrorIndents', 'w:suppressOverlap', 'w:jc',
    'w:textDirection', 'w:textAlignment', 'w:textboxTightWrap', 'w:outlineLvl',
    'w:divId', 'w:cnfStyle', 'w:rPr', 'w:sectPr', 'w:pPrChange',
  ],
  'w:rPr': [
    'w:rStyle', 'w:rFonts', 'w:b', 'w:bCs', 'w:i', 'w:iCs', 'w:caps',
    'w:smallCaps', 'w:strike', 'w:dstrike', 'w:outline', 'w:shadow',
    'w:emboss', 'w:imprint', 'w:noProof', 'w:snapToGrid', 'w:vanish',
    'w:webHidden', 'w:color', 'w:spacing', 'w:w', 'w:kern', 'w:position',
    'w:sz', 'w:szCs', 'w:highlight', 'w:u', 'w:effect', 'w:bdr', 'w:shd',
    'w:fitText', 'w:vertAlign', 'w:rtl', 'w:cs', 'w:em', 'w:lang',
    'w:eastAsianLayout', 'w:specVanish', 'w:oMath', 'w:rPrChange',
  ],
  'w:sectPr': [
    'w:headerReference', 'w:footerReference', 'w:footnotePr', 'w:endnotePr',
    'w:type', 'w:pgSz', 'w:pgMar', 'w:paperSrc', 'w:pgBorders', 'w:lnNumType',
    'w:pgNumType', 'w:cols', 'w:formProt', 'w:vAlign', 'w:noEndnote',
    'w:titlePg', 'w:textDirection', 'w:bidi', 'w:rtlGutter', 'w:docGrid',
    'w:printerSettings', 'w:sectPrChange',
  ],
};

const BORDER_PARENTS = new Set(['w:tblBorders', 'w:tcBorders', 'w:pBdr']);
const IMAGE_REL_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';

function attrOf(node, name) {
  return node.attrs.find((attr) => attr.name === name)?.value;
}

function elementChildren(node) {
  return node.children.filter((child) => child.type === 'element');
}

function isIntString(value, allowNegative = false) {
  if (typeof value !== 'string') return false;
  return allowNegative ? /^-?\d+$/.test(value) : /^\d+$/.test(value);
}

export async function validateDocxOoxml(docxData) {
  const errors = [];
  const zip = await JSZip.loadAsync(docxData);

  const xmlEntries = new Map();
  const mediaPaths = [];

  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    if (/\.(xml|rels)$/i.test(entryPath)) {
      const content = await entry.async('string');
      try {
        xmlEntries.set(entryPath, { content, tree: parseXml(content) });
      } catch (error) {
        errors.push(`${entryPath}: invalid XML (${error instanceof Error ? error.message : String(error)})`);
      }
    } else if (entryPath.startsWith('word/media/')) {
      mediaPaths.push(entryPath);
    }
  }

  const documentEntry = xmlEntries.get('word/document.xml');
  if (!documentEntry) {
    errors.push('Missing word/document.xml');
    return errors;
  }

  const docPrIds = new Set();
  const cNvPrIds = new Set();
  const referencedRelIds = new Set();

  function walk(node, parentName) {
    if (node.type === 'document') {
      for (const child of node.children) walk(child, null);
      return;
    }
    if (node.type !== 'element') return;

    for (const attr of node.attrs) {
      if (attr.value === 'undefined' || attr.value === 'NaN' || attr.value === 'null') {
        errors.push(`word/document.xml: invalid attribute ${node.name}@${attr.name}="${attr.value}"`);
      }
      if (attr.name === 'r:embed' || attr.name === 'r:id' || attr.name === 'r:link') {
        referencedRelIds.add(attr.value);
      }
    }

    const kids = elementChildren(node);

    if (node.name === 'w:body') {
      const sectPrIndices = kids
        .map((child, idx) => (child.name === 'w:sectPr' ? idx : -1))
        .filter((idx) => idx >= 0);
      if (sectPrIndices.length !== 1) {
        errors.push(`word/document.xml: expected 1 direct <w:sectPr> in <w:body>, found ${sectPrIndices.length}`);
      } else if (sectPrIndices[0] !== kids.length - 1) {
        errors.push('word/document.xml: <w:sectPr> must be the final child of <w:body>');
      }
    }

    if (node.name === 'w:pgMar') {
      for (const side of ['top', 'right', 'bottom', 'left', 'header', 'footer', 'gutter']) {
        const val = attrOf(node, `w:${side}`);
        if (!isIntString(val, side === 'top' || side === 'bottom')) {
          errors.push(`word/document.xml: <w:pgMar> attribute w:${side}="${val}" must be an integer`);
        }
      }
    }

    if (node.name === 'w:tbl') {
      const gridIndices = kids
        .map((child, idx) => (child.name === 'w:tblGrid' ? idx : -1))
        .filter((idx) => idx >= 0);
      const firstRowIndex = kids.findIndex((child) => child.name === 'w:tr');
      if (gridIndices.length > 1) {
        errors.push(`word/document.xml: <w:tbl> contains ${gridIndices.length} <w:tblGrid> elements`);
      }
      if (gridIndices.length === 1 && firstRowIndex !== -1 && gridIndices[0] > firstRowIndex) {
        errors.push('word/document.xml: <w:tblGrid> appears after <w:tr>');
      }
    }

    if (node.name === 'w:gridCol') {
      const w = attrOf(node, 'w:w');
      if (!isIntString(w) || Number(w) <= 0) {
        errors.push(`word/document.xml: <w:gridCol w:w="${w}"/> must be a positive integer`);
      }
    }

    if (node.name === 'w:tblW' || node.name === 'w:tcW') {
      const type = (attrOf(node, 'w:type') || 'dxa').toLowerCase();
      const w = attrOf(node, 'w:w');
      if (type === 'dxa' && !isIntString(w)) {
        errors.push(`word/document.xml: <${node.name} w:w="${w}" w:type="dxa"/> must be an integer`);
      }
    }

    if (BORDER_PARENTS.has(parentName)) {
      const sz = attrOf(node, 'w:sz');
      if (sz !== undefined && !isIntString(sz)) {
        errors.push(`word/document.xml: <${node.name}> inside <${parentName}> has non-integer w:sz="${sz}"`);
      }
    }

    if (node.name === 'w:tc') {
      const lastKid = kids[kids.length - 1];
      if (!lastKid || lastKid.name !== 'w:p') {
        errors.push('word/document.xml: <w:tc> must end with <w:p>');
      }
    }

    if (node.name === 'wp:docPr') {
      const id = attrOf(node, 'id');
      if (!isIntString(id) || Number(id) <= 0) {
        errors.push(`word/document.xml: <wp:docPr id="${id}"/> must be a positive integer`);
      } else if (docPrIds.has(id)) {
        errors.push(`word/document.xml: duplicate <wp:docPr id="${id}"/>`);
      } else {
        docPrIds.add(id);
      }
    }

    if (node.name === 'pic:cNvPr') {
      const id = attrOf(node, 'id');
      if (!isIntString(id) || Number(id) <= 0) {
        errors.push(`word/document.xml: <pic:cNvPr id="${id}"/> must be a positive integer`);
      } else if (cNvPrIds.has(id)) {
        errors.push(`word/document.xml: duplicate <pic:cNvPr id="${id}"/>`);
      } else {
        cNvPrIds.add(id);
      }
    }

    const expectedOrder = ORDERED_CHILDREN[node.name];
    if (expectedOrder && kids.length > 1) {
      let lastRank = -1;
      for (const kid of kids) {
        const rank = expectedOrder.indexOf(kid.name);
        if (rank === -1) continue;
        if (rank < lastRank) {
          errors.push(`word/document.xml: child <${kid.name}> inside <${node.name}> violates ECMA-376 element order`);
          break;
        }
        lastRank = rank;
      }
    }

    for (const child of node.children) walk(child, node.name);
  }

  walk(documentEntry.tree, null);

  const relsEntry = xmlEntries.get('word/_rels/document.xml.rels');
  if (!relsEntry) {
    errors.push('Missing word/_rels/document.xml.rels');
  } else {
    const relsRoot = elementChildren(relsEntry.tree).find((el) => el.name === 'Relationships');
    const relById = new Map();
    const imageTargets = new Set();

    for (const rel of relsRoot ? elementChildren(relsRoot) : []) {
      const id = attrOf(rel, 'Id');
      const type = attrOf(rel, 'Type');
      const target = (attrOf(rel, 'Target') || '').replace(/^\.\//, '').replace(/\\/g, '/');
      relById.set(id, { type, target });

      if (type === IMAGE_REL_TYPE) {
        if (!referencedRelIds.has(id)) {
          errors.push(`word/_rels/document.xml.rels: orphaned image relationship ${id} -> ${target}`);
        }
        if (target.startsWith('media/')) {
          imageTargets.add(`word/${target}`);
        }
      }
    }

    for (const relId of referencedRelIds) {
      if (!relById.has(relId)) {
        errors.push(`word/document.xml: unresolved relationship reference ${relId}`);
      }
    }

    for (const mediaPath of mediaPaths) {
      if (!imageTargets.has(mediaPath)) {
        errors.push(`Unreferenced media file in archive: ${mediaPath}`);
      }
    }
  }

  const contentTypesEntry = xmlEntries.get('[Content_Types].xml');
  if (!contentTypesEntry) {
    errors.push('Missing [Content_Types].xml');
  } else {
    const typesRoot = elementChildren(contentTypesEntry.tree).find((el) => el.name === 'Types');
    const declaredExtensions = new Set(
      (typesRoot ? elementChildren(typesRoot) : [])
        .filter((el) => el.name === 'Default')
        .map((el) => (attrOf(el, 'Extension') || '').toLowerCase())
    );

    for (const mediaPath of mediaPaths) {
      const extMatch = mediaPath.toLowerCase().match(/\.([a-z0-9]+)$/);
      if (extMatch && !declaredExtensions.has(extMatch[1])) {
        errors.push(`[Content_Types].xml: missing <Default> mapping for .${extMatch[1]} (${mediaPath})`);
      }
    }
  }

  return errors;
}
