import { $query } from "@h/dom";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import RemixBold from "icon:ri:bold";
import RemixEyeClosed from "icon:ri:eye-close-line";
import RemixItalic from "icon:ri:italic";
import RemixLink from "icon:ri:link-m";
import RemixStrikethrough from "icon:ri:strikethrough";
import { createSignal, For, onSettled, untrack } from "solid-js";
import { Comment } from "./common/_comment";
import type { ExtraButtonContext } from "./extra-buttons/extra-button-types";
import css from "./markdown-editor.css";
import sharedCss from "./shared.css";

/**
 * Minimal undo history for the editor. Replaces `solid-signals`' `createHistory`,
 * which reads `offset` immediately after writing it — a stale read under Solid 2's
 * staged writes, making `back()`/`forward()` no-ops.
 */
type HistoryMethods<T> = {
	list(): T[];
	back(): T | undefined;
	forward(): T | undefined;
};

type UndoHistory<T> = ((value: T) => void) & HistoryMethods<T>;

const createUndoHistory = <T extends string | number>(initial: T): UndoHistory<T> => {
	let entries: T[] = [initial];
	let offset = 0;

	const at = () => entries.at(-(offset + 1)) ?? entries[0];

	const write = (value: T) => {
		entries = [...entries.slice(0, entries.length - offset), value];
		offset = 0;
	};

	const history: HistoryMethods<T> = {
		list: () => entries.slice(0, -offset || undefined),
		back: () => {
			if (offset >= entries.length - 1) {
				return undefined;
			}
			offset++;
			return at();
		},
		forward: () => {
			if (offset < 1) {
				return undefined;
			}
			offset--;
			return at();
		},
	};

	return Object.assign(write, history);
};

const actions = [
	{ name: "Bold", icon: () => <RemixBold />, prefix: "**", suffix: "**" },
	{ name: "Italic", icon: () => <RemixItalic />, prefix: "*", suffix: "*" },
	{ name: "Strikethrough", icon: () => <RemixStrikethrough />, prefix: "~~", suffix: "~~" },
	{ name: "Link", icon: () => <RemixLink />, prefix: "[", suffix: "](url)" },
	{ name: "Spoiler", icon: () => <RemixEyeClosed />, prefix: "||", suffix: "||" },
];

type Action = (typeof actions)[number];

const name = "markdown-editor" as const;

type Props = {
	selector: `textarea${string}` | `input${string}`;
	overrideSelector?: boolean;
};

export const MarkdownEditor: ComponentType<Props> = (props) => {
	// The selector is a deliberate one-time snapshot: the custom element's
	// attributes are rendered once by the server and never rebound.
	const selectorActual = untrack(() => (props.overrideSelector ? props.selector : `${name} + ${props.selector}`));
	const area = $query<HTMLTextAreaElement | HTMLInputElement>(selectorActual);

	if (!area) {
		throw new Error(`Element "${selectorActual}" not found`);
	}

	if (!["TEXTAREA", "INPUT"].includes(area.nodeName)) {
		throw new Error(`Element "${selectorActual}" is not a textarea or input`);
	}

	const [slot, setSlot] = createSignal<HTMLSlotElement>();

	const onReslotted = async () => {
		for (const el of slot()?.assignedElements() ?? []) {
			await customElements.whenDefined(el.localName);

			if (!("context" in el)) {
				console.info("MarkdownEditor: Found element without context attribute", el);
				continue;
			}

			el.context = {
				input: area,
				finishEdit: (newEnd: number, newStart?: number) => {
					cursorPosition(newEnd);
					area.setSelectionRange(newStart ?? newEnd, newEnd);
					content(area.value);
					area.focus();
				},
			} satisfies ExtraButtonContext;
		}
	};

	const cursorPosition = createUndoHistory<number>(0);
	const content = createUndoHistory(area.value);

	const handleCtrlZ = (e: KeyboardEvent) => {
		if (content.list().length <= 1) {
			return;
		}
		if (e.ctrlKey && e.key === "z") {
			area.value = content.back() ?? area.value;
			const cursor = cursorPosition.list().at(-1) ?? 0;
			area.setSelectionRange(cursor, cursor);
			cursorPosition.back();
			area.dispatchEvent(new Event("input", { bubbles: true }));
			return;
		}
	};

	onSettled(() => {
		area.addEventListener("keydown", handleCtrlZ);
		return () => area.removeEventListener("keydown", handleCtrlZ);
	});

	const click = ({ prefix, suffix }: Action) => {
		const start = area.selectionStart ?? 0;
		const end = area.selectionEnd ?? 0;
		const text = area.value.substring(start, end);

		if (text.substring(0, prefix.length) === prefix && text.substring(text.length - suffix.length) === suffix) {
			const inner = text.substring(prefix.length, text.length - suffix.length);
			area.setRangeText(inner, start, end, "preserve");
			area.selectionStart = start;
			area.selectionEnd = start + inner.length;
		} else if (
			area.value.substring(start - prefix.length, start) === prefix &&
			area.value.substring(end, end + suffix.length) === suffix
		) {
			area.setRangeText(text, start - prefix.length, end + suffix.length, "preserve");
			area.selectionStart = start - prefix.length;
			area.selectionEnd = end - prefix.length;
		} else {
			area.setRangeText(`${prefix}${text}${suffix}`, start, end, "preserve");
			area.selectionStart = start + prefix.length;
			area.selectionEnd = end + prefix.length;
		}

		content(area.value);
		cursorPosition(end);

		area.focus();
		area.dispatchEvent(new Event("input", { bubbles: true }));
	};

	return (
		<nav class="toolbar">
			<Comment text={selectorActual} />
			<For each={actions}>
				{(action) => (
					<button type="button" class="btn action-btn" title={action.name} onClick={() => click(action)}>
						{action.icon()}
					</button>
				)}
			</For>
			<slot ref={setSlot} onSlotChange={onReslotted} />
		</nav>
	);
};

component(name, { selector: "textarea", overrideSelector: false }, MarkdownEditor, [sharedCss, css]);
