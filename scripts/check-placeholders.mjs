/**
 * Fails the build if any `[[TODO` placeholder made it into dist/.
 * Runs after `astro build` (see package.json), so an unfinished page can
 * never be deployed by accident.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2] ?? 'dist';
const textFile = /\.(html|xml|txt|json|webmanifest)$/;
const problems = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (textFile.test(entry.name)) {
      const text = readFileSync(full, 'utf8');
      const matches = text.match(/\[\[TODO[^\]]*\]\]/g);
      if (matches) problems.push(`${full}: ${[...new Set(matches)].join(' | ')}`);
    }
  }
}

walk(root);

if (problems.length > 0) {
  console.error(`\n✗ ${problems.length} built file(s) still contain [[TODO]] placeholders:\n`);
  for (const p of problems) console.error(`  ${p}`);
  console.error('\nFill them in, or mark the page draft, before deploying.\n');
  process.exit(1);
}
console.log('✓ No [[TODO]] placeholders in ' + root);
