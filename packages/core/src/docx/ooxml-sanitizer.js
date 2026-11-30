const DEFAULT_MARGIN_VALUES = {
  top: 1080,
  right: 900,
  bottom: 1080,
  left: 900,
  header: 720,
  footer: 720,
  gutter: 0,
};

const CHILD_ORDER_BY_ELEMENT = {
  'w:tblPr': [
    'w:tblStyle',
    'w:tblpPr',
    'w:tblOverlap',
    'w:bidiVisual',
    'w:tblStyleRowBandSize',
    'w:tblStyleColBandSize',
    'w:tblW',
    'w:jc',
    'w:tblCellSpacing',
    'w:tblInd',
    'w:tblBorders',
    'w:shd',
    'w:tblLayout',
    'w:tblCellMar',
    'w:tblLook',
    'w:tblCaption',
    'w:tblDescription',
    'w:tblPrChange',
  ],
  'w:tblBorders': [
    'w:top',
    'w:left',
    'w:start',
    'w:bottom',
    'w:right',
    'w:end',
    'w:insideH',
    'w:insideV',
  ],
  'w:tblCellMar': [
    'w:top',
    'w:left',
    'w:start',
    'w:bottom',
    'w:right',
    'w:end',
  ],
  'w:tcMar': [
    'w:top',
    'w:left',
    'w:start',
    'w:bottom',
    'w:right',
    'w:end',
  ],
  'w:tcPr': [
    'w:cnfStyle',
    'w:tcW',
    'w:gridSpan',
    'w:hMerge',
    'w:vMerge',
    'w:tcBorders',
    'w:shd',
    'w:noWrap',
    'w:tcMar',
    'w:textDirection',
    'w:tcFitText',
    'w:vAlign',
    'w:hideMark',
    'w:headers',
    'w:cellIns',
    'w:cellDel',
    'w:cellMerge',
    'w:tcPrChange',
  ],
  'w:tcBorders': [
    'w:top',
    'w:left',
    'w:start',
    'w:bottom',
    'w:right',
    'w:end',
    'w:insideH',
    'w:insideV',
    'w:tl2br',
    'w:tr2bl',
  ],
  'w:trPr': [
    'w:cnfStyle',
    'w:divId',
    'w:gridBefore',
    'w:gridAfter',
    'w:wBefore',
    'w:wAfter',
    'w:cantSplit',
    'w:trHeight',
    'w:tblHeader',
    'w:tblCellSpacing',
    'w:jc',
    'w:hidden',
    'w:ins',
    'w:del',
    'w:trPrChange',
  ],
  'w:pPr': [
    'w:pStyle',
    'w:keepNext',
    'w:keepLines',
    'w:pageBreakBefore',
    'w:framePr',
    'w:widowControl',
    'w:numPr',
    'w:suppressLineNumbers',
    'w:pBdr',
    'w:shd',
    'w:tabs',
    'w:suppressAutoHyphens',
    'w:kinsoku',
    'w:wordWrap',
    'w:overflowPunct',
    'w:topLinePunct',
    'w:autoSpaceDE',
    'w:autoSpaceDN',
    'w:bidi',
    'w:adjustRightInd',
    'w:snapToGrid',
    'w:spacing',
    'w:ind',
    'w:contextualSpacing',
    'w:mirrorIndents',
    'w:suppressOverlap',
    'w:jc',
    'w:textDirection',
    'w:textAlignment',
    'w:textboxTightWrap',
    'w:outlineLvl',
    'w:divId',
    'w:cnfStyle',
    'w:rPr',
    'w:sectPr',
    'w:pPrChange',
  ],
  'w:rPr': [
    'w:rStyle',
    'w:rFonts',
    'w:b',
    'w:bCs',
    'w:i',
    'w:iCs',
    'w:caps',
    'w:smallCaps',
    'w:strike',
    'w:dstrike',
    'w:outline',
    'w:shadow',
    'w:emboss',
    'w:imprint',
    'w:noProof',
    'w:snapToGrid',
    'w:vanish',
    'w:webHidden',
    'w:color',
    'w:spacing',
    'w:w',
    'w:kern',
    'w:position',
    'w:sz',
    'w:szCs',
    'w:highlight',
    'w:u',
    'w:effect',
    'w:bdr',
    'w:shd',
    'w:fitText',
    'w:vertAlign',
    'w:rtl',
    'w:cs',
    'w:em',
    'w:lang',
    'w:eastAsianLayout',
    'w:specVanish',
    'w:oMath',
    'w:rPrChange',
  ],
  'w:sectPr': [
    'w:headerReference',
    'w:footerReference',
    'w:footnotePr',
    'w:endnotePr',
    'w:type',
    'w:pgSz',
    'w:pgMar',
    'w:paperSrc',
    'w:pgBorders',
    'w:lnNumType',
    'w:pgNumType',
    'w:cols',
    'w:formProt',
    'w:vAlign',
    'w:noEndnote',
    'w:titlePg',
    'w:textDirection',
    'w:bidi',
    'w:rtlGutter',
    'w:docGrid',
    'w:printerSettings',
    'w:sectPrChange',
  ],
};

