import { customElement } from "@solidjs/element";
import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import type { FunctionComponent } from "component-register";
import { createUniqueId, Errored } from "solid-js";
import { Styled } from "../src/comp/common/_styled";
import { errorDetail } from "./error-helpers";

type HTMLAttributeNames = keyof HTMLElement;

type NoHTMLAttributeKeys<T> = {
	[K in keyof T]: K extends HTMLAttributeNames ? `Property '${K & string}' conflicts with HTML attribute` : T[K];
};

export const component = <T extends NoHTMLAttributeKeys<T>>(
	name: `${string}-${string}`,
	defaultProps: T,
	child: FunctionComponent<T>,
	styles?: string[] | string,
	optionalProps?: (keyof T)[],
) => {
	let validated: FunctionComponent<T>;

	if (import.meta.env.DEV) {
		validated = (props, options) => {
			const dbgId = `${createUniqueId()}-${Math.random().toString(36).slice(2, 10)}`;

			const el = options.element;
			el.setAttribute("dbg-id", dbgId);

			const notLowercase: string[] = [];
			for (const attr of el.attributes) {
				if (attr.name !== attr.name.toLowerCase()) {
					notLowercase.push(attr.name);
				}
			}
			if (notLowercase.length > 0) {
				console.error(`<${name}> has invalid HTML attribute(s): ${notLowercase.join(", ")}`, el);
				el.style.outline = "5px solid orange";
				el.style.outlineOffset = "2px";
				setTimeout(() => (el.style.outline = ""), 3000);
			}

			const missing: string[] = [];
			for (const key in defaultProps) {
				if (optionalProps?.includes(key)) {
					continue;
				}

				const value = props[key];
				if (
					[undefined, null, "", 0].includes(value) ||
					(Array.isArray(value) && (value as undefined[]).length === 0) ||
					(typeof value === "number" && Number.isNaN(value))
				) {
					missing.push(key);
				}
			}
			if (missing.length > 0) {
				console.error(`<${name}> is missing required props: ${missing.join(", ")}`, el);
				el.style.outline = "5px solid red";
				el.style.outlineOffset = "2px";
				setTimeout(() => (el.style.outline = ""), 3000);
			}

			return child(props, options);
		};
	} else {
		validated = child;
	}

	const comp = styles && styles.length > 0 ? Styled(validated, styles) : validated;

	// A crash inside any island's reactive scope halts the whole page's reactivity
	// (the scheduler's halt flag is global), so every element gets a boundary.
	const bounded: FunctionComponent<T> = (props, options) => (
		// component-register's FunctionComponent return type is `unknown`
		// oxlint-disable-next-line typescript/no-unsafe-type-assertion
		<Errored fallback={(err) => crashFallback(name, err)}>{comp(props, options) as JSX.Element}</Errored>
	);

	customElement(name, defaultProps, bounded);
};

const crashFallback = (tag: string, err: () => unknown) => {
	console.error(`<${tag}> crashed:`, err());
	const detail = errorDetail(err);
	return (
		<div
			style={{
				border: "1px solid var(--foreground-25, #ccc)",
				padding: ".5rem",
				margin: ".25rem 0",
				color: "var(--foreground-75, #333)",
			}}
		>
			{import.meta.env.DEV ? `⚠ <${tag}> crashed: ${detail}` : "This widget failed to load."}
		</div>
	);
};

/**
 * Renders a `render()`-style island inside an `<Errored>` boundary: an uncaught
 * error in any island's reactive scope halts the whole page's reactivity (the
 * scheduler's halt flag is global), so a crash must be contained per island.
 * Pass a custom `fallback` when the island renders non-div content, like table rows.
 */
export const renderIsland = (
	name: string,
	code: () => JSX.Element,
	parent: HTMLElement,
	fallback?: (err: () => unknown) => JSX.Element,
) => {
	const onCrash = fallback ?? ((err: () => unknown) => crashFallback(name, err));
	return render(() => <Errored fallback={onCrash}>{code()}</Errored>, parent);
};
