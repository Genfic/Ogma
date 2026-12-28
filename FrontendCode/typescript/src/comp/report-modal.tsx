import { Report } from "@g/ctconfig";
import { PostApiReports as postReport } from "@g/paths-public";
import type { ReportableContentType } from "@g/types-public";
import { component } from "@h/web-components";
import { type ComponentType, noShadowDOM } from "@solidjs/element";
import { createSignal, onSettled } from "solid-js";
import { Dialog, type DialogApi } from "./common/_dialog";

export type ReportModalElement = HTMLElement & {
	createNew: (id: number | string, type: ReportableContentType) => void;
};

declare global {
	interface HTMLElementTagNameMap {
		"report-modal": ReportModalElement;
	}
}

const ReportModal: ComponentType<{
	openSelector?: string | undefined;
	csrf: string;
	itemId: number | string;
	itemType: ReportableContentType;
}> = (props, { element }) => {
	noShadowDOM();

	const rules = {
		min: Report.MinReasonLength,
		max: Report.MaxReasonLength,
	};

	const [dialogRef, setDialogRef] = createSignal<DialogApi>();
	const [reason, setReason] = createSignal("");
	const [success, setSuccess] = createSignal<boolean | null>(null);
	const [itemId, setItemId] = createSignal(() => props.itemId);
	const [itemType, setItemType] = createSignal(() => props.itemType);

	onSettled(() => {
		if (props.openSelector) {
			const el = document.querySelector(props.openSelector);
			if (el) {
				el.addEventListener("click", show);
			} else {
				console.log(`Element for selector ${props.openSelector} not found`);
			}
		} else {
			element.createNew = createNew;
		}
	});

	const show = () => {
		dialogRef()?.open();
	};

	const createNew = (id: number, type: ReportableContentType) => {
		setItemId(id);
		setItemType(type);
		dialogRef()?.open();
	};

	const validate = () => reason() && reason().length >= rules.min && reason().length <= rules.max;
	const chars = () => reason().length;

	const message = () => {
		switch (success()) {
			case true:
				return { msg: "Report delivered!", cls: "green" };
			case false:
				return { msg: "An error has occurred. Retry?", cls: "red" };
			default:
				return { msg: "Send report", cls: null };
		}
	};

	const submit = async (e: SubmitEvent) => {
		e.preventDefault();
		if (!validate()) {
			return;
		}

		const res = await postReport(
			{
				itemId: String(itemId()),
				reason: reason(),
				itemType: itemType(),
			},
			{
				RequestVerificationToken: props.csrf,
			},
		);
		setSuccess(res.ok);
	};

	return (
		<Dialog ref={setDialogRef} header={<span>Report</span>}>
			<form class="form" onSubmit={submit}>
				<div class="o-form-group">
					<label for="reason">Reason</label>

					<textarea
						name="reason"
						id="reason"
						class="o-form-control active-border"
						rows="5"
						minlength={rules.min}
						maxlength={rules.max}
						onInput={(e) => setReason(e.currentTarget.value)}
					/>

					<div class={["counter", { invalid: !validate() }]}>
						<div
							class="o-progress-bar"
							style={{ width: `${Math.min(100, 100 * (chars() / rules.max))}%` }}
						/>
						<span>
							{chars()}/{rules.max} chars
						</span>
					</div>
				</div>

				<div class="o-form-group">
					<button type="submit" class={`btn ${message().cls}`}>
						{message().msg}
					</button>
				</div>
			</form>
		</Dialog>
	);
};

component(
	"report-modal",
	{
		openSelector: undefined,
		csrf: "",
		itemId: 0,
		// Placeholder so the dev validator flags a missing `itemType` attribute
		// (the value is always supplied imperatively via `createNew`).
		// oxlint-disable-next-line typescript/no-unsafe-type-assertion
		itemType: "" as ReportableContentType,
	},
	ReportModal,
	[],
	["openSelector"],
);
