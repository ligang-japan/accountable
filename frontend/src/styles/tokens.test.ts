import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** tokens.css: both modes define the same colors, and text meets the contrast rule in both (R10.7, decision 16). */

type Rgba = [number, number, number, number];
type Tokens = Record<string, string>;

const css = readFileSync(join(__dirname, 'tokens.css'), 'utf8');

function block(selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const isColor = (value: string) => /^(#|rgba?\()/.test(value) || /\brgba?\(/.test(value);
const colorsOf = (tokens: Tokens) => Object.keys(tokens).filter((name) => isColor(tokens[name]));

const light = block(':root');
const dark = { ...light, ...block(":root[data-theme='dark']") };

function parse(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as Rgba;
  const rgba = value.match(/^rgba?\(([^)]+)\)$/);
  if (!rgba) throw new Error(`Not a plain color: ${value}`);
  const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
  return [r, g, b, a];
}

/** A translucent color as it shows over an opaque one. */
const over = ([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
  1,
];

function luminance([r, g, b]: Rgba) {
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(tokens: Tokens, text: string, background: string) {
  const bg = parse(tokens[background]);
  const [a, b] = [luminance(over(parse(tokens[text]), bg)), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const SURFACES = ['--bg', '--panel', '--panel-raised'];
const HUES = ['sea-green', 'marigold', 'coral', 'cerulean', 'raspberry'];

/** Every text color and what it sits on: 4.5:1 or better. */
const TEXT_PAIRS: [string, string][] = [
  ...['--ink', '--ink-muted', '--ink-faint'].flatMap((t) => SURFACES.map((s): [string, string] => [t, s])),
  ...['--ink', '--ink-muted'].flatMap((t) => ['--table-tint', '--card-hover'].map((s): [string, string] => [t, s])),
  ...HUES.flatMap((h): [string, string][] => [
    [`--${h}-text`, '--panel'],
    [`--${h}-text`, `--${h}-soft`],
  ]),
  ['--raspberry-text', '--bg'],
  ['--ink', '--raspberry-soft'],
  ['--ink-muted', '--raspberry-soft'],
  ['--cerulean-text', '--bg'],
  ['--won-text', '--won-soft'],
  ['--won-text', '--panel'],
  ['--lost-text', '--neutral-soft'],
  ['--lost-text', '--panel'],
  ['--white', '--raspberry-deep'],
  ['--white', '--midnight'],
  ['--white', '--won'],
  ['--midnight', '--sea-green'],
  ['--midnight', '--marigold'],
  ['--midnight', '--coral'],
  // The Midnight panel
  ['--sea-mist', '--midnight'],
  ['--on-midnight-muted', '--midnight'],
  ['--on-midnight-soft', '--midnight'],
  ['--raspberry-on-dark', '--midnight'],
  ['--sea-green', '--midnight'],
];

/** White at 14px bold and up on these fills needs only 3:1 (decision 2). */
const LARGE_TEXT_PAIRS: [string, string][] = [
  ['--white', '--cerulean'],
  ['--white', '--raspberry'],
];

describe('tokens.css', () => {
  it('gives every color a dark value, and nothing else', () => {
    const darkOnly = block(":root[data-theme='dark']");
    expect(Object.keys(darkOnly).sort()).toEqual(colorsOf(light).sort());
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('has 4.5:1 or better for every text color in %s mode', (_, tokens) => {
    const low = TEXT_PAIRS.filter(([t, b]) => contrast(tokens, t, b) < 4.5).map(([t, b]) => `${t} on ${b}`);
    expect(low).toEqual([]);
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('has 3:1 or better for white bold text on the bright fills in %s mode', (_, tokens) => {
    const low = LARGE_TEXT_PAIRS.filter(([t, b]) => contrast(tokens, t, b) < 3).map(([t, b]) => `${t} on ${b}`);
    expect(low).toEqual([]);
  });

  it('keeps the light values from before dark mode (R10.6)', () => {
    expect(Object.fromEntries(colorsOf(light).map((name) => [name, light[name]]))).toEqual(LIGHT_BEFORE_DARK_MODE);
  });
});

/** The light colors as they were before dark mode, including those that moved here from other files. */
const LIGHT_BEFORE_DARK_MODE: Tokens = {
  '--bg': '#f0f4f5',
  '--panel': '#ffffff',
  '--panel-raised': '#ffffff',
  '--ink': '#073b4c',
  '--ink-muted': 'rgba(7, 59, 76, 0.76)',
  '--ink-faint': 'rgba(7, 59, 76, 0.7)',
  '--line': 'rgba(7, 59, 76, 0.08)',
  '--sea-mist': '#cdd8db',
  '--white': '#ffffff',
  '--midnight': '#073b4c',
  '--won': '#073b4c',
  '--won-soft': '#dce4e7',
  '--won-text': '#073b4c',
  '--lost-text': '#53666d',
  '--sea-green': '#06d6a0',
  '--sea-green-text': '#037a5c',
  '--sea-green-soft': '#ddf8ef',
  '--sea-green-hover': '#05c492',
  '--marigold': '#ffc145',
  '--marigold-text': '#946200',
  '--marigold-soft': '#fff2d6',
  '--coral': '#f78c6b',
  '--coral-text': '#b4471f',
  '--coral-soft': '#fde6de',
  '--cerulean': '#118ab2',
  '--cerulean-text': '#0b6e8f',
  '--cerulean-soft': '#dceef4',
  '--raspberry': '#ef476f',
  '--raspberry-text': '#bf2449',
  '--raspberry-soft': '#fde3e9',
  '--raspberry-hover': '#e03a62',
  '--raspberry-deep': '#bf2449',
  '--raspberry-on-dark': '#f7839f',
  '--neutral': '#8fa3aa',
  '--neutral-soft': '#e4eaec',
  '--scrim': 'rgba(7, 59, 76, 0.32)',
  '--button-hover': '#f8fafb',
  '--table-tint': '#fafbfc',
  '--card-hover': '#e8eef0',
  '--closed-column': 'rgba(255, 255, 255, 0.55)',
  '--closed-row-hover': 'rgba(255, 255, 255, 0.8)',
  '--drop-area': 'rgba(240, 244, 245, 0.9)',
  '--drop-over': 'rgba(6, 214, 160, 0.07)',
  '--checkbox-edge': 'rgba(7, 59, 76, 0.3)',
  '--chart-cursor': 'rgba(7, 59, 76, 0.04)',
  '--chart-cursor-edge': '#cccccc',
  '--funnel-guide': 'rgba(7, 59, 76, 0.18)',
  '--on-midnight-track': 'rgba(205, 216, 219, 0.1)',
  '--on-midnight-grid': 'rgba(205, 216, 219, 0.12)',
  '--on-midnight-rule': 'rgba(205, 216, 219, 0.14)',
  '--on-midnight-pressed': 'rgba(205, 216, 219, 0.2)',
  '--on-midnight-cursor': 'rgba(205, 216, 219, 0.3)',
  '--on-midnight-axis': 'rgba(205, 216, 219, 0.7)',
  '--on-midnight-muted': 'rgba(205, 216, 219, 0.75)',
  '--on-midnight-soft': 'rgba(205, 216, 219, 0.8)',
  '--shadow': '0 1px 2px rgba(7, 59, 76, 0.06), 0 4px 16px rgba(7, 59, 76, 0.06)',
  '--shadow-top-bar': '0 1px 2px rgba(7, 59, 76, 0.05)',
  '--shadow-popover': '0 8px 30px rgba(7, 59, 76, 0.18)',
  '--shadow-side-panel': '-8px 0 40px rgba(7, 59, 76, 0.18)',
  '--shadow-dialog': '0 20px 60px rgba(7, 59, 76, 0.25)',
  '--shadow-toast': '0 8px 30px rgba(7, 59, 76, 0.25)',
  '--shadow-drag': '0 12px 32px rgba(7, 59, 76, 0.22)',
  '--shadow-tooltip': '0 8px 24px rgba(7, 59, 76, 0.2)',
};
