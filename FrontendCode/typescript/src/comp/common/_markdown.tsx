import { renderMarkdown } from "@h/markdown";
import type { Component } from "solid-js";

export const Markdown: Component<{ text: string; class?: string }> = (props) => (
	<div class={["markdown", "md", props.class]} innerHTML={renderMarkdown(props.text)} />
);
