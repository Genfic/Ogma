import { DeleteApiUsersBlock as unblockUser, PostApiUsersBlock as blockUser } from "@g/paths-public";
import { responseErrorMessage } from "@h/error-helpers";
import { log } from "@h/logger";
import { component } from "@h/web-components";
import IcRoundBlock from "icon:ic:round-block";
import { Component, createSignal } from "solid-js";
import css from "./block-user.css";

const BlockUser: Component<{ userName: string; csrf: string; isBlocked: boolean }> = (props) => {
	// noShadowDOM();

	let [isBlocked, setIsBlocked] = createSignal(() => props.isBlocked);

	const block = async () => {
		const send = isBlocked() ? unblockUser : blockUser;

		const res = await send(
			{
				name: props.userName,
			},
			{
				RequestVerificationToken: props.csrf,
			},
		);

		if (res.ok) {
			setIsBlocked(res.data);
		} else {
			log.warn(responseErrorMessage(res));
		}
	};

	return (
		<button class="block-btn" type="button" onClick={block}>
			<IcRoundBlock />
			{isBlocked() ? "Unblock" : "Block"}
		</button>
	);
};

component(
	"o-block",
	{
		userName: "",
		csrf: "",
		isBlocked: false,
	},
	BlockUser,
	css,
);
