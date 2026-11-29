import { GetApiNotificationsCount as countNotifications } from "@g/paths-public";

const button = document.getElementById("notifications-button");
const badge = document.getElementById("notifications-count");

console.log(button, badge);

if (button && badge) {
	const res = await countNotifications();
	console.log(res.status, res.statusText, res.data);
	const count = res.ok ? (res.data ?? 0) : -1;

	badge.textContent = count <= 99 ? count.toString() : "99+";
	badge.setAttribute("data-count", count.toString());

	button.title = count > 0 ? `${count} notifications` : "Notifications";
} else {
	console.error("Notifications button or badge not found");
}
