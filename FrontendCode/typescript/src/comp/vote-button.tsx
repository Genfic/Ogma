import { DeleteApiVotes as deleteVote, GetApiVotes as getVotes, PostApiVotes as postVote } from "@g/paths-public";
import { require200 } from "@h/error-helpers";
import { log } from "@h/logger";
import { component } from "@h/web-components";
import IcRoundStar from "icon:ic:round-star";
import IcRoundStarBorder from "icon:ic:round-star-border";
import { type Component, createStore } from "solid-js";
import sharedCss from "./shared.css";
import css from "./vote-button.css";

const VoteButton: Component<{ storyId: number; csrf: string }> = (props) => {
	const [votes, setVotes] = createStore(
		async () => {
			return require200(await getVotes(props.storyId));
		},
		{ didVote: false, count: 0 },
	);

	const vote = async () => {
		const send = votes.didVote ? deleteVote : postVote;

		const result = await send(
			{ storyId: props.storyId },
			{
				RequestVerificationToken: props.csrf,
			},
		);

		if (result.ok) {
			setVotes(() => result.data);
		} else {
			log.error(`Error fetching data: ${result.statusText}`);
		}
	};

	return (
		<button
			type="button"
			class={["votes action-btn", { active: votes.didVote }]}
			onClick={vote}
			title="Give it a star!"
		>
			{votes.didVote ? <IcRoundStar /> : <IcRoundStarBorder />}
			<span class="count">{votes.count}</span>
		</button>
	);
};

component(
	"o-vote",
	{
		storyId: 0,
		csrf: "",
	},
	VoteButton,
	[sharedCss, css],
);
