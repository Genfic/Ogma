import { addToDate } from "@angius/tinytime/addtoDate";
import { EU, iso8601 } from "@h/tinytime-templates";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import { createSignal, onSettled } from "solid-js";
import css from "./clock.css";

const Clock: ComponentType<{ date: string }> = (props) => {
	const [date, setDate] = createSignal(() => new Date(props.date));

	onSettled(() => {
		// Set up the timer
		const interval = setInterval(() => {
			setDate((d) => addToDate(d, { seconds: 1 }));
		}, 1000);

		return () => clearInterval(interval);
	});

	return (
		<time class="timer" datetime={iso8601.render(date())} title="Server time">
			{EU.render(date())}
		</time>
	);
};

component(
	"o-clock",
	{
		date: "",
	},
	Clock,
	css,
);
