import { component } from "@h/web-components";
import type { ComponentType } from "@solidjs/element";
import type { Empty } from "@t/utils";
import LucideEye from "icon:lucide:eye";
import LucideEyeClosed from "icon:lucide:eye-closed";
import { createSignal } from "solid-js";
import css from "./password-input.css";
import sharedCss from "./shared.css";

const PasswordInput: ComponentType<Empty> = (_, { element }) => {
	if (!(element instanceof Element)) {
		throw new Error("Not an element?");
	}

	const input = element.previousElementSibling;
	if (!(input instanceof HTMLInputElement)) {
		throw new Error("The password toggle must directly follow an <input> element");
	}

	const [showPassword, setShowPassword] = createSignal(false);

	const toggle = () => {
		const next = !showPassword();
		setShowPassword(next);
		input.type = next ? "text" : "password";
	};

	return (
		<button type="button" class="action-btn show-password" onClick={toggle}>
			{showPassword() ? <LucideEye /> : <LucideEyeClosed />}
		</button>
	);
};

component("o-password-toggle", {}, PasswordInput, [sharedCss, css]);
