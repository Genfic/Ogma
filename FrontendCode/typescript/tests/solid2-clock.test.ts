import { describe, expect, test } from "bun:test";
// Spike test for the Solid 2 migration: runs the *built* bundle so the
// @solidjs/compiler pipeline is exercised end to end.
// oxlint-disable-next-line import/no-unassigned-import
import "../../../Ogma3/wwwroot/js/comp/clock.js";

describe("o-clock", () => {
	test("renders a time element and advances with the timer", async () => {
		// The EU format renders minute precision, so pick a date that crosses a
		// minute boundary within the wait window (11:59:58 -> 12:00)
		const el = document.createElement("o-clock");
		el.setAttribute("date", "2026-12-18T11:59:58Z");
		document.body.appendChild(el);

		// Let the custom element upgrade and the reactive queue flush
		await new Promise((resolve) => setTimeout(resolve, 0));

		const root = el.shadowRoot ?? el;
		const time = root.querySelector("time.timer");
		expect(time).not.toBeNull();
		expect(time?.textContent).toBe("18.12.2026 11:59");

		await new Promise((resolve) => setTimeout(resolve, 2500));

		expect(time?.textContent).toBe("18.12.2026 12:00");
	});
});
