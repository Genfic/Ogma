import { DeleteApiInviteCodes, GetApiInviteCodesPaginated, PostApiInviteCodesNoLimit } from "@g/paths-public";
import type { InviteCodeDto } from "@g/types-public";
import { $id } from "@h/dom";
import { responseErrorMessage } from "@h/error-helpers";
import { renderIsland } from "@h/web-components";
import LucideTrash2 from "icon:lucide:trash-2";
import { createStore, Errored, For, isPending, Loading, Show } from "solid-js";
import { InviteCode } from "../comp/common/_invite-code";

const parent = $id("invite-codes-app");

const headers = { RequestVerificationToken: parent.dataset.csrf ?? "" };

const perPage = 50;

const DeleteButton = (props: { code: InviteCodeDto; onDelete: (id: number) => void }) => {
	const deleteCode = async (t: InviteCodeDto) => {
		if (confirm("Delete permanently?")) {
			const res = await DeleteApiInviteCodes(t.id, headers);
			if (!res.ok) {
				return;
			}
			props.onDelete(t.id);
		}
	};

	return (
		<button type="button" class="action" onClick={() => deleteCode(props.code)}>
			<LucideTrash2 />
		</button>
	);
};

const InviteCodes = () => {
	let newCode = $signal<number | null>(null);
	let page = $signal(1);

	// The store holds the current page; `page` is tracked, so incrementing refetches.
	// `noMore` replaces the old fetcher side effect that flipped `isAnyMore` on a short page.
	const [codes, setCodes] = createStore<InviteCodeDto[]>(async () => {
		const res = await GetApiInviteCodesPaginated(page, perPage);
		if (res.status !== 200) {
			throw new Error(responseErrorMessage(res));
		}
		return res.data;
	}, []);
	const noMore = $memo(codes.length < perPage);

	const createCode = async () => {
		const res = await PostApiInviteCodesNoLimit(headers);

		if (!res.ok) {
			throw new Error(responseErrorMessage(res));
		}

		newCode = res.data.id;

		setTimeout(() => {
			newCode = null;
		}, 5000);

		setCodes((draft) => [res.data, ...draft]);
	};

	const loadMore = () => {
		page++;
	};

	const deleteHandler = (id: number) => {
		setCodes((draft) => draft.filter((i: InviteCodeDto) => i.id !== id));
	};

	return (
		<>
			<button type="button" class="btn btn-primary btn-block" onClick={createCode}>
				Issue code
			</button>

			<Loading fallback={<span class="spinner-grow spinner-grow-sm" aria-hidden="true" />}>
				<Errored
					fallback={(err) => (
						<span class="error">{String(err() instanceof Error ? (err() as Error).message : err())}</span>
					)}
				>
					<ul class="items-list">
						<For each={codes}>
							{(code) => (
								<InviteCode
									code={code}
									class={code.id === newCode && "hl"}
									actions={<DeleteButton code={code} onDelete={deleteHandler} />}
								/>
							)}
						</For>

						<Show when={noMore}>
							<li>
								<span class="ph">That's it!</span>
							</li>
						</Show>
					</ul>
				</Errored>
			</Loading>

			<Show when={!noMore}>
				<button type="button" class="btn" onClick={loadMore}>
					{isPending(() => codes.length) ? "Loading..." : "Load More"}
				</button>
			</Show>
		</>
	);
};

renderIsland("admin/invite-codes", () => <InviteCodes />, parent);
