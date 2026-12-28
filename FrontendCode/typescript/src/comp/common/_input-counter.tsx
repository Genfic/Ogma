import { templateReplace } from "@h/string-helpers";
import type { JSX } from "@solidjs/web";
import { type Component, createEffect, createMemo, createSignal, merge, Show } from "solid-js";

interface InputCounterProps {
	label: string;
	max: number;
	min?: number;
	value?: string;
	onInput?: (event: InputEvent) => void;
	desc?: string;
	validateMsg?: string;
}

export const InputCounter: Component<InputCounterProps> = (props) => {
	const merged = merge(
		{
			min: 0,
			value: "",
			desc: null,
			validateMsg: "{0} must be between {2} and {1} characters.",
			onInput: () => {},
		},
		props,
	);

	let [text, setText] = createSignal(() => merged.value);

	createEffect(() => () => merged.value, setText);

	const name = createMemo(() => merged.label.replace(/\s+/g, ""));
	const charCount = createMemo(() => text.length);
	const isValid = createMemo(() => charCount() >= merged.min && charCount() <= merged.max);

	const validationString = createMemo(() =>
		templateReplace(merged.validateMsg, {
			"{0}": merged.label.toLowerCase(),
			"{1}": `${merged.max}`,
			"{2}": `${merged.min}`,
		}),
	);

	const handleInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (event) => {
		setText(event.currentTarget.value);
		merged.onInput(event);
	};

	return (
		<div class="o-form-group">
			<label for={name()}>{merged.label.replace(/([A-Z])/g, " $1")}</label>

			<Show when={merged.desc}>
				<p class="desc">{merged.desc}</p>
			</Show>

			<input
				name={name()}
				id={name()}
				type="text"
				class="o-form-control active-border"
				value={text()}
				onInput={handleInput}
			/>

			<div class={["counter", { invalid: !isValid }]}>
				<div class="o-progress-bar" style={{ width: `${Math.min(100, (100 * charCount()) / merged.max)}%` }} />
				<span>
					{charCount().toLocaleString()}/{merged.max.toLocaleString()}
				</span>
			</div>

			<span>{validationString()}</span>
		</div>
	);
};
