import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig } from "oxlint";

export default defineConfig({
	plugins: ["typescript", "unicorn", "oxc", "promise", "import", "jsx-a11y"],
	jsPlugins: ["eslint-plugin-solid"],
	categories: {
		correctness: "error",
		suspicious: "warn",
	},
	ignorePatterns: ["**/typescript/generated", "**/.unlighthouse"],
	settings: {
		...solidV2.settings,
		"jsx-a11y": {
			attributes: {
				for: ["for"],
				class: ["class"],
			},
		},
	},
	rules: {
		...solidV2.rules,
		// Callbacks whose reactivity is read at invoke time (they run as event handlers
		// or scheduled callbacks), not at bind time.
		"solid/reactivity": ["warn", { customReactiveFunctions: ["debounce", "queueMicrotask"] }],
		"no-param-reassign": "error",
		"default-param-last": "error",
		"no-else-return": "error",
		"require-await": "error",
		"prefer-regex-literals": "warn",
		"typescript/prefer-as-const": "error",
		"typescript/no-inferrable-types": "off",
		"typescript/prefer-enum-initializers": "off",
		"unicorn/prefer-number-properties": "error",
		"unicorn/no-document-cookie": "off", // Let's wait until at least 95% support: https://caniuse.com/cookie-store-api
		"solid/no-innerhtml": "off", // Server-rendered content is sanitized by @atulin/html-sanitizer before storage; innerHTML is the intended delivery mechanism here
		"no-cond-assign": "off",
		"no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
		curly: "warn",
	},
	options: {
		typeAware: true,
		typeCheck: true,
	},
	env: {
		builtin: true,
	},
	overrides: [
		{
			files: ["./scripts/**/*.ts"],
			rules: {
				"eslint/no-underscore-dangle": "off",
			},
		},
		{
			// DOM query helpers use lib.dom-style "phantom" generics (`$query<HTMLInputElement>(...)`),
			// where the caller deliberately specifies the element type the selector is expected to
			// yield — the same pattern as `querySelector<E>` itself.
			files: ["./typescript/src-helpers/dom.ts"],
			rules: {
				"typescript/no-unnecessary-type-parameters": "off",
				"typescript/no-unsafe-type-assertion": "off",
			},
		},
		{
			// Custom-element dropdown: `<option>` buttons inside a `<details>` popover
			// can't be replaced by a native `<select>`/`<option>` markup.
			files: ["./typescript/src/comp/theme-selector.tsx"],
			rules: {
				"jsx-a11y/prefer-tag-over-role": "off",
			},
		},
	],
});
