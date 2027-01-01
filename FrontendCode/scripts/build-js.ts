import { rm } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { program } from "@commander-js/extra-typings";
import { Glob } from "bun";
import c from "chalk";
import ct from "chalk-template";
import convert from "convert";
import { Logger } from "./helpers/logger";
import { hasExtension } from "./helpers/path";
import { wwwroot } from "./helpers/project-paths";
import { SizeHistory } from "./helpers/size-history";
import { Stopwatch } from "./helpers/stopwatch";
import { watch } from "./helpers/watcher";
import { iconPlugin } from "./plugins/icon-plugin";
import { manifestPlugin } from "./plugins/manifest-plugin";
import { cssMinifyPlugin } from "./plugins/minified-css-loader";
import { solidPlugin } from "./plugins/solid-plugin";

const values = program
	.option("-v, --verbose", "Verbose mode", false)
	.option("-w, --watch", "Watch mode", false)
	.option("-r, --release", "Build in release mode", false)
	.option("--no-minify", "Don't minify code", true)
	.option("-c, --clean", "Clean output directory", false)
	.option("-C, --clean-always", "Clean output directory before each compilation", false)
	.option("-s, --size", "Show size history", true)
	.option("--no-size", "Hide size history")
	.parse(Bun.argv)
	.opts();

const _root = dirname(Bun.main);
const _source = join(_root, "..", "typescript");
const _dest = join(wwwroot, "js");
const _iconCache = join(_source, "generated", "icons");

const clean = async () => {
	console.log(ct`{bold.red 🗑️{dim Cleaning} ${_dest}}`);
	await rm(_dest, { recursive: true, force: true });
	console.log(ct`{bold.red 🗑️{dim Cleaning} ${_iconCache}}`);
	await rm(_iconCache, { recursive: true, force: true });
};

/**
 * Bun emits sources of a `.js.map` relative to the *outdir root*, even when the
 * map itself is nested in a subdirectory (`js/comp/*.map`). Sourcemap consumers
 * resolve sources relative to the map's own location, so those links break.
 * Re-anchor them to the map's directory.
 */
const fixSourceMapSources = async (outdir: string) => {
	const maps = [...new Glob("**/*.js.map").scanSync({ cwd: outdir, onlyFiles: true })];
	await Promise.all(
		maps.map(async (rel) => {
			const mapPath = join(outdir, rel);
			const map = JSON.parse(await Bun.file(mapPath).text());
			const mapDir = dirname(mapPath);
			let changed = false;
			map.sources = map.sources.map((s: string) => {
				if (!s.startsWith(".")) {
					return s;
				}
				const fixed = relative(mapDir, resolve(outdir, s)).replaceAll("\\", "/");
				changed ||= fixed !== s;
				return fixed;
			});
			if (changed) {
				await Bun.write(mapPath, JSON.stringify(map));
			}
		}),
	);
};

if (values.clean) {
	await clean();
}

const compile = async (from: Glob, to: string, root: string) => {
	const timer = new Stopwatch();
	const logger = new Logger();

	const files = [...from.scanSync()];
	logger.log(ct`Found {bold.underline ${files.length}} files to compile.`);
	logger.verbose(`Compiling \n\t${files.join("\n\t")}`);

	const { success, logs, outputs } = await Bun.build({
		entrypoints: files,
		outdir: to,
		root: join(_source, root),
		minify: values.minify,
		sourcemap: "linked",
		splitting: true,
		// Bun 1.5 defaults to production builds; dev builds must opt back in or the
		// dependencies resolve to their production exports and the Solid diagnostics vanish
		development: !values.release,
		plugins: [
			iconPlugin({ cacheDir: _iconCache }),
			solidPlugin({ dev: !values.release }),
			cssMinifyPlugin(),
			manifestPlugin(),
		],
		drop: values.release ? ["console", ...Object.keys(console).map((k) => `log.${k}`)] : undefined,
		define: {
			"import.meta.env.DEV": values.release ? "false" : "true",
		},
	});

	if (success) {
		logger.log(ct`{dim Files compiled in}`, timer);
		await fixSourceMapSources(to);
	} else {
		logger.error(ct`{red Build of files failed after}`, timer);
		for (const log of logs.filter((l) => ["error", "warning"].includes(l.level))) {
			const color = log.level === "error" ? c.red : c.yellow;
			if (log.position) {
				const msg = `[${log.level}]: ${log.position.file} (${log.position.line}:${log.position.column}) ${log.message}`;
				logger.log(color(msg));
			} else {
				logger.log(color(`[${log.level}]: ${log.message}`));
			}
		}
	}

	return outputs.filter((ba) => ba.kind !== "sourcemap").reduce((a, b) => a + b.size, 0);
};

// Dev and release artifacts differ by ~35 KB (Solid diagnostics, debug names, DEV-only
// island validators, console calls) — track them under separate labels so deltas
// compare like with like.
const sizeHistory = new SizeHistory(values.release ? "JS-prod" : "JS-dev");

const best = (size: number) => convert(size, "bytes").to("best").toString(3);

const compileAll = async () => {
	const timer = new Stopwatch();
	const logger = new Logger();

	if (values.cleanAlways) {
		await clean();
	}

	const size = await compile(new Glob(`${_source}/src/**/[^_]*.{ts,js,tsx}`), join(_dest, "/"), "src");

	if (values.size) {
		logger.log(ct`{green Total size: {bold.underline ${best(size)}}}`);

		const [first, prev] = await sizeHistory.sizeAt(0, -1);
		if (prev > 0) {
			const text = (x: number) => (x > 0 ? c.red : c.green)((x < 0 ? "" : "+") + best(x));
			logger.log(`Size difference: ${text(size - prev)} (total: ${text(size - first)})`);
		}
		await sizeHistory.push(size);
	}

	await Bun.write(join(_dest, ".gitkeep"), "");

	logger.log(ct`{dim Files compiled in}`, timer);
};

await compileAll();

if (values.watch) {
	await watch(_source, ["update"], {
		transformer: (events) =>
			events.filter(({ path }) => hasExtension(path, "tsx", "ts", "js", "css")).map((e) => e.path),
		predicate: (files) => files.length > 0,
		action: async () => await compileAll(),
	});
}
