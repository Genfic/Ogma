import { GetApiInviteCodes, PostApiInviteCodes } from "@g/paths-public";
import type { InviteCodeDto } from "@g/types-public";
import { $id } from "@h/dom";
import { responseErrorMessage } from "@h/error-helpers";
import { renderIsland } from "@h/web-components";
import { createStore, Errored, For, Loading } from "solid-js";
import { InviteCode } from "../comp/common/_invite-code";

const parent = $id("invite-codes-app");

const csrf = parent.dataset.csrf ?? "";
const max = Number.parseInt(parent.dataset.max ?? "0", 10);

const InviteCodes = () => {
	const [codes, setCodes] = createStore<InviteCodeDto[]>(async () => {
		const res = await GetApiInviteCodes();
		if (res.status !== 200) {
			throw new Error(res.statusText);
		}
		return res.data;
	}, []);

	const createCode = async () => {
		const res = await PostApiInviteCodes({ RequestVerificationToken: csrf });

		if (res.ok) {
			setCodes((draft) => [res.data, ...draft]);
		} else {
			console.error(responseErrorMessage(res));
		}
	};

	return (
		<>
			<button type="button" class="btn btn-primary btn-block" onClick={createCode}>
				Issue code ({codes.length}/{max})
			</button>

			<Loading fallback={<span class="spinner-grow spinner-grow-sm" aria-hidden="true" />}>
				<Errored
					fallback={(err) => (
						<span class="error">{String(err() instanceof Error ? (err() as Error).message : err())}</span>
					)}
				>
					<ul class="items-list">
						<For each={codes}>{(code) => <InviteCode code={code} />}</For>
					</ul>
				</Errored>
			</Loading>
		</>
	);
};

renderIsland("account/invite-codes", () => <InviteCodes />, parent);
