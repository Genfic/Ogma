// oxlint-disable import/no-unassigned-import
import "solid-js";
import "solid-labels";
import { Prettify } from "@t/utils";
import { IconProps } from "../src/comp/common/Icon";
import { QrCodeProps } from "../src/comp/qr-code";

type PropPrefixed<T> = { [K in keyof Prettify<T> as K extends string ? `prop:${K}` : never]: T[K] };

declare module "@solidjs/web" {
	namespace JSX {
		interface IntrinsicElements {
			"o-icon": PropPrefixed<IconProps>;
			"qr-code": PropPrefixed<QrCodeProps>;
		}
	}
}
