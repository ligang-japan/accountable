import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Every color is a token in tokens.css: no other file holds a color value (spec, Look and feel). */

const SRC = join(__dirname, '..');
const INDEX_HTML = join(SRC, '..', 'index.html');

const NAMED_COLORS = 'white|black|red|green|blue|gray|grey|silver|yellow|orange|purple|pink|navy|teal';
const COLOR_VALUE = new RegExp(
  [
    '#[0-9a-fA-F]{3,8}\\b',
    '\\b(?:rgba?|hsla?)\\(',
    // A named color as a CSS value or a quoted string, but not words like white-space.
    `:\\s*(?:${NAMED_COLORS})\\b(?!-)`,
    `['"](?:${NAMED_COLORS})['"]`,
  ].join('|'),
  'i',
);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'test-fixtures' ? [] : sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function strayColors(text: string): string[] {
  return text
    .split('\n')
    .map((line, i) => ({ line, n: i + 1 }))
    .filter(({ line }) => COLOR_VALUE.test(line))
    .map(({ line, n }) => `${n}: ${line.trim()}`);
}

describe('colors live only in tokens.css', () => {
  it('finds a color value when there is one', () => {
    expect(strayColors('a { color: #fff; }\nb { white-space: nowrap; }')).toEqual(['1: a { color: #fff; }']);
    expect(strayColors("const c = 'rgba(0,0,0,.1)';")).toHaveLength(1);
    expect(strayColors("fill: 'white'")).toHaveLength(1);
    expect(strayColors('background: var(--panel);')).toEqual([]);
  });

  it.each(sourceFiles(SRC).filter((f) => !f.endsWith('tokens.css')))('%s has none', (file) => {
    expect(strayColors(readFileSync(file, 'utf8')), relative(SRC, file)).toEqual([]);
  });

  it('index.html has none apart from the favicon', () => {
    const html = readFileSync(INDEX_HTML, 'utf8').replace(/<link\s+rel="icon"[^>]*>/, '');
    expect(strayColors(html)).toEqual([]);
  });
});
