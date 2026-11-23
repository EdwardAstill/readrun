import { expect, test } from "bun:test";
import { buildContentIndex } from "../../domain/pages/content-index.ts";
import { discoverPages } from "../../domain/pages/discovery.ts";
import { buildWikigraph } from "./build-wikigraph.ts";

for (const mode of ["tree", "wiki"] as const) {
  test(`${mode} graph follows rendered anchors and preserves isolated notes`, () => {
    const files = [
      { path: "folder/start.md", source: [
        "See [[wiki#heading|alias]], [[wiki]], [[Duplicate]], and [[missing]].",
        "See [relative note][ref], [root](/root.md?q=1#section), and [me](start.md).",
        "See [missing](gone.md), [external](https://example.org/alone), [cdn](//cdn.example/alone), and [asset](/figure.png).",
        "`[[Alone]]` and `[code](/alone)` and ![image](/alone)",
        "", "```md", "[example](/alone) [[Alone]]", "```", "",
        "[ref]: ./space%20&%20note.md#section",
      ].join("\n") },
      { path: "wiki.md", source: "# Wiki" },
      { path: "folder/space & note.md", source: "# Space & note" },
      { path: "root.jsx", source: "export default () => null" },
      { path: "alone.pdf" },
      { path: "one.md", source: "# Duplicate\n\n[heading](#heading)" },
      { path: "two.md", source: "# Duplicate" },
    ];
    const { pages } = discoverPages(files, { mode });
    const graph = buildWikigraph({ contentIndex: buildContentIndex({ mode }, pages).index, routes: [] });
    expect(graph.nodes.map(node => node.url).sort()).toEqual([
      "/alone", "/folder/space & note", "/folder/start", "/one", "/root", "/two", "/wiki",
    ]);
    expect(graph.edges).toEqual(["/wiki", "/folder/space & note", "/root", "/folder/start"].map(to => ({ from: "/folder/start", to })));
  });
}

test("a root landing alias targets its note rather than adding another node", () => {
  const files = [
    { path: "home.md", source: "# Home" },
    { path: "guide.md", source: "[Home](/#intro)" },
  ];
  for (const mode of ["tree", "wiki"] as const) {
    const { pages } = discoverPages(files, { mode });
    const { index } = buildContentIndex({ mode, entry: "home.md" }, pages);
    const graph = buildWikigraph({
      contentIndex: index, routes: [{ kind: "page", url: "/", page: index.byUrl.get("/home")! }],
    });
    expect(graph.nodes).toHaveLength(2);
    expect(graph.edges).toEqual([{ from: "/guide", to: "/home" }]);
  }
});

test("relative links on collapsed tree index pages resolve in their directory", () => {
  const { pages } = discoverPages([
    { path: "folder/index.md", source: "[Child](./child.md)" },
    { path: "folder/child.md", source: "# Child" },
    { path: "child.md", source: "# Another child" },
  ], { mode: "tree" });
  const graph = buildWikigraph({ contentIndex: buildContentIndex({}, pages).index, routes: [] });
  expect(graph.edges).toEqual([{ from: "/folder", to: "/folder/child" }]);
});
