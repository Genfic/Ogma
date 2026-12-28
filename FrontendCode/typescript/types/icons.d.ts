declare module "icon:*" {
	import type { JSX } from "@solidjs/web";
	import type { Component } from "solid-js";

	const Icon: Component<JSX.SvgSVGAttributes<SVGSVGElement>>;
	export default Icon;
}
