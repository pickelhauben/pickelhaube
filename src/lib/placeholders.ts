/**
 * Helpers for `[[TODO]]` placeholders.
 *
 * In development they are shown, as reminders. In production builds they
 * are hidden: Markdown bodies are cleaned by hide-placeholders.mjs,
 * and pages use these helpers for everything else.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';

/** True on the dev server, where placeholders should stay visible. */
export const showPlaceholders = import.meta.env.DEV;

/** True when `text` still has something in it once placeholders are removed. */
export function hasRealText(text: string | undefined): boolean {
  return (text ?? '').replace(/\[\[TODO[^\]]*\]\]/g, '').trim() !== '';
}

/** True when public/resume.pdf exists, so the download link never 404s. */
export const hasResumePdf = existsSync(path.join(process.cwd(), 'public/resume.pdf'));
