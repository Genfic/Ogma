import { GetApiClubsStory as getFeaturingClubs } from "@g/paths-public";
import type { GetClubsWithStoryResult } from "@g/types-public";
import { component } from "@h/web-components";
import { type ComponentType, noShadowDOM } from "@solidjs/element";
import { createMemo, createSignal, For, Show } from "solid-js";
import { Dialog, type DialogApi } from "./common/_dialog";

const id = "featured-in-clubs";
const tagOverflow = 7;

const Club = (props: { club: GetClubsWithStoryResult }) => {
	return (
		<a
			href={`/club/${props.club.id}/${props.club.name.toLowerCase().replace(" ", "-")}`}
			target="_blank"
			class="club"
			rel="noreferrer"
		>
			<img src={props.club.icon ?? "ph-250.png"} alt={props.club.name} width="48" height="48" />
			<span>{props.club.name}</span>
			<For each={props.club.folders.slice(0, tagOverflow)}>{(f) => <span class="folder">{f}</span>}</For>
			<Show when={props.club.folders.length > tagOverflow}>
				<span class="overflow">+ {props.club.folders.length - tagOverflow} more</span>
			</Show>
		</a>
	);
};

const FeaturedInClubs: ComponentType<{ storyId: number }> = (props) => {
	noShadowDOM();

	const [isOpen, setIsOpen] = createSignal(false);
	// The derive returns null while the dialog is closed; opening it refetches naturally
	const clubs = createMemo(async () => {
		if (!isOpen()) {
			return null;
		}
		const res = await getFeaturingClubs(props.storyId);
		return res.ok ? res.data : null;
	});

	const [dialogRef, setDialogRef] = createSignal<DialogApi>();

	const open = () => {
		setIsOpen(true);
		dialogRef()?.open();
	};

	return (
		<>
			<button type="button" aria-controls={id} class="club-wc-button" onClick={open}>
				Featured in clubs
			</button>

			<Dialog
				ref={setDialogRef}
				classes={["club-folder-selector"]}
				contentClass="clubs"
				header={<span>Featured in</span>}
			>
				<For each={clubs()} fallback={<div>This story hasn't been added to any clubs yet.</div>}>
					{(c) => <Club club={c} />}
				</For>
			</Dialog>
		</>
	);
};

component(
	"o-featured-in-clubs",
	{
		storyId: 0,
	},
	FeaturedInClubs,
);
