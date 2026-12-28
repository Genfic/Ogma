import { errorDetail } from "@h/error-helpers";
import type { JSX } from "@solidjs/web";
import { Errored, Loading, type ParentComponent } from "solid-js";

type Props = {
	/** Shown while the island's data is pending; defaults to a text span. */
	loading?: JSX.Element;
};

/**
 * The standard data-island boundary: async computes hide behind the loading
 * fallback, errors render as an inline message.
 */
export const DataBoundary: ParentComponent<Props> = (props) => (
	<Loading fallback={props.loading ?? <span class="loading">Loading...</span>}>
		<Errored fallback={(err) => <span class="error">{errorDetail(err)}</span>}>{props.children}</Errored>
	</Loading>
);
