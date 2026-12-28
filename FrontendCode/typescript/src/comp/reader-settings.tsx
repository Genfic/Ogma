import { CSS } from "@h/css-helpers";
import { $query } from "@h/dom";
import { component } from "@h/web-components";
import { cookieStorage, makePersisted } from "@solid-primitives/storage";
import { noShadowDOM } from "@solidjs/element";
import type { Empty } from "@t/utils";
import LucideSettings from "icon:lucide:settings";
import { type Component, createEffect, createSignal, createStore, createUniqueId } from "solid-js";
import { Dialog, type DialogApi } from "./common/_dialog";
import { InputToggle } from "./common/_input-toggle";
import css from "./reader-settings.css";

const cssVars = [
	"--align",
	"--para-spacing",
	"--para-indent",
	"--line-height",
	"--font-size",
	"--bg-color",
	"--fg-color",
	"--letter-spacing",
] as const;
type CSSVar = (typeof cssVars)[number];

const articleBody = $query(".reader");

// We have to remove the contents rendered from the server so that the computed style
// actually uses the defaults from the stylesheet instead of the customized ones.
const savedStyle = articleBody.style.cssText;
articleBody.style.cssText = "";

const defaults = Object.freeze(
	cssVars.reduce(
		(acc, curr) => {
			acc[curr] = getComputedStyle(articleBody).getPropertyValue(curr);
			return acc;
		},
		{} as Partial<Record<CSSVar, string>>,
	),
);

// and it needs to be restored
articleBody.style.cssText = savedStyle;

const ReaderSettings: Component<Empty> = () => {
	noShadowDOM();

	const uid = createUniqueId();
	const $id = (id: string) => `${uid}-${id}`;

	const [dialog, setDialog] = createSignal<DialogApi>();
	const [getStore, setStore] = makePersisted(createStore({ ...defaults }), {
		name: "reader-settings",
		storage: cookieStorage,
		storageOptions: {
			path: "/",
			maxAge: 365 * 24 * 60 * 60,
			sameSite: "strict",
		},
		serialize: CSS.serialize,
		deserialize: CSS.deserializer(cssVars),
	});

	createEffect(
		() => cssVars.map((name) => [name, getStore[name]] as const),
		(entries) => {
			for (const [name, value] of entries) {
				articleBody.style.setProperty(name, value ?? "");
			}
		},
	);

	const setVar = (name: (typeof cssVars)[number]) => {
		return (e: Event) => {
			if (!(e.target instanceof HTMLInputElement)) {
				return;
			}
			const value = e.target.value;
			setStore((draft) => {
				draft[name] = value;
			});
		};
	};

	const reset = () => {
		console.log("Resetting", getStore, defaults);
		setStore((draft) => {
			for (const key of cssVars) {
				draft[key] = defaults[key];
			}
		});
		console.log("Reset", getStore, defaults);
	};

	return (
		<>
			<button
				type="button"
				class="settings-button"
				title="Change reader settings"
				onClick={() => dialog()?.open()}
			>
				<LucideSettings />
			</button>
			<Dialog ref={setDialog}>
				<InputToggle
					label="justify"
					value={getStore["--align"] === "justify"}
					onToggle={(b) =>
						setStore((draft) => {
							draft["--align"] = b ? "justify" : "left";
						})
					}
				/>

				<label for={$id("spacing")}>Paragraph spacing: {getStore["--para-spacing"]}</label>
				<input
					id={$id("spacing")}
					type="range"
					min="0"
					max="5"
					step="0.05"
					value={getStore["--para-spacing"]}
					onInput={setVar("--para-spacing")}
				/>

				<label for={$id("indent")}>Paragraph indentation: {getStore["--para-indent"]}</label>
				<input
					id={$id("indent")}
					type="range"
					min="0"
					max="3"
					step="0.05"
					value={getStore["--para-indent"]}
					onInput={setVar("--para-indent")}
				/>

				<label for={$id("line-height")}>Line height: {getStore["--line-height"]}</label>
				<input
					id={$id("line-height")}
					type="range"
					min="0.75"
					max="5"
					step="0.01"
					value={getStore["--line-height"]}
					onInput={setVar("--line-height")}
				/>

				<label for={$id("font-size")}>Font size: {getStore["--font-size"]}</label>
				<input
					id={$id("font-size")}
					type="range"
					min="0.5"
					max="5"
					step="0.05"
					value={getStore["--font-size"]}
					onInput={setVar("--font-size")}
				/>

				<label for={$id("letter-spacing")}>Letter spacing: {getStore["--letter-spacing"]}</label>
				<input
					id={$id("letter-spacing")}
					type="range"
					min="-0.15"
					max="1"
					step="0.005"
					value={getStore["--letter-spacing"]}
					onInput={setVar("--letter-spacing")}
				/>

				<label for={$id("bg-color")}>Background color</label>
				<input
					id={$id("bg-color")}
					type="color"
					value={CSS.toHex(getStore["--bg-color"])}
					onInput={setVar("--bg-color")}
				/>

				<label for={$id("fg-color")}>Text color</label>
				<input
					id={$id("fg-color")}
					type="color"
					value={CSS.toHex(getStore["--fg-color"])}
					onInput={setVar("--fg-color")}
				/>

				<br />

				<button class="btn" type="button" onClick={reset}>
					Reset
				</button>
			</Dialog>
		</>
	);
};

component("reader-settings", {}, ReaderSettings, css);
