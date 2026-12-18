import { DeleteAdminApiInfractions, GetAdminApiUserInfractions } from "@g/paths-internal";
import type { GetUserInfractionsInfractionDetails } from "@g/types-internal";
import { toCurrentTimezone } from "@h/date-helpers";
import { responseErrorMessage } from "@h/error-helpers";
import { EU, iso8601 } from "@h/tinytime-templates";
import { component } from "@h/web-components";
import { noShadowDOM } from "@solidjs/element";
import { createStore, For, refresh } from "solid-js";
import { ManageInfraction, type ManageInfractionApi } from "./components/manage-infraction-component";

const date = (dt: Date) => iso8601.render(dt);
const dateEu = (dt: Date) => EU.render(toCurrentTimezone(dt));

const ManageInfractions = (props: { userId: number; csrf: string }) => {
	noShadowDOM();

	const headers = { RequestVerificationToken: props.csrf ?? "" };

	const [infractionsResource] = createStore<GetUserInfractionsInfractionDetails>(
		async () => {
			const res = await GetAdminApiUserInfractions(props.userId, headers);
			if (res.status !== 200) {
				throw new Error(responseErrorMessage(res));
			}
			return res.data;
		},
		{ userId: props.userId, infractions: [], infractionTypes: [] },
	);

	const infractions = infractionsResource;
	const userInfractions = $memo(infractions.infractions ?? []);

	const infractionPopupRef = $signal<ManageInfractionApi>();

	const removeInfraction = async (id: number) => {
		if (!window.confirm(`Are you sure you want to remove infraction #${id}?`)) {
			return;
		}

		const res = await DeleteAdminApiInfractions(id, headers);

		if (!res.ok) {
			throw new Error(responseErrorMessage(res));
		}

		await refresh(infractionsResource);
	};

	const addInfraction = () => {
		infractionPopupRef?.open();
	};

	return (
		<>
			<button type="button" class="btn btn-primary" onClick={addInfraction}>
				Create new infraction
			</button>

			<For each={userInfractions}>
				{(infra) => {
					const isDone = infra.activeUntil < new Date() || infra.removedAt;
					return (
						<details class="infraction details">
							<summary class={isDone ? "passed" : ""}>
								<strong class={{ type: true, [infra.type.toLowerCase()]: true }}>{infra.type}</strong>{" "}
								issued <time datetime={date(infra.issueDate)}>{dateEu(infra.issueDate)}</time>, expires{" "}
								<time datetime={date(infra.activeUntil)}>{dateEu(infra.activeUntil)}</time>
							</summary>
							{infra.removedAt && (
								<div class="time">
									Removed on <time datetime={date(infra.removedAt)}>{dateEu(infra.removedAt)}</time>{" "}
									by
									{infra.removedBy}
								</div>
							)}
							<div class="reason">
								<b>Reason:</b> {infra.reason}
							</div>
							{!infra.removedAt && (
								<>
									<br />
									<button type="button" class="btn" onClick={() => removeInfraction(infra.id)}>
										Remove
									</button>
								</>
							)}
						</details>
					);
				}}
			</For>

			<ManageInfraction
				ref={$set(infractionPopupRef)}
				csrf={props.csrf}
				types={infractions?.infractionTypes ?? []}
				userId={props.userId}
				onSuccess={() => void refresh(infractionsResource)}
			/>
		</>
	);
};

component("manage-infractions", { userId: 0, csrf: "" }, ManageInfractions);
