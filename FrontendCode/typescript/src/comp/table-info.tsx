import { GetAdminApiTelemetryGetTableInfo } from "@g/paths-internal";
import { require200 } from "@h/error-helpers";
import { formatBytes } from "@h/format-helpers";
import { component } from "@h/web-components";
import { orderBy } from "es-toolkit";
import { type Component, createMemo, createSignal, createStore, For } from "solid-js";
import css from "./table-info.css";

const TableInfo: Component = () => {
	const [sortBy, setSortBy] = createSignal<"size" | "name">("size");
	const [sortOrder, setSortOrder] = createSignal<"asc" | "desc">("desc");

	const [tableInfo] = createStore(async () => {
		return Object.entries(require200(await GetAdminApiTelemetryGetTableInfo())).map(([k, v]) => ({
			name: k,
			size: Number.parseInt(v, 10),
		}));
	}, []);

	// Sorting stays local: instant on click, and a refetch re-applies the current sort
	const sorted = createMemo(() => orderBy(tableInfo, [sortBy()], [sortOrder()]));

	const sort = (by: "size" | "name") => {
		setSortBy(by);
		setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
	};

	return (
		<table class="o-table">
			<thead>
				<tr>
					<th>
						<button type="button" class="sort" onClick={() => sort("name")}>
							Table {sortBy() !== "name" ? "⯁" : sortOrder() === "asc" ? "⯆" : "⯅"}
						</button>
					</th>
					<th colspan={2}>
						<button type="button" class="sort" onClick={() => sort("size")}>
							Size {sortBy() !== "size" ? "⯁" : sortOrder() === "asc" ? "⯆" : "⯅"}
						</button>
					</th>
				</tr>
			</thead>
			<tbody>
				<For
					each={sorted()}
					fallback={
						<tr>
							<td colspan={3}>Loading...</td>
						</tr>
					}
				>
					{(item) => (
						<tr>
							<td>{item.name}</td>
							<td>{item.size} B</td>
							<td>{formatBytes(item.size)}</td>
						</tr>
					)}
				</For>
			</tbody>
		</table>
	);
};

component("table-info", {}, TableInfo, css);
