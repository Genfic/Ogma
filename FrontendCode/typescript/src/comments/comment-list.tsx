import { GetApiComments, GetApiCommentsLocate } from "@g/paths-public";
import type { CommentDto } from "@g/types-public";
import { responseErrorMessage } from "@h/error-helpers";
import {
	type Component,
	createEffect,
	createMemo,
	createSignal,
	createStore,
	For,
	Loading,
	onSettled,
	refresh,
} from "solid-js";
import { Comment } from "./comment";
import { CommentListPagination } from "./comment-list-pagination";

export interface CommentListFunctions {
	submitted: (id: string) => void;
}

interface Props {
	id: number;
	ref?: (functions: CommentListFunctions) => void;
}

export const CommentList: Component<Props> = (props) => {
	const [currentPage, setCurrentPage] = createSignal(1);
	const [highlight, setHighlight] = createSignal<string | null>(null);
	const [username, setUsername] = createSignal<string | null>(null);
	const [deleted, setDeleted] = createSignal<string[]>([]);

	const [commentsData] = createStore(
		async () => {
			const res = await GetApiComments(props.id, currentPage());
			// Status check, not `ok`: the 304 member also has ok === "true" with data undefined
			if (res.status !== 200) {
				throw new Error(responseErrorMessage(res));
			}
			// A derive may only read state it fetches through; the username from the
			// response headers lands in the store and the effect below mirrors it out
			return { ...res.data, username: res.headers.get("X-Username") };
		},
		{ elements: [], total: 0, perPage: 0, pages: 0, page: 1, username: null },
	);

	createEffect(
		() => commentsData.username,
		(uname) => {
			if (uname) {
				setUsername(uname);
			}
		},
	);

	createEffect(
		() => (commentsData.elements.length > 0 ? highlight() || undefined : undefined),
		(targetId) => {
			if (targetId === undefined) {
				return undefined;
			}

			const scrollToComment = () => {
				document.getElementById(`comment-${targetId}`)?.scrollIntoView({
					behavior: "smooth",
					block: "center",
					inline: "nearest",
				});
			};

			let cleanup: (() => void) | undefined;
			if (document.visibilityState === "visible") {
				requestAnimationFrame(scrollToComment);
			} else {
				document.addEventListener("visibilitychange", scrollToComment, { once: true });
				cleanup = () => {
					document.removeEventListener("visibilitychange", scrollToComment);
				};
			}
			return cleanup;
		},
	);

	const changeHighlight = (e: MouseEvent, id: string) => {
		e.preventDefault();
		setHighlight(id);

		if (id.length <= 0) {
			return;
		}

		history.replaceState(undefined, "", `#comment-${id}`);
	};

	const comments = createMemo<CommentDto[]>(() =>
		commentsData.elements.map((c) => ({ ...c, deletedBy: deleted().includes(c.id) ? "User" : c.deletedBy })),
	);

	const totalComments = () => commentsData.total;
	const commentsPerPage = () => commentsData.perPage;
	const totalPages = () => commentsData.pages;

	onSettled(() => {
		props.ref?.({
			submitted: (id: string) => {
				setCurrentPage(1);
				setHighlight(id);
				void refresh(commentsData);
			},
		});
	});

	// Handle Deep Linking
	onSettled(() => {
		void (async () => {
			const hash = window.location.hash;
			const match = hash.match(/^#comment-([a-zA-Z0-9]+)$/);

			if (!match?.[1]) {
				return;
			}

			setHighlight(match[1]);

			const res = await GetApiCommentsLocate(props.id, match[1]);
			if (res.ok) {
				setCurrentPage(res.data.page);
			} else {
				console.error(responseErrorMessage(res));
			}
		})();
	});

	const changePage = (page: number) => {
		if (page === currentPage()) {
			return;
		}
		setHighlight("");
		setCurrentPage(page);
	};

	const deleteComment = (id: string) => {
		setDeleted([...deleted(), id]);
		void refresh(commentsData);
	};

	const pagination = () => (
		<CommentListPagination
			total={totalComments()}
			page={currentPage()}
			perPage={commentsPerPage()}
			changePage={changePage}
			prevPage={() => changePage(Math.max(1, currentPage() - 1))}
			nextPage={() => changePage(Math.min(totalPages(), currentPage() + 1))}
		/>
	);

	return (
		<div>
			<Loading fallback={<p>Loading comments...</p>}>
				{pagination()}
				<For each={comments()}>
					{(c) => (
						<Comment
							onHighlightChange={(e) => changeHighlight(e, c.id)}
							onDelete={() => deleteComment(c.id)}
							marked={c.id === highlight()}
							owner={username()}
							{...c}
						/>
					)}
				</For>
				{pagination()}
			</Loading>
		</div>
	);
};