const BORDER_CONTAINER_NAMES = new Set(['w:tblBorders', 'w:tcBorders', 'w:pBdr']);
const BORDER_ELEMENT_NAMES = new Set([
  'w:top',
  'w:left',
  'w:start',
  'w:bottom',
  'w:right',
  'w:end',
  'w:insideH',
  'w:insideV',
  'w:tl2br',
  'w:tr2bl',
  'w:between',
  'w:bar',
]);
const CELL_MARGIN_CONTAINER_NAMES = new Set(['w:tblCellMar', 'w:tcMar']);
const WIDTH_ELEMENT_NAMES = new Set(['w:tblW', 'w:tcW', 'w:tblCellSpacing']);

const MEDIA_CONTENT_TYPES_BY_EXTENSION = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
  ['svg', 'image/svg+xml'],
  ['bmp', 'image/bmp'],
  ['tif', 'image/tiff'],
  ['tiff', 'image/tiff'],
]);

const IMAGE_RELATIONSHIP_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';
const INVALID_XML_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

function parseAttributes(attrSource) {
  const attributes = [];
  const attrPattern = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = attrPattern.exec(attrSource)) !== null) {
    attributes.push({
      name: match[1],
      value: match[2] !== undefined ? match[2] : match[3],
    });
  }
  return attributes;
}

function getAttr(node, name) {
  const found = node.attrs.find((attr) => attr.name === name);
  return found ? found.value : undefined;
}

function setAttr(node, name, value) {
  const stringValue = String(value);
  const found = node.attrs.find((attr) => attr.name === name);
  if (found) {
    found.value = stringValue;
    return;
  }
  node.attrs.push({ name, value: stringValue });
}

function removeAttr(node, name) {
  node.attrs = node.attrs.filter((attr) => attr.name !== name);
}

