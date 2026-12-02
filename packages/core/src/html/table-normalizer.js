import { getDomAdapter, getDomNodeTypes } from '../contracts/runtime.js';
import { resolveDocumentLayout } from '../style/document-layout.js';
import { resolveDocumentStyle } from '../style/document-style.js';

const TABLE_CELL_BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DD',
  'DETAILS',
  'DIALOG',
  'DIV',
  'DL',
  'DT',
  'FIELDSET',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'FORM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HGROUP',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'UL',
]);

const LIST_TAG_NAMES = new Set(['OL', 'UL']);

const LIST_ITEM_COMPLEX_BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DETAILS',
  'DIALOG',
  'DIV',
  'DL',
  'FIELDSET',
  'FIGURE',
  'FOOTER',
  'FORM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HGROUP',
  'HR',
  'MAIN',
  'NAV',
  'PRE',
  'SECTION',
  'TABLE',
]);

const LIST_CONTINUATION_INDENT_PT = 36;

function isTableCellBlockElement(node, nodeCtor) {
  return node.nodeType === nodeCtor.ELEMENT_NODE && TABLE_CELL_BLOCK_TAGS.has(node.tagName);
}

function getOwningTable(cell) {
  let parent = cell.parentNode;
  while (parent) {
    if (parent.tagName === 'TABLE') {
      return parent;
    }
    parent = parent.parentNode;
  }
  return null;
}

function wrapTableCellInlineChildren(cell, doc, nodeCtor) {
  const childNodes = [...cell.childNodes];
  if (childNodes.length === 0) {
    return;
  }

  const hasInlineChild = childNodes.some((node) => {
    if (isTableCellBlockElement(node, nodeCtor)) {
      return false;
    }
    return !(node.nodeType === nodeCtor.TEXT_NODE && !node.nodeValue.trim());
  });
  if (!hasInlineChild) {
    return;
  }

  const fragment = doc.createDocumentFragment();
  let inlineBuffer = [];

  function flushInlineBuffer() {
    if (inlineBuffer.length === 0) {
      return;
    }

    const hasMeaningfulContent = inlineBuffer.some(
      (node) => !(node.nodeType === nodeCtor.TEXT_NODE && !node.nodeValue.trim())
    );

    if (hasMeaningfulContent) {
      const paragraph = doc.createElement('p');
      for (const inlineNode of inlineBuffer) {
        paragraph.appendChild(inlineNode.cloneNode(true));
      }
      fragment.appendChild(paragraph);
    }

    inlineBuffer = [];
  }

  for (const childNode of childNodes) {
    if (isTableCellBlockElement(childNode, nodeCtor)) {
      flushInlineBuffer();
      fragment.appendChild(childNode.cloneNode(true));
      continue;
    }
    inlineBuffer.push(childNode);
  }
  flushInlineBuffer();

  cell.innerHTML = '';
  cell.appendChild(fragment);
}

function getTableCellSpan(cell) {
  const colspan = Number.parseInt(cell.getAttribute('colspan') || '1', 10);
  return Number.isFinite(colspan) && colspan > 0 ? colspan : 1;
}

function getTableColumnCount(table) {
  const rows = [...table.querySelectorAll('tr')];
  return Math.max(
    1,
    ...rows.map((row) => [...row.children].reduce((sum, cell) => sum + getTableCellSpan(cell), 0))
  );
}

function preserveBlockquoteLineBreaks(blockquote, doc, nodeFilterCtor) {
  const paragraphs = [...blockquote.querySelectorAll('p')];

  for (const paragraph of paragraphs) {
    const textNodes = [];
    const walker = doc.createTreeWalker(paragraph, nodeFilterCtor.SHOW_TEXT);
    let currentNode = walker.nextNode();

    while (currentNode) {
      textNodes.push(currentNode);
      currentNode = walker.nextNode();
    }

    for (const textNode of textNodes) {
      const text = textNode.nodeValue;
      if (!text || !text.includes('\n')) {
        continue;
      }

      const fragment = doc.createDocumentFragment();
      const parts = text.split('\n');
      for (let index = 0; index < parts.length; index += 1) {
        if (parts[index] !== '') {
          fragment.appendChild(doc.createTextNode(parts[index]));
        }
        if (index < parts.length - 1) {
          fragment.appendChild(doc.createElement('br'));
        }
      }

      textNode.replaceWith(fragment);
    }
  }
}

