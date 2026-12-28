import { Shelf } from "@g/ctconfig";
import { DeleteApiShelves, GetApiShelves, PostApiShelves, PutApiShelves } from "@g/paths-public";
import type { ShelfDto } from "@g/types-public";
import { flattenStrings, responseErrorMessage } from "@h/error-helpers";
import { component } from "@h/web-components";
import { noShadowDOM } from "@solidjs/element";
import { omit } from "es-toolkit";
import LucidePencil from "icon:lucide:pencil";
import LucideTrash2 from "icon:lucide:trash-2";
import { createSignal, createStore, For, refresh, Show } from "solid-js";
import * as v from "valibot";
import { InputCounter } from "./comp/common/_input-counter";
import { InputToggle } from "./comp/common/_input-toggle";
import { Icon } from "./comp/common/Icon";

interface Props {
	icons: string;
	userName: string;
	csrf: string;
}

type ShelfModel = {
	id?: number;
	name: string;
	description: string;
	isPublic: boolean;
	isQuickAdd: boolean;
	trackUpdates: boolean;
	color: string;
	iconId: number | null;
};
const EmptyShelf = {
	name: "",
	description: "",
	isPublic: false,
	isQuickAdd: false,
	trackUpdates: false,
	color: "",
	iconId: null,
} satisfies ShelfModel;

const ManageShelves = (props: Props) => {
	noShadowDOM();

	const headers = () => ({ RequestVerificationToken: props.csrf });

	const [shelves] = createStore(async () => {
		const res = await GetApiShelves(props.userName, 1);
		if (res.ok) {
			return res.data;
		}
		throw res.data;
	}, []);

	const [formData, setFormData] = createSignal<ShelfModel>(EmptyShelf);

	const [errors, setErrors] = createSignal<string[]>([]);

	const handleInput = (prop: keyof ShelfModel, custom?: unknown) => (event: Event) => {
		const el = event.target;
		if (!(el instanceof HTMLInputElement)) {
			return;
		}
		setFormData((prev) => ({
			...prev,
			[prop]: custom === undefined ? (el.type === "checkbox" ? el.checked : el.value) : custom,
		}));
	};

	const IconSchema = v.object({ Id: v.number(), Name: v.string() });

	const icons = () => {
		const parsed = v.safeParse(v.array(IconSchema), JSON.parse(props.icons));
		return parsed.success ? parsed.output : [];
	};

	const createOrUpdateShelf = async (e: SubmitEvent) => {
		e.preventDefault();

		const data = formData();
		if (!data) {
			return;
		}

		data.color = data.color.startsWith("#") ? data.color : `#${data.color}`;

		if (data.id) {
			const res = await PutApiShelves({ ...data, id: data.id }, headers());
			if (res.ok) {
				await refresh(shelves);
			} else if (res.status === 400) {
				setErrors(flattenStrings(res.data.errors));
			}
		} else {
			const res = await PostApiShelves(omit(data, ["id"]), headers());
			if (res.ok) {
				await refresh(shelves);
			} else if (res.status === 400) {
				setErrors(flattenStrings(res.data.errors));
			}
		}
		clear();
	};

	const clear = () => {
		setFormData(EmptyShelf);
	};

	const editShelf = (shelf: ShelfDto) => {
		setFormData({
			id: shelf.id,
			name: shelf.name,
			description: shelf.description,
			isPublic: shelf.isPublic,
			isQuickAdd: shelf.isQuickAdd,
			trackUpdates: shelf.trackUpdates,
			color: shelf.color ?? "",
			iconId: shelf.iconId,
		});
	};

	const deleteShelf = async (id: number) => {
		if (confirm("Deleting a bookshelf is irreversible. Are you sure?")) {
			const res = await DeleteApiShelves(id);
			if (!res.ok) {
				throw new Error(responseErrorMessage(res));
			}
			await refresh(shelves);
		}
	};

	return (
		<>
			<div class="errors">
				<ul>
					<For each={errors()}>{(e) => <li>{e}</li>}</For>
				</ul>
			</div>

			<form class="form" id="category" onSubmit={createOrUpdateShelf}>
				<div class="form-row">
					<InputCounter
						label="Name"
						min={Shelf.MinNameLength}
						max={Shelf.MaxNameLength}
						validateMsg="The {0} should be between {2} and {1} characters"
						value={formData().name}
						onInput={handleInput("name")}
					/>

					<InputCounter
						label="Description"
						max={Shelf.MaxDescriptionLength}
						validateMsg="The {0} should be less than {1} characters"
						value={formData().description}
						onInput={handleInput("description")}
					/>
				</div>

				<div class="form-row">
					<div class="o-form-group keep-size">
						<label for="Color">Color</label>
						<input
							name="Color"
							type="color"
							class="form-control"
							value={formData().color}
							onInput={handleInput("color")}
						/>
					</div>

					<InputToggle
						label="Quick Access"
						value={formData().isQuickAdd}
						onChange={handleInput("isQuickAdd")}
					/>

					<InputToggle label="Public" value={formData().isPublic} onChange={handleInput("isPublic")} />

					<InputToggle
						label="Track Updates"
						value={formData().trackUpdates}
						onChange={handleInput("trackUpdates")}
					/>
				</div>

				<div class="form-row">
					<fieldset class="o-form-group">
						<legend>Icon</legend>

						<div class="select-group">
							<input type="radio" name="iconId" id={"icon-none"} onChange={handleInput("iconId", null)} />
							<label for={"icon-none"}>None</label>
							<For each={icons()}>
								{(i) => (
									<>
										<input
											type="radio"
											name="iconId"
											id={`icon-${i.Id}`}
											value={i.Id}
											checked={formData().iconId === i.Id}
											onChange={handleInput("iconId", i.Id)}
										/>
										<label for={`icon-${i.Id}`}>
											<span style={{ display: "block", width: 0, height: 0, overflow: "hidden" }}>
												{i.Name.split(":").at(-1)?.split("-")?.join(" ")} icon
											</span>
											<Icon name={i.Name} />
										</label>
									</>
								)}
							</For>
						</div>
					</fieldset>
				</div>
				<Show when={formData().id} keyed>
					{(id) => <input type="hidden" name="id" value={id} />}
				</Show>

				<div class="form-row">
					<button type="submit" class="btn btn-primary wide">
						{formData().id ? "Update" : "Create"}
					</button>
					<button type="reset" class="btn" onClick={clear}>
						Clear
					</button>
				</div>
			</form>

			<hr />

			<ul class="shelves generic-list">
				<For each={shelves}>
					{(s) => (
						<li class="bookshelf-card calm" style={{ "--shelf-color": s.color ?? undefined }}>
							<div class="ico">
								<Icon class="icon" name={s.iconName ?? ""} />
							</div>
							<span class="name">{s.name}</span>
							<span class="desc">{s.description} &nbsp;</span>
							<div class="count">{s.storiesCount}</div>
							<div class="buttons">
								<button
									type="button"
									class="btn"
									title="Delete bookshelf"
									onClick={() => deleteShelf(s.id)}
								>
									<LucideTrash2 />
								</button>
								<button type="button" class="btn" title="Edit bookshelf" onClick={() => editShelf(s)}>
									<LucidePencil />
								</button>
							</div>
						</li>
					)}
				</For>
			</ul>
		</>
	);
};

component(
	"o-shelves-management",
	{
		icons: "",
		userName: "",
		csrf: "",
	},
	ManageShelves,
);
