/**
 * Helpers for [[TODO: ...]] placeholders.
 *
 * Placeholder text is written as [[TODO: what is missing]] in content files.
 * On the dev server these helpers wrap it in <span class="todo">, which
 * global.css styles as a quiet dashed note. Production builds leave it out:
 * Markdown bodies are cleaned by hide-placeholders.mjs, frontmatter text by
 * the Text component, and pages skip links that would lead nowhere.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';

/** True on the dev server, where placeholders should stay visible. */
export const showPlaceholders = import.meta.env.DEV;

/** True when `text` still has something in it once placeholders are removed. */
export function hasRealText(text: string | undefined): boolean {
  return (text ?? '').replace(TODO_PATTERN, '').trim() !== '';
}

/** True when public/resume.pdf exists, so the download link never 404s. */
export const hasResumePdf = existsSync(path.join(process.cwd(), 'public/resume.pdf'));

/** Matches one placeholder, e.g. "[[TODO: add outcomes]]". */
const TODO_PATTERN = /\[\[TODO[^\]]*\]\]/g;

/** Split a string into normal text and placeholder parts. */
export function splitTodo(text: string): { text: string; todo: boolean }[] {
  const parts: { text: string; todo: boolean }[] = [];
  let last = 0;
  for (const match of text.matchAll(TODO_PATTERN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start), todo: false });
    parts.push({ text: match[0], todo: true });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), todo: false });
  return parts;
}

/**
 * Wrap placeholders inside a string of HTML (such as rendered Markdown).
 *
 * The pattern below walks the HTML piece by piece: each piece is either a
 * tag (`<...>`) or the text between tags. Tags are returned untouched, so
 * attributes like alt="[[TODO]]" are never changed; only visible text is.
 */
export function wrapTodoInHtml(html: string): string {
  return html.replace(/(<[^>]*>)|([^<]+)/g, (_match, tag: string | undefined, text: string) =>
    tag !== undefined ? tag : text.replace(TODO_PATTERN, '<span class="todo">$&</span>'),
  );
}

/** What a visitor sees in place of content that isn't written yet. */
export const COMING_SOON = 'Coming soon';

/**
 * A metric ready to show. In production, a missing number reads "—" and a
 * missing label "Coming soon", so the slot stays visible as a placeholder.
 */
export function displayMetric(metric: { value: string; label: string }) {
  if (showPlaceholders) return metric;
  return {
    value: hasRealText(metric.value) ? metric.value : '—',
    label: hasRealText(metric.label) ? metric.label : COMING_SOON,
  };
}

/** True when a Markdown body has real prose, not only headings and placeholders. */
export function hasWrittenBody(markdown: string | undefined): boolean {
  const prose = (markdown ?? '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
  return hasRealText(prose);
}
