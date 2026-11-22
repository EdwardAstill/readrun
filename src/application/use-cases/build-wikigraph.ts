import type { ContentProjectSnapshot } from "../read-models/project-snapshot.ts";
import { resolvePageWikilinks } from "../../domain/pages/wikilinks.ts";
import { decodeRenderedText } from "../../presentation/markdown/markdownEngine.ts";
import { renderMarkdown } from "../../presentation/markdown/renderMarkdown.ts";
import { encodeUrlPath, trimTrailingSlash } from "../../shared/paths.ts";

export interface Wikigraph {
  nodes: { url: string; title: string }[];
  edges: { from: string; to: string }[];
}

export function buildWikigraph({ contentIndex: index, routes }: Pick<ContentProjectSnapshot, "contentIndex" | "routes">): Wikigraph {
  const nodes = index.pages.map(({ url, title }) => ({ url, title }));
  const edges: Wikigraph["edges"] = [];
  const origin = "https://readrun.invalid";
  const landing = routes.find(route => route.url === "/" && route.kind === "page");
  const root = landing?.kind === "page" ? landing.page.url : index.byUrl.get("/")?.url;

  for (const page of index.pages) {
    if (page.kind !== "markdown") continue;
    const { html } = renderMarkdown({ page, wikilinks: resolvePageWikilinks(page, index) });
    const targets = new Set<string>();
    // Source paths retain the directory of collapsed tree index pages.
    const base = new URL(encodeUrlPath(page.relPath), origin);
    new HTMLRewriter().on("a[href]", {
      element(element) {
        const href = decodeRenderedText(element.getAttribute("href")!).trim();
        if (!href || /^(?:[#?]|[a-z][a-z\d+.-]*:|[/\\]{2})/i.test(href)) return;
        const link = URL.parse(href, base);
        if (!link || link.origin !== origin) return;
        const path = trimTrailingSlash(link.pathname);
        let target = path === "/" ? root : index.byUrl.get(path)?.url;
        if (!target && path.includes("%")) {
          try { target = index.byUrl.get(decodeURIComponent(path))?.url; }
          catch { /* A malformed percent escape is not a note URL. */ }
        }
        if (target) targets.add(target);
      },
    }).transform(html);
    for (const to of targets) edges.push({ from: page.url, to });
  }
  return { nodes, edges };
}
