import { addToDate } from "@angius/tinytime/addtoDate";
import { useClickOutside } from "@h/click-outside";
import { $query, $target } from "@h/dom";
import { getThemes } from "@h/macros/get-theme-names.macro" with { type: "macro" };
import { component } from "@h/web-components";
import { type CookieOptions, cookieStorage, makePersisted } from "@solid-primitives/storage";
import type { ComponentType } from "@solidjs/element";
import { capitalize } from "es-toolkit";
import { createEffect, createSignal, For } from "solid-js";
import css from "./theme-selector.css";

const themeMap = await getThemes();
const themes = Object.keys(themeMap);

const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const themeLink = $query("link#theme-ph");

const ThemeSelector: ComponentType<null> = (_props, { element }) => {
	const [details, setDetails] = createSignal<HTMLDetailsElement>();

	const [theme, setTheme] = makePersisted(createSignal<string>("system"), {
		storage: cookieStorage,
		name: "theme",
		serialize: (t) => t,
		deserialize: (t) => t,
		storageOptions: {
			sameSite: "Strict",
			expires: addToDate(new Date(), { years: 1 }),
			httpOnly: false,
			path: "/",
		} satisfies CookieOptions,
	});

	createEffect(
		() => {
			const t = theme();
			return t === "system" ? preferredTheme : t;
		},
		(name) => {
			themeLink.setAttribute("rel", "stylesheet");
			themeLink.setAttribute("href", `/css/${name}.css?v=${themeMap[name]}`);
		},
	);

	useClickOutside(element, () => {
		details()?.removeAttribute("open");
	});

	const [stylesLoaded, setStylesLoaded] = createSignal(false);
	const onToggle = (e: ToggleEvent) => {
		if (e.newState === "open" && !stylesLoaded()) {
			for (const th of themes) {
				const preloader = document.createElement("link");
				preloader.rel = "preload";
				preloader.as = "style";
				preloader.href = `/css/${th}.css?v=${themeMap[th]}`;
				document.head.appendChild(preloader);
			}
			setStylesLoaded(true);
		}
		if (e.newState === "closed") {
			return;
		}
		const focusTarget =
			details()?.querySelector<HTMLInputElement>("input:checked") ||
			details()?.querySelector<HTMLInputElement>("input");
		focusTarget?.focus();
	};

	const [isPointerDown, setIsPointerDown] = createSignal(false);

	const onPointerDown = () => {
		setIsPointerDown(true);
		window.addEventListener(
			"pointerup",
			() => {
				setTimeout(() => {
					setIsPointerDown(false);
				}, 0);
			},
			{ once: true },
		);
	};

	const onFocusOut = (e: FocusEvent) => {
		if (isPointerDown()) {
			return;
		}

		const current = $target(e);

		if (e.relatedTarget instanceof HTMLElement && current.contains(e.relatedTarget)) {
			return;
		}

		queueMicrotask(() => {
			const root = current.getRootNode();
			const activeElement = root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
			if (activeElement && current.contains(activeElement)) {
				return;
			}
			details()?.removeAttribute("open");
		});
	};

	return (
		<details
			class="dropdown"
			ref={setDetails}
			onToggle={onToggle}
			onFocusOut={onFocusOut}
			onPointerDown={onPointerDown}
		>
			<summary aria-haspopup="true" aria-controls="theme-list" aria-label="Select theme">
				{capitalize(theme())} theme
			</summary>

			<div id="theme-list" class="options" role="listbox" aria-label="Themes">
				<For each={["system", ...themes]}>
					{(t) => (
						<button
							type="button"
							role="option"
							aria-selected={theme() === t ? "true" : "false"}
							class={{ active: theme() === t }}
							onClick={() => setTheme(t)}
						>
							{capitalize(t)}
						</button>
					)}
				</For>
			</div>
		</details>
	);
};

component("theme-selector", {}, ThemeSelector, css);
