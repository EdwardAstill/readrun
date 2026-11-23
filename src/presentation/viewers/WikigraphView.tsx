import type { Wikigraph } from "../../application/use-cases/build-wikigraph.ts";
import { encodeUrlPath } from "../../shared/paths.ts";

const ROW = 56;

export function WikigraphView({ graph: { nodes, edges } }: { graph: Wikigraph }) {
	const index = new Map(nodes.map(({ url }, i) => [url, i]));
	const height = Math.ceil(nodes.length / 2) * ROW;

	return <section aria-labelledby="wikigraph-title">
		<h1 id="wikigraph-title">Wikigraph</h1>
		{nodes.length === 0 ? <p>No notes in this project.</p> : <>
			<p>{nodes.length} {nodes.length === 1 ? "note" : "notes"} · {edges.length} {edges.length === 1 ? "link" : "links"}. Arrows point to the linked note. Select a note to open it.</p>
			<div className="wikigraph">
				<div className="wikigraph-network" style={{ gridAutoRows: ROW }}>
					<svg className="wikigraph-edges" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" role="group" aria-label="Directed note links">
						{edges.map(({ from, to }) => {
							const a = index.get(from)!;
							const b = index.get(to)!;
							const x1 = a % 2 * 100, x2 = b % 2 * 100;
							// Separate incoming and outgoing ports so loops and reciprocal links stay visible.
							const y1 = (Math.floor(a / 2) + 0.5) * ROW - 6;
							const y2 = (Math.floor(b / 2) + 0.5) * ROW + 6;
							const bend = x1 === x2 ? Math.min(48, 16 + Math.sqrt(Math.abs(y2 - y1))) : 44;
							const dir1 = x1 === 0 ? 1 : -1, dir2 = x2 === 0 ? 1 : -1;
							const label = `${nodes[a]!.title} (${from}) → ${nodes[b]!.title} (${to})`;
							return <g key={`${a}:${b}`} role="img" aria-label={label}>
								<title>{label}</title>
								<path d={`M${x1} ${y1} C${x1 + dir1 * bend} ${y1}, ${x2 + dir2 * bend} ${y2}, ${x2} ${y2}`} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
								<path d={`M${x2} ${y2} l${dir2 * 5} -3.5 v7 Z`} fill="currentColor" />
							</g>;
						})}
					</svg>
					{nodes.map(({ url, title }, i) => <a key={url} href={encodeUrlPath(url)} className="wikigraph-node"
						style={{ gridColumn: i % 2 === 0 ? 1 : 3, gridRow: Math.floor(i / 2) + 1 }} title={`${title} (${url})`}>
						<strong>{title}</strong><small>{url}</small>
					</a>)}
				</div>
			</div>
		</>}
	</section>;
}
