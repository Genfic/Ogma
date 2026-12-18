import { $query } from "@h/dom";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import RemixBold from "icon:ri:bold";
import RemixEyeClosed from "icon:ri:eye-close-line";
import RemixItalic from "icon:ri:italic";
import RemixLink from "icon:ri:link-m";
import RemixStrikethrough from "icon:ri:strikethrough";
import { type Accessor, createEffect, createSignal, For, onSettled } from "solid-js";
import { Comment } from "./common/_comment";
import type { ExtraButtonContext } from "./extra-buttons/extra-button-types";
import css from "./markdown-editor.css";
import sharedCss from "./shared.css";

/**
 * Minimal undo history for the editor. Replaces `solid-signals`' `createHistory`,
 * which reads `offset` immediately after writing it — a stale read under Solid 2's
 * staged writes, making `back()`/`forward()` no-ops.
 */
type UndoAccessor<T> = Accessor<T> & { history(): T[] };
type HistoryMethods<T> = {
	back(): boolean;
	forward(): boolean;
	clear(): T[];
};
type UndoSetter<T> = {
	(value: T): void;
	history: (() => T[]) & HistoryMethods<T>;
};

const createUndoHistory = <T extends string | number>(initial: T): [UndoAccessor<T>, UndoSetter<T>] => {
	// The cast bypasses the value/function-form overload ambiguity for a bare generic
	const [state, setState] = createSignal(initial as string | number) as unknown as [Accessor<T>, (value: T) => void];
	let entries: T[] = [initial];
	let offset = 0;

	const history = () => entries.slice(0, -offset || undefined);

	const write = (value: T) => {
		entries = [...entries.slice(0, entries.length - offset), value];
		offset = 0;
		setState(value);
	};

	const historyMethods: HistoryMethods<T> = {
		back: () => {
			if (offset >= entries.length - 1) {
				return false;
			}
			offset++;
			setState(entries.at(-(offset + 1)) ?? entries[0]);
			return true;
		},
		forward: () => {
			if (offset < 1) {
				return false;
			}
			offset--;
			setState(entries.at(-(offset + 1)) ?? entries[0]);
			return true;
		},
		clear: () => {
			const discarded = [...entries];
			entries = [state()];
			offset = 0;
			return discarded;
		},
	};

	const historyWithMethods = Object.assign(history, historyMethods);
	const setter: UndoSetter<T> = Object.assign(write, { history: historyWithMethods });

	return [Object.assign(state, { history }), setter];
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
	const selectorActual = props.overrideSelector ? props.selector : `${name} + ${props.selector}`;
	const area = $query<HTMLTextAreaElement | HTMLInputElement>(selectorActual);

	if (!area) {
		throw new Error(`Element "${props.selector}" not found`);
	}

	if (!["TEXTAREA", "INPUT"].includes(area.nodeName)) {
		throw new Error(`Element "${props.selector}" is not a textarea or input`);
	}

	const slot = $signal<HTMLSlotElement>();

	const onReslotted = async () => {
		for (const el of slot?.assignedElements() ?? []) {
			await customElements.whenDefined(el.localName);

			if (!("context" in el)) {
				console.info("MarkdownEditor: Found element without context attribute", el);
				continue;
			}

			el.context = {
				input: area,
				finishEdit: (newEnd: number, newStart?: number) => {
					setCursorPosition(newEnd);
					area.setSelectionRange(newStart ?? newEnd, newEnd);
					setContent(area.value);
					area.focus();
				},
			} satisfies ExtraButtonContext;
		}
	};

	const [cursorPosition, setCursorPosition] = createUndoHistory<number>(0);
	const [content, setContent] = createUndoHistory<string>(area.value);

	createEffect(
		() => content(),
		(value) => {
			area.value = value;
		},
	);

	const handleCtrlZ = (e: KeyboardEvent) => {
		if (content.history().length <= 1) {
			return;
		}
		if (e.ctrlKey && e.key === "z") {
			setContent.history.back();
			const cursor = cursorPosition.history().at(-1) ?? 0;
			area.setSelectionRange(cursor, cursor);
			setCursorPosition.history.back();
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

		setContent(area.value);
		setCursorPosition(end);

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
			<slot ref={$set(slot)} onSlotChange={onReslotted} />
		</nav>
	);
};

component(name, { selector: "textarea", overrideSelector: false }, MarkdownEditor, [sharedCss, css]);