export function parseXml(xml) {
  const root = { type: 'document', children: [] };
  const stack = [root];
  let cursor = 0;
  const length = xml.length;

  while (cursor < length) {
    const ltIndex = xml.indexOf('<', cursor);
    if (ltIndex === -1) {
      const text = xml.slice(cursor);
      if (text.length > 0) {
        stack[stack.length - 1].children.push({ type: 'text', value: text });
      }
      break;
    }

    if (ltIndex > cursor) {
      stack[stack.length - 1].children.push({
        type: 'text',
        value: xml.slice(cursor, ltIndex),
      });
    }

    if (xml.startsWith('<!--', ltIndex)) {
      const endComment = xml.indexOf('-->', ltIndex + 4);
      if (endComment === -1) {
        throw new Error('Malformed XML: unterminated comment');
      }
      stack[stack.length - 1].children.push({
        type: 'comment',
        raw: xml.slice(ltIndex, endComment + 3),
      });
      cursor = endComment + 3;
      continue;
    }

    if (xml.startsWith('<![CDATA[', ltIndex)) {
      const endCdata = xml.indexOf(']]>', ltIndex + 9);
      if (endCdata === -1) {
        throw new Error('Malformed XML: unterminated CDATA section');
      }
      stack[stack.length - 1].children.push({
        type: 'cdata',
        raw: xml.slice(ltIndex, endCdata + 3),
      });
      cursor = endCdata + 3;
      continue;
    }

    if (xml.startsWith('<?', ltIndex)) {
      const endPi = xml.indexOf('?>', ltIndex + 2);
      if (endPi === -1) {
        throw new Error('Malformed XML: unterminated processing instruction');
      }
      stack[stack.length - 1].children.push({
        type: 'pi',
        raw: xml.slice(ltIndex, endPi + 2),
      });
      cursor = endPi + 2;
      continue;
    }

    if (xml.startsWith('</', ltIndex)) {
      const gtIndex = xml.indexOf('>', ltIndex + 2);
      if (gtIndex === -1) {
        throw new Error('Malformed XML: unterminated closing tag');
      }
      const closeName = xml.slice(ltIndex + 2, gtIndex).trim();
      const top = stack.pop();
      if (!top || top.type !== 'element' || top.name !== closeName) {
        throw new Error(`Malformed XML: mismatched closing tag </${closeName}>`);
      }
      cursor = gtIndex + 1;
      continue;
    }

    // Parse opening or self-closing tag, respecting quoted attribute values
    let index = ltIndex + 1;
    let quote = null;
    while (index < length) {
      const ch = xml[index];
      if (quote) {
        if (ch === quote) {
          quote = null;
        }
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      index += 1;
    }

    if (index >= length || xml[index] !== '>') {
      throw new Error('Malformed XML: unterminated start tag');
    }

    const inner = xml.slice(ltIndex + 1, index);
    const selfClosing = inner.endsWith('/');
    const content = (selfClosing ? inner.slice(0, -1) : inner).trim();
    const nameMatch = content.match(/^([^\s/]+)([\s\S]*)$/);
    if (!nameMatch) {
      throw new Error(`Malformed XML: invalid tag <${inner}>`);
    }

    const element = {
      type: 'element',
      name: nameMatch[1],
      attrs: parseAttributes(nameMatch[2]),
      children: [],
    };
    stack[stack.length - 1].children.push(element);
    if (!selfClosing) {
      stack.push(element);
    }
    cursor = index + 1;
  }

  if (stack.length !== 1) {
    const unclosed = stack[stack.length - 1];
    throw new Error(`Malformed XML: unclosed tag <${unclosed.name}>`);
  }

  return root;
}

export function serializeXml(node) {
  if (node.type === 'document') {
    return node.children.map(serializeXml).join('');
  }
  if (node.type === 'text') {
    return node.value.replace(INVALID_XML_CONTROL_CHARS, '');
  }
  if (node.type === 'pi' || node.type === 'comment' || node.type === 'cdata') {
    return node.raw;
  }
  if (node.type === 'element') {
    const attrs = node.attrs.length > 0
      ? ` ${node.attrs.map((attr) => `${attr.name}="${attr.value}"`).join(' ')}`
      : '';
    if (node.children.length === 0) {
      return `<${node.name}${attrs}/>`;
    }
    return `<${node.name}${attrs}>${node.children.map(serializeXml).join('')}</${node.name}>`;
  }
  return '';
}

function isWhitespaceText(node) {
  return node.type === 'text' && /^\s*$/.test(node.value);
}

function reorderElementChildren(element, orderList) {
  const rankMap = new Map(orderList.map((name, index) => [name, index]));
  const elementChildren = [];
  let hasElements = false;

  for (const child of element.children) {
    if (child.type === 'element') {
      hasElements = true;
      elementChildren.push(child);
    }
  }

  if (!hasElements || elementChildren.length <= 1) {
    return;
  }

  const ordered = elementChildren
    .map((child, originalIndex) => ({
      child,
      originalIndex,
      rank: rankMap.has(child.name) ? rankMap.get(child.name) : orderList.length,
    }))
    .sort((left, right) => {
      if (left.rank !== right.rank) {
        return left.rank - right.rank;
      }
      return left.originalIndex - right.originalIndex;
    })
    .map((item) => item.child);

  let orderedIndex = 0;
  element.children = element.children.map((child) => {
    if (child.type === 'element') {
      const next = ordered[orderedIndex];
      orderedIndex += 1;
      return next;
    }
    return child;
  });
}

function parseFiniteInteger(value, { allowNegative = false } = {}) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === '' || trimmed === 'undefined' || trimmed === 'NaN' || trimmed === 'null') {
    return null;
  }
  if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  const rounded = Math.round(parsed);
  if (!allowNegative && rounded < 0) {
    return 0;
  }
  return rounded;
}

