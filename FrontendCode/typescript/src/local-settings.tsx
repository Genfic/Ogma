import { $id } from "@h/dom";
import { renderIsland } from "@h/web-components";
import { makePersisted } from "@solid-primitives/storage";
import { createSignal } from "solid-js";

const LocalSettings = () => {
	const [getCollapseDeleted, setCollapseDeleted] = makePersisted(createSignal(false), {
		name: "collapse-deleted",
		storage: localStorage,
	});

	const toggleCollapseDeleted = () => {
		setCollapseDeleted(!getCollapseDeleted());
	};

	return (
		<>
			<dt>Collapse deleted comments</dt>
			<dd>
				<button type="button" onClick={toggleCollapseDeleted} class={{ on: getCollapseDeleted() ?? false }}>
					{getCollapseDeleted() ? "on" : "off"}
				</button>
			</dd>
		</>
	);
};

renderIsland("local-settings", () => <LocalSettings />, $id("local-settings"));
