/**
 * Markdown plugin (for Astro's Sätteri processor) that removes
 * `[[TODO ...]]` placeholders from Markdown bodies.
 *
 * Used only for production builds (see astro.config.mjs), so the dev
 * server still shows every placeholder as a reminder of what to write.
 *
 * - A paragraph or list item that is nothing but placeholders is dropped,
 *   and so is a list left with no items.
 * - A placeholder inside a sentence is cut out of it.
 * - A heading with nothing left under it (before the next heading of the
 *   same or higher level) is dropped too, so no empty sections remain.
 */
const PLACEHOLDER = /\[\[TODO[^\]]*\]\]/g;
const BLOCKS = new Set(['paragraph', 'listItem', 'list', 'blockquote']);

/** @typedef {{ type: string, depth?: number, children?: Node[] }} Node */

/**
 * Works out what to do with `node` without changing anything yet.
 * Returns `{ keep, ops }`: whether the node survives, and the edits to make
 * inside it if it does.
 */
function plan(node, ctx) {
  if (node.type === 'paragraph') {
    const text = ctx.textContent(node);
    if (!PLACEHOLDER.test(text)) return { keep: true, ops: [] };
    PLACEHOLDER.lastIndex = 0;
    const cleaned = text.replace(PLACEHOLDER, '').replace(/\s+/g, ' ').trim();
    if (cleaned === '') return { keep: false, ops: [] };
    // Mixed text and placeholder. Only rewrite plain-text paragraphs, so no
    // links or emphasis are lost; anything else is left for the build check.
    const plain = (node.children ?? []).every((c) => c.type === 'text');
    const ops = plain
      ? [
          () =>
            ctx.replaceNode(node, {
              type: 'paragraph',
              children: [{ type: 'text', value: cleaned }],
            }),
        ]
      : [];
    return { keep: true, ops };
  }

  if (!Array.isArray(node.children)) return { keep: true, ops: [] };

  const kept = [];
  const ops = [];
  for (const child of node.children) {
    const result = plan(child, ctx);
    if (result.keep) {
      kept.push(child);
      ops.push(...result.ops);
    } else {
      ops.push(() => ctx.removeNode(child));
    }
  }

  // Drop headings that no longer have anything under them.
  for (let i = kept.length - 1; i >= 0; i--) {
    const heading = kept[i];
    if (heading.type !== 'heading') continue;
    const next = kept[i + 1];
    if (!next || (next.type === 'heading' && (next.depth ?? 0) <= (heading.depth ?? 0))) {
      kept.splice(i, 1);
      ops.push(() => ctx.removeNode(heading));
    }
  }

  if (node.children.length > 0 && kept.length === 0 && BLOCKS.has(node.type)) {
    return { keep: false, ops: [] };
  }
  return { keep: true, ops };
}

export const hidePlaceholdersPlugin = {
  name: 'hide-placeholders',
  before(root, ctx) {
    for (const op of plan(root, ctx).ops) op();
  },
};
