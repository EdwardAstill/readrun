import {
	themeCatalog,
	themeNames,
	type ThemeColors,
	type ThemeName,
} from "./tokens.ts";

const themeVariables = (colors: ThemeColors): string => `
  color-scheme: ${colors.colorScheme};
  --rr-bg: ${colors.background};
  --rr-sidebar-bg: ${colors.sidebarBackground};
  --rr-surface: ${colors.surface};
  --rr-border: ${colors.border};
  --rr-text: ${colors.text};
  --rr-muted: ${colors.muted};
  --rr-accent: ${colors.accent};
  --rr-on-accent: ${colors.accentForeground};
  --rr-link: ${colors.link};
  --rr-active-bg: ${colors.activeBackground};
  --rr-code-bg: ${colors.codeBackground};
  --rr-highlight-bg: ${colors.highlightBackground};`;

const themeRule = (name: ThemeName): string =>
	`[data-theme="${name}"] {${themeVariables(themeCatalog[name].colors)}
}`;

const nonDefaultThemeRules = themeNames
	.filter((name) => name !== "light")
	.map(themeRule)
	.join("\n\n");

export const themeStyles = `
/* ── Themes: generated from the canonical TypeScript palettes ── */
${nonDefaultThemeRules}

/* Neutral chrome has separate link, focus, raised-surface and input roles. */
:root:not([data-theme]), [data-theme="light"] {
  --rr-focus: oklch(0.708 0 0);
  --rr-destructive: oklch(0.577 0.245 27.325);
  --secondary-foreground: var(--rr-accent);
  --accent-foreground: var(--rr-accent);
}

[data-theme="dark"] {
  --rr-focus: oklch(0.556 0 0);
  --rr-destructive: oklch(0.704 0.191 22.216);
  --card: var(--rr-sidebar-bg);
  --popover: var(--rr-sidebar-bg);
  --input: oklch(1 0 0 / 15%);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: var(--rr-text);
}
`;
