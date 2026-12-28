import { PatchApiComments } from "@g/paths-public";
import { responseErrorMessage } from "@h/error-helpers";
import LucidePencil from "icon:lucide:pencil";
import LucideX from "icon:lucide:x";
import { createSignal } from "solid-js";

type Props = {
	id: string;
	body: string | null;
	onCancel: () => void;
	onUpdate: (body: string) => void;
};

export const CommentBodyEditor = (props: Props) => {
	const [text, setText] = createSignal("");

	const enter = async (e: KeyboardEvent) => {
		if (e.key === "Enter" && e.ctrlKey) {
			await update(e);
		}
	};

	const submit = async (e: Event) => {
		e.preventDefault();
		await update(e);
	};

	const update = async (_e: Event) => {
		if (text().trim().length < 1) {
			return;
		}

		const res = await PatchApiComments({
			body: text(),
			commentId: props.id,
		});
		if (res.ok) {
			setText("");
			props.onUpdate(res.data.body);
		} else {
			console.error(responseErrorMessage(res));
		}
	};

	return (
		<div class="main">
			<form class="form">
				<textarea
					class="comment-box"
					onInput={(e) => setText(e.currentTarget.value)}
					onKeyUp={enter}
					name="body"
					id="edit-body"
					rows="3"
					aria-label="Comment"
					value={props.body ?? ""}
				/>

				<div class="buttons">
					<button type="submit" class="confirm active-border" onClick={submit}>
						<LucidePencil />
						Update
					</button>
					<button type="reset" class="cancel active-border" onClick={() => props.onCancel()}>
						<LucideX />
						Cancel
					</button>
				</div>
			</form>
		</div>
	);
};
