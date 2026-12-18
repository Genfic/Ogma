import { $query } from "@h/dom";
import { renderIsland } from "@h/web-components";
import LucideTrash2 from "icon:lucide:trash-2";

const table = $query("table.credits-table > tbody");
const addBtn = $query<HTMLButtonElement>("button.add-row");

const reindexRows = () => {
	const rows = table.querySelectorAll("tr");
	for (let i = 0; i < rows.length; i++) {
		const inputs = rows[i].querySelectorAll("input");
		for (const input of inputs) {
			const name = input.getAttribute("name");
			if (name) {
				const newName = name.replace(/Input\.Credits\[\d+]/, `Input.Credits[${i}]`);
				input.setAttribute("name", newName);
			}
		}
	}
	index = rows.length;
};

const newRow = (idx: number, role = "", name = "", link = "") => {
	const row = document.createElement("tr");
	renderIsland(
		"credits",
		() => (
			<>
				<td>
					<input
						list="credit-roles"
						aria-labelledby="credits-role-col"
						type="text"
						name={`Input.Credits[${idx}].Role`}
						value={role}
					/>
				</td>
				<td>
					<input
						type="text"
						aria-labelledby="credits-name-col"
						name={`Input.Credits[${idx}].Name`}
						value={name}
					/>
				</td>
				<td>
					<input
						type="text"
						aria-labelledby="credits-link-col"
						name={`Input.Credits[${idx}].Link`}
						value={link}
					/>
				</td>
				<td>
					<button
						type="button"
						class="btn remove"
						onClick={() => {
							row.remove();
							reindexRows();
						}}
					>
						<LucideTrash2 />
					</button>
				</td>
			</>
		),
		row,
		(err) => (
			<td colspan={4} style={{ color: "var(--foreground-75, #333)" }}>
				⚠ This credits row crashed: {err() instanceof Error ? (err() as Error).message : String(err())}
			</td>
		),
	);
	return row;
};

let index = 0;

for (const row of table.querySelectorAll("tr")) {
	const entries = new Map(
		(["role", "name", "link"] as const).map((prop) => [
			prop,
			row.querySelector<HTMLInputElement>(`input[name$=".${prop}" i]`)?.value,
		]),
	);
	table.appendChild(newRow(index++, entries.get("role"), entries.get("name"), entries.get("link")));
	row.remove();
}

addBtn.addEventListener("click", () => {
	table.appendChild(newRow(index++));
});
