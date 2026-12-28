import {
	DeleteApiShelfStories as removeFromShelf,
	GetApiShelfStories as getShelves,
	GetApiShelfStoriesQuick as getQuickShelves,
	PostApiShelfStories as addToShelf,
} from "@g/paths-public";
import type { GetCurrentUserQuickShelvesResult, GetPaginatedCurrentUserShelvesResult } from "@g/types-public";
import { useClickOutside } from "@h/click-outside";
import { log } from "@h/logger";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import LucideEllipsisVertical from "icon:lucide:ellipsis-vertical";
import { createSignal, createStore, For, type Setter, Show } from "solid-js";
import { Icon } from "./common/Icon";
import sharedCss from "./shared.css";
import css from "./shelves-button.css";

type Shelf = GetPaginatedCurrentUserShelvesResult & GetCurrentUserQuickShelvesResult;

const updateShelfData = (
	currentShelves: Shelf[],
	setShelvesFunc: Setter<Shelf[]>,
	updatedShelfId: number,
	containsBook: boolean,
) => {
	const newShelves = currentShelves.map((shelf) => {
		if (shelf.id === updatedShelfId) {
			return {
				...shelf,
				doesContainBook: containsBook,
			};
		}
		return shelf;
	});
	setShelvesFunc(newShelves);
};

const iconStyle = (shelf: Shelf) => ({
	color: shelf.color ?? undefined,
});

const style = (shelf: Shelf) => ({
	"--s-col": shelf.doesContainBook ? (shelf.color ?? undefined) : undefined,
});

const ShelvesButton: ComponentType<{ storyId: number; csrf: string }> = (props, { element }) => {
	const [more, setMore] = createSignal(false);
	const page = 1;

	const [quickShelves, setQuickShelves] = createStore(async () => {
		const res = await getQuickShelves(props.storyId);
		return res.ok ? res.data : [];
	}, []);
	const [shelves, setShelves] = createStore(async () => {
		if (!more()) {
			return [];
		}
		const res = await getShelves(props.storyId, page);
		return res.ok ? res.data : [];
	}, []);

	useClickOutside(element, () => setMore(false));

	const addOrRemove = async (id: number) => {
		const allShelves = [...shelves, ...quickShelves];
		const exists = allShelves.some((s) => s.doesContainBook && s.id === id);
		const send = exists ? removeFromShelf : addToShelf;

		const res = await send(
			{
				storyId: props.storyId,
				shelfId: id,
			},
			{
				RequestVerificationToken: props.csrf,
			},
		);

		if (res.ok) {
			const { shelfId } = res.data;

			updateShelfData(quickShelves, setQuickShelves, shelfId, !exists);
			updateShelfData(shelves, setShelves, shelfId, !exists);
		} else {
			log.error(res.statusText);
		}
	};

	return (
		<>
			<For each={quickShelves}>
				{(shelf) => (
					<button
						type="button"
						class="shelf action-btn"
						title={`Add to ${shelf.name}`}
						onClick={() => addOrRemove(shelf.id)}
						style={style(shelf)}
					>
						{shelf.iconName ? (
							<Icon style={iconStyle(shelf)} name={shelf.iconName} />
						) : (
							<span style={iconStyle(shelf)}>B</span>
						)}
					</button>
				)}
			</For>

			<button type="button" title="All bookshelves" class="shelf action-btn" onClick={() => setMore((m) => !m)}>
				<LucideEllipsisVertical />
			</button>

			<Show when={more()}>
				<div class="more-shelves">
					<For each={shelves}>
						{(shelf) => (
							<button
								type="button"
								class="shelf action-btn"
								title={`Add to ${shelf.name}`}
								onClick={() => addOrRemove(shelf.id)}
								style={style(shelf)}
							>
								{shelf.iconName ? (
									<Icon style={iconStyle(shelf)} name={shelf.iconName} />
								) : (
									<span style={iconStyle(shelf)}>B</span>
								)}
								<span>{shelf.name}</span>
							</button>
						)}
					</For>
				</div>
			</Show>
		</>
	);
};

component(
	"o-shelves",
	{
		storyId: 0,
		csrf: "",
	},
	ShelvesButton,
	[sharedCss, css],
);
