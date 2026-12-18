import {
	DeleteApiNotificationsAll as deleteAllNotifications,
	DeleteApiNotifications as deleteNotification,
	GetApiNotifications as getNotifications,
} from "@g/paths-public";
import { toCurrentTimezone } from "@h/date-helpers";
import { $id } from "@h/dom";
import { long } from "@h/tinytime-templates";
import { renderIsland } from "@h/web-components";
import LucideTrash2 from "icon:lucide:trash-2";
import { createStore, Errored, For, Loading, refresh } from "solid-js";

const parent = $id("notifications");

const Notifications = () => {
	const [notifications, setNotifications] = createStore(async () => {
		const res = await getNotifications();
		if (!res.ok) {
			throw new Error(res.statusText);
		}
		return res.data;
	}, []);
	const csrf = parent.dataset.csrf ?? "";

	const deleteNotif = async (id: number) => {
		const res = await deleteNotification(id, {
			RequestVerificationToken: csrf,
		});
		if (!res.ok) {
			return;
		}
		await refresh(notifications);
	};

	const deleteAll = async () => {
		const res = await deleteAllNotifications({
			RequestVerificationToken: csrf,
		});
		if (!res.ok) {
			return;
		}
		setNotifications(() => []);
	};

	return (
		<Loading fallback={<span class="loading">Loading...</span>}>
			<Errored
				fallback={(err) => (
					<span class="error">{String(err() instanceof Error ? (err() as Error).message : err())}</span>
				)}
			>
				{(notifications.length ?? 0) <= 0 ? (
					<h2>You're all set! The inbox is empty.</h2>
				) : (
					<button type="button" class="btn btn-primary" onClick={deleteAll}>
						<LucideTrash2 />
						Clear all
					</button>
				)}
				<For each={notifications}>
					{(notif) => (
						<div class="notification active-border">
							<a class="link" href={notif.url}>
								{notif.message}
							</a>
							<span class="body">{notif.body}</span>
							<span class="time">{long.render(toCurrentTimezone(new Date(notif.dateTime)))}</span>
							<div class="actions">
								<button type="button" class="action-btn" onClick={() => deleteNotif(notif.id)}>
									<LucideTrash2 />
								</button>
							</div>
						</div>
					)}
				</For>
			</Errored>
		</Loading>
	);
};

renderIsland("notifications", () => <Notifications />, parent);
