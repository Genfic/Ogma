import { DeleteAdminApiCache, GetAdminApiCache } from "@g/paths-internal";
import { responseErrorMessage } from "@h/error-helpers";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import { createMemo, createSignal, Match, refresh, Switch } from "solid-js";
import css from "./cache-info.css";

const CacheInfo: ComponentType<{ csrf: string }> = (props) => {
	const [primed, setPrimed] = createSignal(false);

	const cacheCount = createMemo(async () => {
		const res = await GetAdminApiCache();

		if (!res.ok) {
			console.warn(responseErrorMessage(res));
			return Number.NaN;
		}

		return res.data;
	});

	let timer: ReturnType<typeof setTimeout>;
	const mouseLeft = () => {
		timer = setTimeout(() => setPrimed(false), 500);
	};
	const mouseEntered = () => {
		clearTimeout(timer);
	};

	const purge = async () => {
		if (confirm("Are you sure?")) {
			const res = await DeleteAdminApiCache({ RequestVerificationToken: props.csrf });
			if (res.ok) {
				await refresh(cacheCount);
			} else {
				console.error("Failed to purge cache:", res);
			}
		} else {
			setPrimed(false);
		}
	};

	// The JSX template
	return (
		<div class="cache">
			<span class="count">
				<strong>{cacheCount()}</strong> elements in the cache
			</span>
			<Switch>
				<Match when={primed()}>
					<button
						type="button"
						class="purge"
						onClick={purge}
						onMouseLeave={mouseLeft}
						onMouseEnter={mouseEntered}
					>
						Purge
					</button>
				</Match>
				<Match when={!primed()}>
					<button type="button" class="prime" onClick={() => setPrimed(true)}>
						Prime
					</button>
				</Match>
			</Switch>
		</div>
	);
};

component("cache-info", { csrf: "" }, CacheInfo, css);
