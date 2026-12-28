import { clamp, normalize } from "@h/math-helpers";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import type { Empty } from "@t/utils";
import { createSignal, onSettled } from "solid-js";
import css from "./read-progress.css";

const ReadProgress: ComponentType<Empty> = (_, { element }) => {
	const [progress, setProgress] = createSignal(0);
	const [ticking, setTicking] = createSignal(false);
	const [read, setRead] = createSignal(false);

	const updateProgress = () => {
		const parent = element.parentElement;
		const elBottom = parent.getBoundingClientRect().bottom;
		const percent = elBottom - window.innerHeight;
		const containerHeight = parent.offsetTop + parent.offsetHeight;
		const maxHeight = Math.max(containerHeight - window.innerHeight, 0);

		// Reads lag writes under Solid 2's staged writes: compare the local, not the signal.
		const next = 1 - clamp(normalize(percent, 0, maxHeight));
		setProgress(next);

		if (next >= 1 && !read()) {
			setRead(true);
			element.dispatchEvent(new CustomEvent("read"));
		}
	};

	const handleScroll = () => {
		if (!ticking()) {
			window.requestAnimationFrame(() => {
				updateProgress();
				setTicking(false);
			});
			setTicking(true);
		}
	};

	const handleResize = () => updateProgress();

	onSettled(() => {
		document.addEventListener("scroll", handleScroll);
		window.addEventListener("resize", handleResize);
		updateProgress();
		return () => {
			document.removeEventListener("scroll", handleScroll);
			window.removeEventListener("resize", handleResize);
		};
	});

	return <div class="bar" style={{ width: `${progress() * 100}%` }} />;
};

component("o-read-progress", {}, ReadProgress, css);
