import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { WikigraphView } from "./WikigraphView.tsx";

test("renders directed links, a self-loop and isolated notes without scripting", () => {
	const html = renderToStaticMarkup(<WikigraphView graph={{
		nodes: [
			{ url: "/one/", title: "Same" },
			{ url: "/two/", title: "Same" },
			{ url: "/three #1/", title: "<script>" },
		],
		edges: [
			{ from: "/one/", to: "/two/" },
			{ from: "/two/", to: "/one/" },
			{ from: "/one/", to: "/one/" },
		],
	}} />);
	for (const url of ["/one/", "/two/", "/three%20%231/"]) expect(html).toContain(`<a href="${url}"`);
	expect(html).toContain("Same (/one/) → Same (/two/)");
	expect(html).toContain("Same (/two/) → Same (/one/)");
	expect(html).toContain("Same (/one/) → Same (/one/)");
	expect(html).toContain("&lt;script&gt;");
	expect(html).not.toContain("<script>");
});

test("explains an empty project without drawing a zero-height SVG", () => {
	const html = renderToStaticMarkup(<WikigraphView graph={{ nodes: [], edges: [] }} />);
	expect(html).toContain("No notes in this project.");
	expect(html).not.toContain("<svg");
});