function splitBlockquoteParagraphsOnBreaks(blockquote, doc) {
  const paragraphs = [...blockquote.querySelectorAll('p')];

  for (const paragraph of paragraphs) {
    const childNodes = [...paragraph.childNodes];
    if (!childNodes.some((node) => node.nodeName === 'BR')) {
      paragraph.style.margin = '0';
      continue;
    }

    const replacement = doc.createDocumentFragment();
    let nextParagraph = doc.createElement('p');
    nextParagraph.style.margin = '0';

    for (const childNode of childNodes) {
      if (childNode.nodeName === 'BR') {
        if (!nextParagraph.hasChildNodes()) {
          nextParagraph.appendChild(doc.createTextNode(' '));
        }
        replacement.appendChild(nextParagraph);
        nextParagraph = doc.createElement('p');
        nextParagraph.style.margin = '0';
        continue;
      }

      nextParagraph.appendChild(childNode.cloneNode(true));
    }

    if (!nextParagraph.hasChildNodes()) {
      nextParagraph.appendChild(doc.createTextNode(' '));
    }
    replacement.appendChild(nextParagraph);
    paragraph.replaceWith(replacement);
  }
}

function transformBlockquoteToTable(blockquote, doc, resolvedStyle, nodeCtor) {
  const table = doc.createElement('table');
  table.className = 'blockquote-table';
  table.setAttribute('role', 'presentation');
  table.setAttribute('width', '100%');
  table.style.width = '100%';
  table.style.borderCollapse = 'collapse';
  table.style.tableLayout = 'fixed';
  table.style.margin = '0 0 10pt';

  const row = doc.createElement('tr');
  const cell = doc.createElement('td');
  cell.setAttribute(
    'style',
    [
      'border-top: none',
      'border-right: none',
      'border-bottom: none',
      `border-left: 4px solid ${resolvedStyle.blockquote.borderColor}`,
      `background-color: ${resolvedStyle.blockquote.backgroundColor}`,
      `color: ${resolvedStyle.blockquote.textColor}`,
      `font-style: ${resolvedStyle.blockquote.italic ? 'italic' : 'normal'}`,
      'padding: 6pt 0 6pt 12pt',
      'vertical-align: top',
    ].join('; ')
  );

  const childNodes = [...blockquote.childNodes].filter((node) => {
    return !(node.nodeType === nodeCtor.TEXT_NODE && !node.nodeValue.trim());
  });

  if (childNodes.length === 0) {
    const paragraph = doc.createElement('p');
    paragraph.style.margin = '0';
    paragraph.appendChild(doc.createTextNode(' '));
    cell.appendChild(paragraph);
  } else {
    for (const childNode of childNodes) {
      if (childNode.nodeType === nodeCtor.ELEMENT_NODE && childNode.tagName === 'P') {
        const paragraph = doc.createElement('p');
        paragraph.style.margin = '0';
        const paragraphChildren = [...childNode.childNodes];
        if (paragraphChildren.length === 0) {
          paragraph.appendChild(doc.createTextNode(' '));
        } else {
          for (const paragraphChild of paragraphChildren) {
            paragraph.appendChild(paragraphChild.cloneNode(true));
          }
        }
        cell.appendChild(paragraph);
        continue;
      }

      const paragraph = doc.createElement('p');
      paragraph.style.margin = '0';
      paragraph.appendChild(childNode.cloneNode(true));
      cell.appendChild(paragraph);
    }
  }

  row.appendChild(cell);
  table.appendChild(row);
  blockquote.replaceWith(table);
}

function isWhitespaceTextNode(node, nodeCtor) {
  return node.nodeType === nodeCtor.TEXT_NODE && !node.nodeValue.trim();
}

function hasAncestorList(element) {
  let parent = element.parentNode;
  while (parent) {
    if (LIST_TAG_NAMES.has(parent.tagName)) {
      return true;
    }
    parent = parent.parentNode;
  }
  return false;
}

function applyContinuationIndent(paragraphEl, depth) {
  const existingStyle = (paragraphEl.getAttribute('style') || '').trim();
  if (/\bmargin-left\s*:/i.test(existingStyle)) {
    return;
  }

  const indentDecl = `margin-left: ${depth * LIST_CONTINUATION_INDENT_PT}pt`;
  const nextStyle = existingStyle
    ? `${existingStyle.replace(/;\s*$/, '')}; ${indentDecl}`
    : indentDecl;
  paragraphEl.setAttribute('style', nextStyle);
}

