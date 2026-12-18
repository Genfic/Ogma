import type { JSX } from "@solidjs/web";
import { omit } from "es-toolkit";

export type IconProps = { name: string } & JSX.SvgSVGAttributes<SVGSVGElement>;

export const Icon = (props: IconProps) => {
	const p: JSX.SvgSVGAttributes<SVGSVGElement> = {
		width: 24,
		height: 24,
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		...omit(props, ["name"]),
	};
	return (
		<svg {...p}>
			<title>{props.name}</title>
			<use href={`/spritesheet.svg#${props.name}`} />
		</svg>
	);
};