function sanitizeHexColor(value, fallback = 'auto') {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === 'auto') {
    return 'auto';
  }
  const withoutHash = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-fA-F]{6}$/.test(withoutHash)) {
    return withoutHash;
  }
  if (/^[0-9a-fA-F]{3}$/.test(withoutHash)) {
    return withoutHash
      .split('')
      .map((ch) => `${ch}${ch}`)
      .join('');
  }
  return fallback;
}

function sanitizeBorderElement(borderEl) {
  const rawVal = (getAttr(borderEl, 'w:val') || '').trim().toLowerCase();
  const rawSz = (getAttr(borderEl, 'w:sz') || '').trim().toLowerCase();

  if (rawVal === 'none' || rawVal === 'nil' || rawSz === 'none' || rawSz === 'nil') {
    borderEl.attrs = [{ name: 'w:val', value: 'nil' }];
    return;
  }

  if (!rawVal) {
    setAttr(borderEl, 'w:val', 'single');
  }

  if (getAttr(borderEl, 'w:sz') !== undefined) {
    const parsedSz = parseFiniteInteger(getAttr(borderEl, 'w:sz'));
    setAttr(borderEl, 'w:sz', parsedSz === null ? 0 : parsedSz);
  }

  if (getAttr(borderEl, 'w:space') !== undefined) {
    const parsedSpace = parseFiniteInteger(getAttr(borderEl, 'w:space'));
    setAttr(borderEl, 'w:space', parsedSpace === null ? 0 : parsedSpace);
  }

  if (getAttr(borderEl, 'w:color') !== undefined) {
    setAttr(borderEl, 'w:color', sanitizeHexColor(getAttr(borderEl, 'w:color'), 'auto'));
  }
}

function sanitizePageMargins(pgMarEl, layoutMetrics) {
  const margins = {
    ...DEFAULT_MARGIN_VALUES,
    ...(layoutMetrics?.pageMargins || {}),
  };

  for (const side of ['top', 'right', 'bottom', 'left', 'header', 'footer', 'gutter']) {
    const attrName = `w:${side}`;
    const allowNegative = side === 'top' || side === 'bottom';
    const parsed = parseFiniteInteger(getAttr(pgMarEl, attrName), { allowNegative });
    const fallback = Number.isFinite(margins[side]) ? Math.round(margins[side]) : DEFAULT_MARGIN_VALUES[side];
    setAttr(pgMarEl, attrName, parsed === null ? fallback : parsed);
  }
}

function sanitizeTableElement(tblEl) {
  const tblPrNodes = [];
  const tblGridNodes = [];
  const otherElementNodes = [];

  for (const child of tblEl.children) {
    if (child.type !== 'element') {
      continue;
    }
    if (child.name === 'w:tblPr') {
      tblPrNodes.push(child);
    } else if (child.name === 'w:tblGrid') {
      tblGridNodes.push(child);
    } else {
      otherElementNodes.push(child);
    }
  }

  // Keep a single <w:tblGrid>, choosing the one with the most <w:gridCol> definitions if multiple exist.
  let chosenGrid = null;
  let maxGridCols = -1;
  for (const grid of tblGridNodes) {
    const colCount = grid.children.filter((child) => child.type === 'element' && child.name === 'w:gridCol').length;
    if (colCount > maxGridCols) {
      maxGridCols = colCount;
      chosenGrid = grid;
    }
  }

  const rebuilt = [];
  for (const node of tblPrNodes) {
    rebuilt.push(node);
  }
  if (chosenGrid) {
    rebuilt.push(chosenGrid);
  }
  for (const node of otherElementNodes) {
    rebuilt.push(node);
  }

  tblEl.children = rebuilt;
}

function sanitizeBodyElement(bodyEl) {
  const sectPrNodes = [];
  const keptChildren = [];

  for (const child of bodyEl.children) {
    if (child.type === 'element' && child.name === 'w:sectPr') {
      sectPrNodes.push(child);
    } else {
      keptChildren.push(child);
    }
  }

  if (sectPrNodes.length > 0) {
    // ECMA-376 CT_Body requires the single document-level <w:sectPr> to be the last child of <w:body>.
    const lastSectPr = sectPrNodes[sectPrNodes.length - 1];
    keptChildren.push(lastSectPr);
    bodyEl.children = keptChildren;
  }
}

