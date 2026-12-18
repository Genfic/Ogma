import { Tag as TagConfig } from "@g/ctconfig";
import {
	DeleteApiTags,
	GetApiTagsAll,
	GetTagNamespaces,
	PostApiTags,
	PostApiTagsBulk,
	PutApiTags,
} from "@g/paths-public";
import type { TagDto } from "@g/types-public";
import { $id, $target } from "@h/dom";
import { responseErrorMessage } from "@h/error-helpers";
import { getFormData } from "@h/form-helpers";
import { renderIsland } from "@h/web-components";
import clsx from "clsx";
import { compact, sortBy } from "es-toolkit";
import LucidePencil from "icon:lucide:pencil";
import LucideTrash2 from "icon:lucide:trash2";
import { createStore, createSignal, Errored, For, Loading, refresh, Show } from "solid-js";
import * as v from "valibot";
import { StyledElement } from "../comp/common/_styled";
import styles from "./tags.css";

const parent = $id("roles-app");
const headers = { RequestVerificationToken: parent.dataset.csrf ?? "" };

const FormTagSchema = v.object({
	name: v.string(),
	namespace: v.pipe(
		v.string(),
		v.transform((val) => (val === "" ? null : Number(val))),
		v.check((val) => val === null || Number.isInteger(val), "Invalid namespace ID"),
	),
	description: v.nullable(v.string()),
	id: v.optional(v.pipe(v.string(), v.transform(Number), v.integer())),
});

type FormTag = v.InferOutput<typeof FormTagSchema>;

const bulkSchema = v.record(v.string(), v.array(v.string()));

const EmptyTag = {
	id: undefined,
	name: "",
	namespace: null,
	description: null,
} satisfies FormTag;

