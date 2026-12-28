import { type Component, createMemo, createUniqueId, merge, Show } from "solid-js";

interface InputToggleProps {
	label: string;
	desc?: string;
	value?: boolean;
	onChange?: (event: Event) => void;
	onToggle?: (value: boolean) => void;
}

const instanceId = createUniqueId();

export const InputToggle: Component<InputToggleProps> = (props) => {
	const merged = merge(
		{
			desc: null,
			value: false,
			onChange: () => {},
			onToggle: () => {},
		},
		props,
	);

	const name = createMemo(() => merged.label.replace(/\s+/g, ""));

	const handle = (e: Event) => {
		merged.onChange(e);
		if (e.target instanceof HTMLInputElement) {
			merged.onToggle(e.target.checked);
		}
	};

	return (
		<div class="o-form-group keep-size">
			<legend>{merged.label.replace(/([A-Z])/g, " $1")}</legend>
			<Show when={merged.desc}>
				<p class="desc">{merged.desc}</p>
			</Show>

			<div class="toggle-input">
				<input
					type="checkbox"
					name={name()}
					id={instanceId + name()}
					checked={merged.value}
					onChange={handle}
				/>
				<label for={instanceId + name()}>
					<span class="toggle">
						<span class="dot" />
					</span>
					{merged.value ? "On" : "Off"}
				</label>
			</div>
		</div>
	);
};
