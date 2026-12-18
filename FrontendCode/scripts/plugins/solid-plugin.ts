import { transform } from "@solidjs/compiler";
import type { BunPlugin } from "bun";
import { transformSync } from "oxc-transform";
import { compile } from "solid-labels/compiler";

const filter = /\.(t|j)sx$/;

interface SolidPluginOptions {
	/** Matches the build's dev mode: enables Solid's dev diagnostics and debug names for signals/memos. */
	dev?: boolean;
}

/**
 * Compiles JSX with Solid 2's native Oxc compiler, preceded by TypeScript
 * stripping (oxc-transform) and a solid-labels compile-time-functions pass.
 * All three stages are Oxc-based, so no Babel is involved.
 * Sourcemap chaining is not wired up yet: Bun's plugin API does not expose a way to
 * substitute a custom map in `onLoad`, so maps refer to the compiled output.
 */
export const solidPlugin = (options: SolidPluginOptions = {}): BunPlugin => ({
	name: "solid-plugin",
	setup(build) {
		build.onLoad({ filter }, async (args) => {
			const source = await Bun.file(args.path).text();

			// TypeScript stripping first, then labels, then the JSX transform
			const stripped = transformSync(args.path, source, { jsx: "preserve" });
			if (stripped.errors.length > 0) {
				throw new AggregateError(stripped.errors, `Failed to strip types in ${args.path}`);
			}

			const labels = compile(args.path, stripped.code, { dev: options.dev });
			const result = transform(labels ? labels.code : stripped.code, {
				filename: args.path,
				generate: "dom",
				dev: options.dev,
			});

			return {
				contents: result.code,
				loader: "js",
			};
		});
	},
});
