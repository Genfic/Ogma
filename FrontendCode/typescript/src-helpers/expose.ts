import { createEffect } from "solid-js";

export const expose = (obj: Record<string, () => unknown>) => {
	if (!import.meta.env.DEV) {
		return;
	}

	createEffect(
		() => Object.entries(obj).map(([key, value]) => [key, value()] as const),
		(entries) => {
			const snapshot: Record<string, unknown> = {};
			for (const [key, value] of entries) {
				snapshot[key] = value;
			}
			console.log(snapshot);
		},
	);
};
