import { DeleteApiFaqs, GetApiFaqs, PostApiFaqs, PutApiFaqs } from "@g/paths-public";
import type { FaqDto } from "@g/types-public";
import { $id } from "@h/dom";
import { responseErrorMessage } from "@h/error-helpers";
import { getFormData } from "@h/form-helpers";
import { renderIsland } from "@h/web-components";
import LucidePencil from "icon:lucide:pencil";
import LucideTrash2 from "icon:lucide:trash-2";
import { createStore, For, refresh, Show } from "solid-js";
import * as v from "valibot";

const FaqSchema = v.object({
	question: v.string(),
	answer: v.string(),
	id: v.optional(v.pipe(v.string(), v.transform(Number), v.integer())),
});
type Faq = v.InferOutput<typeof FaqSchema>;

const parent = $id("faqs");

const headers = { RequestVerificationToken: parent.dataset.csrf ?? "" };

const FAQ = () => {
	const [faqs] = createStore(async () => {
		const res = await GetApiFaqs();
		return res.data;
	}, []);

	const [form, setForm] = createStore<Faq>({ question: "", answer: "" });

	const deleteFaq = async (id: number) => {
		const res = await DeleteApiFaqs(id, headers);
		if (res.ok) {
			await refresh(faqs);
		} else {
			throw new Error(responseErrorMessage(res));
		}
	};

	const createFaq = async (e: SubmitEvent) => {
		e.preventDefault();

		const [error, data] = getFormData(e, FaqSchema);

		if (error) {
			console.error(error);
			return;
		}

		if (data.id) {
			const res = await PutApiFaqs({ ...data, id: data.id }, headers);
			if (res.ok) {
				await refresh(faqs);
			} else {
				throw new Error(responseErrorMessage(res));
			}
		} else {
			const res = await PostApiFaqs(data, headers);
			if (res.ok) {
				await refresh(faqs);
			} else {
				throw new Error(responseErrorMessage(res));
			}
		}
		setForm((draft) => Object.assign(draft, { question: "", answer: "", id: undefined }));
	};

	const openForEdit = (faq: FaqDto) => {
		setForm((draft) => Object.assign(draft, faq));
	};

	return (
		<>
			<form class="form" onSubmit={createFaq}>
				<div class="o-form-group">
					<label for="question">Question</label>
					<input class="o-form-control" name="question" value={form.question} />
				</div>
				<div class="o-form-group">
					<label for="answer">Answer</label>
					<textarea class="o-form-control" name="answer" value={form.answer} />
				</div>
				<div class="o-form-group">
					<input class="o-form-control btn" type="submit" value="Submit" />
				</div>
				<Show when={form.id}>
					<input type="hidden" name="id" value={form.id} />
				</Show>
			</form>

			<br />

			<For each={faqs}>
				{(faq) => (
					<details class="details">
						<summary>{faq.question}</summary>
						<div class="actions">
							<button type="button" class="small inline action-btn" onClick={() => deleteFaq(faq.id)}>
								<LucideTrash2 />
							</button>
							<button type="button" class="small inline action-btn" onClick={() => openForEdit(faq)}>
								<LucidePencil />
							</button>
						</div>
						<div innerHTML={faq.answerRendered} />
					</details>
				)}
			</For>
		</>
	);
};

renderIsland("faqs", () => <FAQ />, parent);