function partitionListItemChildren(listItem, doc, nodeCtor) {
  const leadNodes = [];
  const hoistedNodes = [];
  let trailingInlineBuffer = [];
  let hasSeenLeadBlock = false;
  let hasAnyLeadInline = false;
  let hasStartedHoisting = false;

  function flushTrailingInline() {
    if (trailingInlineBuffer.length === 0) {
      return;
    }

    const hasMeaningful = trailingInlineBuffer.some((node) => !isWhitespaceTextNode(node, nodeCtor));
    if (hasMeaningful) {
      const paragraph = doc.createElement('p');
      for (const inlineNode of trailingInlineBuffer) {
        paragraph.appendChild(inlineNode.cloneNode(true));
      }
      hoistedNodes.push(paragraph);
    }
    trailingInlineBuffer = [];
  }

  for (const childNode of [...listItem.childNodes]) {
    if (hasStartedHoisting) {
      if (
        childNode.nodeType === nodeCtor.ELEMENT_NODE &&
        (LIST_ITEM_COMPLEX_BLOCK_TAGS.has(childNode.tagName) ||
          LIST_TAG_NAMES.has(childNode.tagName) ||
          childNode.tagName === 'P')
      ) {
        flushTrailingInline();
        hoistedNodes.push(childNode.cloneNode(true));
      } else {
        trailingInlineBuffer.push(childNode);
      }
      continue;
    }

    if (isWhitespaceTextNode(childNode, nodeCtor)) {
      if (hasAnyLeadInline && !hasSeenLeadBlock) {
        leadNodes.push(childNode.cloneNode(true));
      }
      continue;
    }

    if (childNode.nodeType === nodeCtor.TEXT_NODE) {
      if (hasSeenLeadBlock) {
        hasStartedHoisting = true;
        trailingInlineBuffer.push(childNode);
      } else {
        hasAnyLeadInline = true;
        leadNodes.push(childNode.cloneNode(true));
      }
      continue;
    }

    if (childNode.nodeType === nodeCtor.ELEMENT_NODE) {
      if (LIST_ITEM_COMPLEX_BLOCK_TAGS.has(childNode.tagName)) {
        hasStartedHoisting = true;
        hoistedNodes.push(childNode.cloneNode(true));
        continue;
      }

      if (childNode.tagName === 'P') {
        if (!hasSeenLeadBlock && !hasAnyLeadInline) {
          hasSeenLeadBlock = true;
          leadNodes.push(childNode.cloneNode(true));
        } else {
          hasStartedHoisting = true;
          hoistedNodes.push(childNode.cloneNode(true));
        }
        continue;
      }

      if (LIST_TAG_NAMES.has(childNode.tagName)) {
        hasSeenLeadBlock = true;
        leadNodes.push(childNode.cloneNode(true));
        continue;
      }

      if (hasSeenLeadBlock) {
        hasStartedHoisting = true;
        trailingInlineBuffer.push(childNode);
      } else {
        hasAnyLeadInline = true;
        leadNodes.push(childNode.cloneNode(true));
      }
    }
  }

  flushTrailingInline();
  return { leadNodes, hoistedNodes };
}

function createContinuationList(sourceList, doc, startNumber) {
  const nextList = doc.createElement(sourceList.tagName.toLowerCase());
  const className = sourceList.getAttribute('class');
  const styleAttr = sourceList.getAttribute('style');
  if (className) {
    nextList.setAttribute('class', className);
  }
  if (styleAttr) {
    nextList.setAttribute('style', styleAttr);
  }
  if (sourceList.tagName === 'OL') {
    nextList.setAttribute('start', String(startNumber));
    nextList.setAttribute('data-start', String(startNumber));
  }
  return nextList;
}

