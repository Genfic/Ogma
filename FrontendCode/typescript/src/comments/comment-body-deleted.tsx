import { formatLocalDate } from "@h/date-helpers";

export const DeletedCommentBody = (props: { creationDate: Date; deletedBy: string | null }) => {
	return (
		<div class="main">
			<div class="header">
				<time datetime={props.creationDate.toISOString()} class="time">
					{formatLocalDate(props.creationDate)}
				</time>
				<p class="sm-line" />
				<span>Comment deleted by {props.deletedBy?.toLowerCase()}.</span>
			</div>
		</div>
	);
};
