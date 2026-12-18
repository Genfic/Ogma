import {
	PostApiFoldersAddStory as addStoryToFolder,
	GetApiFolders as getFolders,
	GetApiClubsUser as getUserClubs,
} from "@g/paths-public";
import type { GetFolderResult, GetJoinedClubsResponse } from "@g/types-public";
import { responseErrorMessage } from "@h/error-helpers";
import { component } from "@h/web-components";
import { type ComponentType, noShadowDOM } from "@solidjs/element";
import { createMemo, Errored, For, Loading, Show } from "solid-js";
import { Dialog, type DialogApi } from "./common/_dialog";

const ClubFolderSelector: ComponentType<{ storyId: number; csrf: string }> = (props) => {
	noShadowDOM();

	let isOpen = $signal(false);
	let selectedClub = $signal<GetJoinedClubsResponse | null>(null);
	let status = $signal({ message: "", success: false });
	let selectedFolder = $signal<GetFolderResult | null>(null);
	let dialogRef = $signal<DialogApi>();

	// Both derives return null while their gate is closed; opening refetches naturally
	const clubs = createMemo(async () => {
		if (!isOpen) {
			return null;
		}
		const res = await getUserClubs();
		return res.ok ? res.data : null;
	});

	const folders = createMemo(async () => {
		const club = selectedClub;
		if (!club) {
			return null;
		}
		const res = await getFolders(club.id);
		if (!res.ok) {
			throw new Error(res.statusText);
		}
		return res.data;
	});

	const reset = () => {
		selectedClub = null;
		selectedFolder = null;
		status = { message: "", success: false };
	};

	const open = () => {
		isOpen = true;
		dialogRef?.open();
	};

	const setClub = (club: GetJoinedClubsResponse | null) => {
		selectedClub = club;
		selectedFolder = null;
	};

	const add = async () => {
		const folder = selectedFolder;

		if (!folder) {
			status = {
				message: "You must select a folder!",
				success: false,
			};
			return;
		}

		const response = await addStoryToFolder(
			{
				folderId: folder.id,
				storyId: props.storyId,
			},
			{
				RequestVerificationToken: props.csrf,
			},
		);

		if (!response.ok) {
			status = {
				message: responseErrorMessage(response),
				success: false,
			};
			return;
		}

		status = {
			message: "Successfully added",
			success: true,
		};
	};

	const selectedClubView = () => (
		<>
			<div class={`msg ${status.success ? "success" : "error"}`}>{status.message}</div>

			<div class="folders">
				<Loading fallback={<div>Loading folders...</div>}>
					<Errored fallback={() => <div>Error fetching folders</div>}>
						<Show when={folders()} fallback={<div>This club has no folders</div>}>
							<For each={folders()}>
								{(folder) => (
									<button
										type="button"
										class={[
											"folder",
											{
												locked: !folder.canAdd,
												active: selectedFolder?.id === folder.id,
											},
										]}
										onClick={() => (selectedFolder = folder)}
									>
										{folder.name}
									</button>
								)}
							</For>
						</Show>
					</Errored>
				</Loading>
			</div>

			<div class="buttons">
				<button type="button" class="active-border add" onClick={add}>
					Add
				</button>
				<button type="button" class="active-border cancel" onClick={() => setClub(null)}>
					Go back
				</button>
			</div>
		</>
	);

	const allClubsView = () => (
		<div class="clubs">
			<For each={clubs()} fallback={<div>You're not a member of any clubs</div>}>
				{(club) => (
					<button type="button" class="club" onClick={() => setClub(club)}>
						<img src={club.icon ?? "ph-250.png"} alt={club.name} width="48" height="48" />
						<span>{club.name}</span>
					</button>
				)}
			</For>
		</div>
	);

	const selectedView = () => {
		const club = selectedClub;

		if (!club) {
			return {
				view: allClubsView,
				head: <span>Your clubs</span>,
			};
		}

		return {
			view: selectedClubView,
			head: (
				<>
					<img src={club.icon ?? "ph-250.png"} alt={club.name} width="32" height="32" />
					<span>{club.name}</span>
				</>
			),
		};
	};

	return (
		<>
			<button type="button" class="club-wc-button" onClick={open}>
				Add to folder
			</button>

			<Dialog
				ref={(e) => (dialogRef = e)}
				onClose={reset}
				header={selectedView().head}
				classes={["club-folder-selector"]}
			>
				<div class="content">{selectedView().view()}</div>
			</Dialog>
		</>
	);
};

component(
	"o-club-folder-selector",
	{
		storyId: 0,
		csrf: "",
	},
	ClubFolderSelector,
);
