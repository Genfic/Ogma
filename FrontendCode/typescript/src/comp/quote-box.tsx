import { GetApiQuotesRandom as getQuote } from "@g/paths-public";
import type { QuoteDto } from "@g/types-public";
import { component } from "@h/web-components";
import { makePersisted } from "@solid-primitives/storage";
import type { Empty } from "@t/utils";
import LucideClock from "icon:lucide:clock";
import LucideRefreshCw from "icon:lucide:refresh-cw";
import { type Component, createEffect, createSignal, createStore, refresh, Show, untrack } from "solid-js";
import css from "./quote-box.css";

const QuoteBox: Component<Empty> = (_) => {
	const [canFetch, setCanFetch] = createSignal(true);
	const [getQuoteFromStore, setQuoteInStore] = makePersisted(createSignal<QuoteDto | null>(null), {
		name: "quote",
		storage: localStorage,
	});

	const [quote] = createStore<QuoteDto>(
		async () => {
			// Reading the persisted quote untracked: it is a cache fallback, not a dependency —
			// a storage change must not refetch (and a derive may only read state it fetches through).
			const stored = untrack(getQuoteFromStore);

			// The rate-limit gate is untracked as well: flipping `canFetch` only re-arms the
			// refresh button's icon, it must not re-trigger the fetch itself.
			if (!untrack(canFetch)) {
				if (stored) {
					return stored;
				}
				throw new Error("Rate limited with no fallback");
			}

			const response = await getQuote();

			if (response.ok) {
				return response.data;
			}

			if (response.status === 429) {
				const nextFetchTime = Number.parseInt(response.headers.get("Retry-After") ?? "0", 10) * 1000;
				setCanFetch(false);
				window.setTimeout(() => {
					setCanFetch(true);
				}, nextFetchTime);
				if (stored) {
					return stored;
				}
				throw new Error("Rate limited with no fallback");
			}
			throw new Error(`Quote fetch error: ${response.statusText}`);
		},
		{ body: "", author: "" },
	);

	// Persist the served quote; the write happens in the effect phase, not the derive
	createEffect(
		() => ({ body: quote.body, author: quote.author }),
		(q) => {
			if (q.body) {
				setQuoteInStore(q);
			}
		},
	);

	return (
		<div id="quote" class="quote active-border">
			<button type="button" class="refresh" onClick={() => void refresh(quote)} title="Get new quote">
				{canFetch() ? <LucideRefreshCw /> : <LucideClock />}
			</button>
			<Show when={quote.body} fallback={<span>Loading the quote...</span>}>
				<>
					<em class="body">{quote.body}</em>
					<span class="author">{quote.author}</span>
				</>
			</Show>
		</div>
	);
};

component("quote-box", {}, QuoteBox, css);
