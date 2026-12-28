import { parseSVG } from "@h/dom";
import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import { createSignal, onSettled } from "solid-js";
import { type QrCodeGenerateSvgOptions, renderSVG } from "uqr";

type WidthOrHeight =
	| { width: number; height?: number }
	| { width?: number; height: number }
	| { width: number; height: number };

export type QrCodeProps = WidthOrHeight & { data: string } & QrCodeGenerateSvgOptions;

const QrCode: ComponentType<QrCodeProps> = (props) => {
	const [svg, setSvg] = createSignal("");

	const width = () => props.width ?? props.height ?? 0;
	const height = () => props.height ?? props.width ?? 0;

	onSettled(() => {
		let newSvg = renderSVG(props.data, props);

		if (props.width || props.height) {
			const svgDom = parseSVG(newSvg);
			svgDom.setAttribute("width", width().toString());
			svgDom.setAttribute("height", height().toString());
			newSvg = svgDom.outerHTML;
		}

		setSvg(newSvg);
	});

	return <div style={{ width: `${width()}px`, height: `${height()}px`, padding: "5px" }} innerHTML={svg()} />;
};

component(
	"qr-code",
	{
		width: 100,
		height: undefined,
		data: "",
		ecc: "M",
		pixelSize: 4,
	},
	QrCode,
);
