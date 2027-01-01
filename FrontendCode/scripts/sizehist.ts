import { join } from "node:path";
import convert from "convert";

const historyFile = join(import.meta.dir, "..", ".sizehist");

type Entry = {
	name: string;
	time: Temporal.Instant;
	size: number;
};

const readEntries = async (): Promise<Entry[]> => {
	const file = Bun.file(historyFile);

	if (!(await file.exists())) {
		return [];
	}

	const lines = (await file.text()).split("\n");
	return lines
		.map((l) => l.split(":"))
		.filter((e) => e.length === 3)
		.map((e) => ({
			name: e[0],
			time: Temporal.Instant.fromEpochMilliseconds(Number.parseInt(e[1])),
			size: Number.parseInt(e[2]),
		}));
};

const renderGraph = (entries: Entry[], label?: string) => {
	const data = label ? entries.filter((e) => e.name === label) : entries;
	const maxSize = data.reduce((max, entry) => Math.max(max, entry.size), 0);

	const links = [...new Set(entries.map((e) => e.name))]
		.sort()
		.map((l) => `<a href="/?label=${l}">${l}</a>`)
		.join("\n");

	let graph = `<nav><a href="/">All</a>${links}</nav>\n`;
	graph += `<h1>${label ?? "All"} — ${data.length} entries</h1>\n`;
	graph += "<div class='graph'>\n";

	for (const entry of data) {
		const size = convert(entry.size, "bytes").to("best");

		graph += `\t<div class="bar" style="height: ${(entry.size / maxSize) * 100}%" title="${entry.name} — ${size.toString()}"></div>\n`;
		graph += `<div class="label">${entry.time.toLocaleString()}</div>`;
	}

	graph += "</div>\n";
	graph += `
<style>
* {
  	box-sizing: border-box;
  	padding: 0;
  	margin: 0;
}
body {
	display: flex;
	flex-direction: column;
	height: 100vh;
	font-family: monospace;
}
nav {
	display: flex;
	gap: 1rem;
	padding: 0.75rem 1rem 0;
}
nav a {
	color: inherit;
}
h1 {
	padding: 0.25rem 1rem 0.5rem;
	font-size: 1rem;
}
.graph {
	display: grid;
	grid-template-rows: 1fr auto;
	gap: 1px;
	align-items: end;
	flex: 1;
	min-height: 0;
	padding: 0 1rem 1rem;
}
.bar {
  	background-color: orangered;
  	border: 1px solid #3a3a3a;
  	width: 100%;
  	grid-row: 1;
}
.label {
	writing-mode: vertical-lr;
 	text-orientation: sideways;
 	grid-row: 2;
}
</style>
`;

	return graph;
};

const server = Bun.serve({
	routes: {
		"/": async (req) => {
			const raw = new URL(req.url).searchParams.get("label") ?? undefined;
			const label = raw !== undefined && /^[\w-]+$/.test(raw) ? raw : undefined;
			const entries = await readEntries();
			return new Response(renderGraph(entries, label), { headers: { "Content-Type": "text/html" } });
		},
	},
});

console.log(`Server running at ${server.url}`);

export { server };