function sanitizeTableCellElement(tcEl) {
  const elementChildren = tcEl.children.filter((child) => child.type === 'element');
  const lastElement = elementChildren[elementChildren.length - 1];
  if (!lastElement || lastElement.name !== 'w:p') {
    tcEl.children.push({ type: 'element', name: 'w:p', attrs: [], children: [] });
  }
}

function sanitizeElementTree(node, parentName, context) {
  if (node.type === 'document') {
    for (const child of node.children) {
      sanitizeElementTree(child, null, context);
    }
    return;
  }

  if (node.type !== 'element') {
    return;
  }

  if (node.name === 'w:body') {
    sanitizeBodyElement(node);
  } else if (node.name === 'w:tbl') {
    sanitizeTableElement(node);
  } else if (node.name === 'w:tc') {
    sanitizeTableCellElement(node);
  } else if (node.name === 'w:pgMar') {
    sanitizePageMargins(node, context.layoutMetrics);
  } else if (node.name === 'w:pgSz') {
    const width = parseFiniteInteger(getAttr(node, 'w:w'));
    const height = parseFiniteInteger(getAttr(node, 'w:h'));
    if (width !== null) setAttr(node, 'w:w', Math.max(1, width));
    if (height !== null) setAttr(node, 'w:h', Math.max(1, height));
  } else if (node.name === 'w:gridCol') {
    const width = parseFiniteInteger(getAttr(node, 'w:w'));
    if (width !== null) {
      setAttr(node, 'w:w', Math.max(1, width));
    }
  } else if (
    WIDTH_ELEMENT_NAMES.has(node.name) ||
    (CELL_MARGIN_CONTAINER_NAMES.has(parentName) && BORDER_ELEMENT_NAMES.has(node.name))
  ) {
    const typeAttr = (getAttr(node, 'w:type') || 'dxa').toLowerCase();
    if (typeAttr === 'dxa' && getAttr(node, 'w:w') !== undefined) {
      const width = parseFiniteInteger(getAttr(node, 'w:w'));
      if (width !== null) {
        setAttr(node, 'w:w', width);
      }
    }
  } else if (BORDER_CONTAINER_NAMES.has(parentName) && BORDER_ELEMENT_NAMES.has(node.name)) {
    sanitizeBorderElement(node);
  } else if (node.name === 'w:spacing') {
    for (const attrName of ['w:before', 'w:after', 'w:line', 'w:beforeLines', 'w:afterLines']) {
      if (getAttr(node, attrName) !== undefined) {
        const parsed = parseFiniteInteger(getAttr(node, attrName));
        if (parsed === null) {
          removeAttr(node, attrName);
        } else {
          setAttr(node, attrName, parsed);
        }
      }
    }
  } else if (node.name === 'w:ind') {
    for (const attrName of ['w:left', 'w:right', 'w:hanging', 'w:firstLine', 'w:start', 'w:end']) {
      if (getAttr(node, attrName) !== undefined) {
        const parsed = parseFiniteInteger(getAttr(node, attrName), { allowNegative: true });
        if (parsed === null) {
          removeAttr(node, attrName);
        } else {
          setAttr(node, attrName, parsed);
        }
      }
    }
  } else if (node.name === 'w:color') {
    if (getAttr(node, 'w:val') !== undefined) {
      setAttr(node, 'w:val', sanitizeHexColor(getAttr(node, 'w:val'), 'auto'));
    }
  } else if (node.name === 'w:shd') {
    if (getAttr(node, 'w:fill') !== undefined) {
      setAttr(node, 'w:fill', sanitizeHexColor(getAttr(node, 'w:fill'), 'auto'));
    }
    if (getAttr(node, 'w:color') !== undefined) {
      setAttr(node, 'w:color', sanitizeHexColor(getAttr(node, 'w:color'), 'auto'));
    }
  } else if (node.name === 'wp:docPr') {
    context.docPrId += 1;
    setAttr(node, 'id', context.docPrId);
  } else if (node.name === 'pic:cNvPr') {
    context.cNvPrId += 1;
    setAttr(node, 'id', context.cNvPrId);
  }

  for (const child of node.children) {
    sanitizeElementTree(child, node.name, context);
  }

  const orderList = CHILD_ORDER_BY_ELEMENT[node.name];
  if (orderList) {
    reorderElementChildren(node, orderList);
  }
}