const Tags = () => {
	const [namespaces] = createStore(async () => {
		const res = await GetTagNamespaces();
		return res.data;
	}, []);

	const [tags] = createStore(async () => {
		const res = await GetApiTagsAll();
		if (res.status !== 200) {
			throw new Error(responseErrorMessage(res));
		}
		return sortBy(res.data, ["namespaceName", "name"]);
	}, []);

	const [form, setForm] = createStore<FormTag>(EmptyTag);
	const [bulk, setBulk] = createSignal(false);
	let jsonBulk = $signal("");
	const [errors, setErrors] = createSignal<string[]>([]);
	const [filter, setFilter] = createSignal<string | null>(null);

	const deleteTag = async (t: TagDto) => {
		if (confirm("Delete permanently?")) {
			const res = await DeleteApiTags(t.id, headers);
			if (!res.ok) {
				setErrors((e) => [...e, responseErrorMessage(res)]);
				return;
			}
			await refresh(tags);
		}
	};

	const editTag = (t: TagDto) => {
		const ns = namespaces.find((n) => n.name === t.namespaceName)?.value;
		window.scrollTo({ top: 0, behavior: "smooth" });
		setForm((draft) => Object.assign(draft, t, { namespace: ns }));
	};

	const cancelEdit = () => {
		setForm((draft) => Object.assign(draft, { name: "", namespace: null, description: null, id: undefined }));
	};

	const createTag = async (ev: SubmitEvent) => {
		ev.preventDefault();

		const [error, f] = getFormData(ev, FormTagSchema);

		if (error) {
			setErrors((e) => [...e, error.message]);
			console.error(error);
			return;
		}

		const { id, name, namespace, description } = f;

		const data = {
			name,
			namespaceId: namespace,
			description: description ?? null,
		};

		const res = id ? await PutApiTags({ id, ...data }, headers) : await PostApiTags(data, headers);

		if (!res.ok) {
			setErrors((e) => [...e, responseErrorMessage(res)]);
			return;
		}

		await refresh(tags);
		cancelEdit();
	};

	const createBulkTag = async (ev: SubmitEvent) => {
		ev.preventDefault();

		const { success, issues, output: data } = v.safeParse(bulkSchema, JSON.parse(jsonBulk));
		if (!success) {
			setErrors((e) => [...e, ...issues.map((i) => i.message)]);
			return;
		}

		const nsNames = new Set(["", ...namespaces.map((n) => n.name.toLowerCase())]);
		const dataNamespaces = new Set(Object.keys(data).map((n) => n.toLowerCase()));

		const difference = dataNamespaces.difference(nsNames);
		if (difference.size > 0) {
			setErrors((e) => [...e, `Unknown namespace(s): ${[...difference].join(", ")}.`]);
			return;
		}

		const res = await PostApiTagsBulk({ json: jsonBulk }, headers);
		if (!res.ok) {
			setErrors((e) => [...e, responseErrorMessage(res)]);
			return;
		}

		await refresh(tags);
		$target<HTMLTextAreaElement>(ev).value = "";
	};

	const changeFilter = (ns: string) => {
		if (filter() === ns) {
			setFilter(null);
		} else {
			setFilter(ns);
		}
	};

	const filtered = () =>
		tags.filter((t) => {
			const f = filter();
			if (f == null) {
				return true;
			}
			if (f === "None") {
				return t.namespaceName == null;
			}
			return t.namespaceName === f;
		}) ?? [];

	const active = (ns: string | null) => {
		const f = filter();

		return f ? f === ns : false;
	};

	return (
		<Loading
			fallback={
				<button class="btn btn-primary" type="button" disabled>
					<span class="spinner-grow spinner-grow-sm" aria-hidden="true" />
					Loading...
				</button>
			}
		>
			<Errored
				fallback={(err) => (
					<span class="error">{String(err() instanceof Error ? (err() as Error).message : err())}</span>
				)}
			>
				<Show when={compact(errors()).length > 0}>
					<ul class="errors">
						<For each={compact(errors())}>{(e) => <li>{e}</li>}</For>
					</ul>
				</Show>
				<Show when={!bulk()}>
					<form id="tag" class="auto" method="post" onSubmit={createTag}>
						<label for="tag-name">Name</label>
						<input
							id="tag-name"
							type="text"
							class="o-form-control"
							name="name"
							value={form.name}
							minlength={TagConfig.MinNameLength}
							maxlength={TagConfig.MaxNameLength}
						/>

						<label for="tag-desc">Description</label>
						<input
							id="tag-desc"
							type="text"
							class="o-form-control"
							name="description"
							value={form.description ?? ""}
							maxlength={TagConfig.MaxDescLength}
						/>

						<label for="tag-namespace">Namespace</label>
						<select id="tag-namespace" class="o-form-control" name="namespace" value={form.namespace ?? ""}>
							<option value="" selected>
								None
							</option>
							<For keyed={false} each={namespaces}>
								{(ns) => <option value={ns().value}>{ns().name}</option>}
							</For>
						</select>

						<Show when={form.id}>
							<input type="hidden" name="id" value={form.id} />
						</Show>

						<div class="form-row">
							<button type="submit" class="btn btn-primary">
								{form.id ? "Edit" : "Add"}
							</button>
							<Show when={form.id}>
								<button type="reset" class="btn btn-secondary" onClick={cancelEdit}>
									Cancel
								</button>
							</Show>
						</div>
					</form>
				</Show>
				<Show when={bulk()}>
					<form id="tag-bulk" class="auto" method="post" onSubmit={createBulkTag}>
						<label for="tag-desc">Description</label>
						<textarea onChange={(e) => (jsonBulk = e.currentTarget.value)} rows={10} />
						<button type="submit" class="btn btn-primary">
							Submit
						</button>
					</form>
				</Show>

				<button type="button" class="btn toggle-bulk" onClick={() => setBulk((b) => !b)}>
					Toggle bulk editor
				</button>

				<div class="tabs">
					<For each={["None", ...namespaces.map((n) => n.name)]}>
						{(n) => (
							<button
								type="button"
								class={clsx("tab", active(n) && "active")}
								onClick={() => changeFilter(n)}
							>
								{n}
							</button>
						)}
					</For>
				</div>
				<ul class="items-list">
					<For keyed={false} each={filtered()}>
						{(t) => (
							<li>
								<div
									class="deco"
									style={{
										"background-color":
											(t().namespaceColor && `#${t().namespaceColor}`) ?? undefined,
									}}
								/>
								<div class="main">
									<h3 class="name" title={t().slug}>
										{t().name}
									</h3>
									<span class="desc">{t().description}</span>
								</div>
								<div class="actions">
									<button type="button" class="action" onClick={() => deleteTag(t())}>
										<LucideTrash2 />
									</button>
									<button type="button" class="action" onClick={() => editTag(t())}>
										<LucidePencil />
									</button>
								</div>
							</li>
						)}
					</For>
				</ul>
			</Errored>
		</Loading>
	);
};

const S = StyledElement(Tags, styles);
renderIsland("tags", () => <S />, parent);
