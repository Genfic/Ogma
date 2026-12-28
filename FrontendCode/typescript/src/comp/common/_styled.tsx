import type { JSX } from "@solidjs/web";
import type { ComponentOptions, FunctionComponent } from "component-register";
import { onSettled } from "solid-js";

/**
 * A higher-order component function that wraps a given component and injects scoped CSS styles
 * into its rendering context. The injected CSS is appended to the component's shadow DOM or
 * render root during the component's mount lifecycle.
 *
 * @template TProps The type of the component's props.
 * @param {FunctionComponent<TProps>} component The component to wrap and style.
 * @param {string} css The CSS styles to be applied to the wrapped component.
 * @returns {FunctionComponent<TProps>} A new component type with the specified styles applied.
 */
export const Styled = <TProps extends object>(
	component: FunctionComponent<TProps>,
	css: string | string[],
): FunctionComponent<TProps> => {
	return (props: TProps, options: ComponentOptions) => {
		onSettled(() => {
			const styleEl = document.createElement("style");
			styleEl.textContent = Array.isArray(css) ? css.join("\n") : css;

			const element = options.element;
			if (!(element instanceof Element)) {
				throw new Error("[styled] options.element is not an Element");
			}

			const root = "renderRoot" in element ? element.renderRoot : null;
			if (root instanceof Node && root !== element) {
				root.appendChild(styleEl);
			} else {
				element.appendChild(styleEl);
			}
		});

		return component(props, options);
	};
};

export const StyledElement = <TProps extends object>(
	Component: (props: TProps) => JSX.Element,
	css: string | string[],
) => {
	const styles = Array.isArray(css) ? css.join("\n") : css;

	return (props: TProps) => (
		<>
			<style>{styles}</style>
			<Component {...props} />
		</>
	);
};