export function sanitizeDocumentXml(documentXml, layoutMetrics) {
  const tree = parseXml(documentXml);
  sanitizeElementTree(tree, null, {
    layoutMetrics,
    docPrId: 0,
    cNvPrId: 0,
  });
  return serializeXml(tree);
}

export function collectReferencedRelationshipIds(xmlStrings) {
  const ids = new Set();
  for (const xml of xmlStrings) {
    if (typeof xml !== 'string') {
      continue;
    }
    for (const match of xml.matchAll(/\br:(?:embed|id|link)="([^"]+)"/g)) {
      ids.add(match[1]);
    }
  }
  return ids;
}

export function pruneOrphanedMediaRelationships(documentRelsXml, referencedIds) {
  const tree = parseXml(documentRelsXml);
  const rootEl = tree.children.find((child) => child.type === 'element' && child.name === 'Relationships');
  if (!rootEl) {
    return {
      xml: documentRelsXml,
      retainedMediaPaths: new Set(),
      removedMediaPaths: new Set(),
    };
  }

  const retainedMediaPaths = new Set();
  const removedMediaPaths = new Set();
  const nextChildren = [];

  for (const child of rootEl.children) {
    if (child.type !== 'element' || child.name !== 'Relationship') {
      if (!isWhitespaceText(child) || nextChildren.length > 0) {
        nextChildren.push(child);
      }
      continue;
    }

    const type = getAttr(child, 'Type') || '';
    const id = getAttr(child, 'Id') || '';
    const target = (getAttr(child, 'Target') || '').replace(/^\.\//, '').replace(/\\/g, '/');
    const isImageRel = type === IMAGE_RELATIONSHIP_TYPE;

    if (isImageRel && !referencedIds.has(id)) {
      if (target.startsWith('media/')) {
        removedMediaPaths.add(`word/${target}`);
      }
      continue;
    }

    if (isImageRel && target.startsWith('media/')) {
      retainedMediaPaths.add(`word/${target}`);
    }
    nextChildren.push(child);
  }

  rootEl.children = nextChildren;
  return {
    xml: serializeXml(tree),
    retainedMediaPaths,
    removedMediaPaths,
  };
}

export function ensureMediaContentTypes(contentTypesXml, mediaPaths) {
  const tree = parseXml(contentTypesXml);
  const typesEl = tree.children.find((child) => child.type === 'element' && child.name === 'Types');
  if (!typesEl) {
    return contentTypesXml;
  }

  const declaredExtensions = new Set();
  for (const child of typesEl.children) {
    if (child.type === 'element' && child.name === 'Default') {
      const ext = (getAttr(child, 'Extension') || '').toLowerCase();
      if (ext) {
        declaredExtensions.add(ext);
      }
    }
  }

  const missingDefaults = [];
  for (const mediaPath of mediaPaths) {
    const extMatch = mediaPath.toLowerCase().match(/\.([a-z0-9]+)$/);
    if (!extMatch) {
      continue;
    }
    const ext = extMatch[1];
    if (declaredExtensions.has(ext)) {
      continue;
    }
    const contentType = MEDIA_CONTENT_TYPES_BY_EXTENSION.get(ext);
    if (!contentType) {
      continue;
    }
    declaredExtensions.add(ext);
    missingDefaults.push({
      type: 'element',
      name: 'Default',
      attrs: [
        { name: 'Extension', value: ext },
        { name: 'ContentType', value: contentType },
      ],
      children: [],
    });
  }

  if (missingDefaults.length === 0) {
    return contentTypesXml;
  }

  const firstOverrideIndex = typesEl.children.findIndex(
    (child) => child.type === 'element' && child.name === 'Override'
  );
  if (firstOverrideIndex === -1) {
    typesEl.children.push(...missingDefaults);
  } else {
    typesEl.children.splice(firstOverrideIndex, 0, ...missingDefaults);
  }

  return serializeXml(tree);
}