function normalizeListElement(listEl, doc, nodeCtor, depth = 1) {
  const isOrdered = listEl.tagName === 'OL';
  const rawStart = isOrdered ? listEl.getAttribute('start') : null;
  const parsedStart = rawStart !== null ? Number.parseInt(rawStart, 10) : 1;
  const startNumber = Number.isFinite(parsedStart) && parsedStart >= 1 ? parsedStart : 1;

  if (isOrdered && rawStart !== null && !listEl.getAttribute('data-start')) {
    listEl.setAttribute('data-start', String(startNumber));
  }

  const listItems = [...listEl.children].filter((child) => child.tagName === 'LI');
  for (const listItem of listItems) {
    const nestedLists = [...listItem.children].filter((child) => LIST_TAG_NAMES.has(child.tagName));
    for (const nestedList of nestedLists) {
      normalizeListElement(nestedList, doc, nodeCtor, depth + 1);
    }
  }

  const partitionedItems = listItems.map((listItem) => ({
    listItem,
    ...partitionListItemChildren(listItem, doc, nodeCtor),
  }));

  const needsSplit = partitionedItems.some((item) => item.hoistedNodes.length > 0);
  if (!needsSplit) {
    return;
  }

  const replacement = doc.createDocumentFragment();
  let currentList = null;
  let currentItemNumber = startNumber;

  for (const { leadNodes, hoistedNodes } of partitionedItems) {
    if (!currentList) {
      currentList = createContinuationList(listEl, doc, currentItemNumber);
    }

    const nextItem = doc.createElement('li');
    if (leadNodes.length === 0) {
      const placeholder = doc.createElement('p');
      placeholder.appendChild(doc.createTextNode(' '));
      nextItem.appendChild(placeholder);
    } else {
      for (const leadNode of leadNodes) {
        nextItem.appendChild(leadNode);
      }
    }

    currentList.appendChild(nextItem);
    currentItemNumber += 1;

    if (hoistedNodes.length > 0) {
      replacement.appendChild(currentList);
      currentList = null;

      for (const hoistedNode of hoistedNodes) {
        if (hoistedNode.nodeType === nodeCtor.ELEMENT_NODE && hoistedNode.tagName === 'P') {
          applyContinuationIndent(hoistedNode, depth);
        }
        replacement.appendChild(hoistedNode);
      }
    }
  }

  if (currentList) {
    replacement.appendChild(currentList);
  }

  listEl.replaceWith(replacement);
}

function normalizeLists(doc, nodeCtor) {
  const topLevelLists = [...doc.querySelectorAll('ol, ul')].filter(
    (listEl) => !hasAncestorList(listEl)
  );

  for (const listEl of topLevelLists) {
    normalizeListElement(listEl, doc, nodeCtor, 1);
  }
}

export function normalizeTables(
  html,
  resolvedStyle = resolveDocumentStyle(),
  layoutMetrics = resolveDocumentLayout(resolvedStyle.page.marginPreset),
  runtime = {}
) {
  const dom = getDomAdapter(runtime);
  const doc = dom.parseHtml(`<!DOCTYPE html><html><body>${html}</body></html>`);
  const { Node, NodeFilter } = getDomNodeTypes(runtime, doc);

  const tables = [...doc.querySelectorAll('table')]
    .filter((table) => !table.classList.contains('code-block-table'));

  for (const table of tables) {
    const columnCount = getTableColumnCount(table);
    table.setAttribute('width', String(layoutMetrics.contentWidthPx));
    table.style.width = `${layoutMetrics.contentWidthPx}px`;
    table.style.maxWidth = `${layoutMetrics.contentWidthPx}px`;
    table.style.tableLayout = 'fixed';
    table.style.borderCollapse = 'collapse';

    const cells = [...table.querySelectorAll('th, td')]
      .filter((cell) => getOwningTable(cell) === table);
    for (const cell of cells) {
      const span = getTableCellSpan(cell);
      const cellWidthPx = Math.max(
        48,
        Math.floor((layoutMetrics.contentWidthPx * span) / columnCount)
      );

      cell.setAttribute('width', String(cellWidthPx));
      cell.style.width = `${cellWidthPx}px`;
      cell.style.maxWidth = `${cellWidthPx}px`;
      cell.style.overflowWrap = 'anywhere';
      cell.style.wordBreak = 'break-word';
      cell.style.whiteSpace = 'normal';

      if (cell.tagName === 'TH') {
        cell.style.backgroundColor = resolvedStyle.tables.headerBackgroundColor;
        cell.style.color = resolvedStyle.tables.headerTextColor;
        cell.style.fontWeight = '700';
      }

      wrapTableCellInlineChildren(cell, doc, Node);
    }
  }

  const blockquotes = [...doc.querySelectorAll('blockquote')];
  for (const blockquote of blockquotes) {
    preserveBlockquoteLineBreaks(blockquote, doc, NodeFilter);
    splitBlockquoteParagraphsOnBreaks(blockquote, doc);
    transformBlockquoteToTable(blockquote, doc, resolvedStyle, Node);
  }

  normalizeLists(doc, Node);

  return doc.body.innerHTML;
}