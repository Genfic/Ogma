import { createEventDispatcher } from "@solid-primitives/event-dispatcher";
import type { JSX } from "@solidjs/web";
import LucideX from "icon:lucide:x";
import { createMemo, createUniqueId, onSettled, type ParentComponent, type ParentProps, Show } from "solid-js";

export type DialogApi = {
	open: () => void;
	close: () => void;
};

type Props = {
	id?: string;
	classes?: string[];
	contentClass?: string;
	header?: JSX.Element;
	ref?: (api: DialogApi) => void;
	onClose?: (evt: CustomEvent) => void;
	onOpen?: (evt: CustomEvent) => void;
};

export const Dialog: ParentComponent<Props> = (props: ParentProps<Props>) => {
	let dialogRef: HTMLDialogElement | undefined;

	const id = createMemo(() => props.id ?? createUniqueId());

	const dispatch = createEventDispatcher(props);

	const open = () => {
		if (!dialogRef) {
			throw new Error("Dialog not mounted");
		}
		dialogRef.showModal();
		dispatch("open");
	};

	const close = () => {
		if (!dialogRef) {
			throw new Error("Dialog not mounted");
		}
		dialogRef.close();
		dispatch("close");
	};

	onSettled(() => {
		props.ref?.({
			open,
			close,
		});
	});

	const backdropClose = (e: MouseEvent & { currentTarget: HTMLDialogElement }) => {
		if (!dialogRef) {
			return;
		}

		const rect = dialogRef.getBoundingClientRect();
		const minX = rect.left + dialogRef.clientLeft;
		const minY = rect.top + dialogRef.clientTop;

		const isInBounds =
			e.clientX < minX ||
			e.clientX >= minX + dialogRef.clientWidth ||
			e.clientY < minY ||
			e.clientY >= minY + dialogRef.clientHeight;

		if (e.target === dialogRef && isInBounds) {
			close();
		}
	};

	return (
		// oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<dialog
			id={id()}
			ref={(e) => (dialogRef = e)}
			class={["my-dialog", ...(props.classes ?? [])]}
			onMouseDown={backdropClose}
			aria-modal={"true"}
		>
			<div class="header">
				<Show when={props.header}>{props.header}</Show>
				<button type="button" aria-controls={id()} class="close-btn" autofocus onClick={close}>
					<LucideX />
				</button>
			</div>

			<div class={["content", props.contentClass]}>{props.children}</div>
		</dialog>
	);
};
