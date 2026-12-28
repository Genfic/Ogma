import { GetApiChaptersRead } from "@g/paths-public";
import type { Accessor } from "solid-js";
import { createRoot, createSignal, onSettled } from "solid-js";

/**
 * Module-level singleton on purpose: every chapter element of a story reads
 * the same set. The signal lives in a detached root so it survives any single
 * element's disposal; the fetch runs once, on first use.
 */
const [getChaptersRead, setChaptersRead] = createRoot(() => createSignal<Set<number>>(new Set()));

let storyId = 0;
let fetched = false;

export const useChaptersRead = (id: Accessor<number>) => {
	onSettled(() => {
		storyId = id();
		if (fetched) {
			return;
		}
		fetched = true;
		void (async () => {
			const res = await GetApiChaptersRead(storyId);
			setChaptersRead(res.ok ? new Set(res.data) : new Set<number>());
		})();
	});
	return [getChaptersRead, setChaptersRead] as const;
};
