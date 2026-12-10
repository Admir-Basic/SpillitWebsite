import { palette, radii, resultBarColors, type ColorToken, type ThemeName } from './tokens';

/**
 * Builds the raw `--sp-*` CSS custom properties from `tokens.ts`.
 * Rendered once in the root layout `<head>`; `globals.css` maps them into the
 * Tailwind theme (`bg-bg`, `text-text-muted`, `rounded-card`, ...).
 *
 * Theme: follows the OS (`prefers-color-scheme`) unless `data-theme="light|dark"` is set on `<html>`.
 */

const toKebab = (value: string) => value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function colorVars(theme: ThemeName): string {
  const colors = palette[theme];
  return (Object.keys(colors) as ColorToken[])
    .map((token) => `--sp-${toKebab(token)}:${colors[token]};`)
    .join('');
}

const sharedVars = [
  ...Object.entries(radii).map(([name, px]) => `--sp-radius-${toKebab(name)}:${px}px;`),
  ...resultBarColors.map((color, i) => `--sp-bar-${i + 1}:${color};`),
].join('');

/** Web-only semantic colors derived from the palette (not new tokens): the closing band on the landing. */
const webVars: Record<ThemeName, string> = {
  light: `--sp-band:${palette.light.onLight};`,
  dark: `--sp-band:${palette.dark.primaryDeep};`,
};

const themeBlock = (theme: ThemeName) => `color-scheme:${theme};${colorVars(theme)}${webVars[theme]}`;

/**
 * Light by default, dark when the OS prefers it — unless the visitor picked a theme (`data-theme` on <html>,
 * set before paint by the inline script in the root layout from localStorage `spillit-theme`).
 */
export const themeCss =
  `:root{${sharedVars}${themeBlock('light')}}` +
  `@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${themeBlock('dark')}}}` +
  `[data-theme="dark"]{${themeBlock('dark')}}` +
  `[data-theme="light"]{${themeBlock('light')}}`;

/** Runs in <head> before first paint: applies a saved explicit choice (no flash of the wrong theme). */
export const themeInitScript =
  "document.documentElement.dataset.js='1';try{var t=localStorage.getItem('spillit-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}";
