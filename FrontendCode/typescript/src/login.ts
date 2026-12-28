import { GetApiPasskeysRequestOptions, GetApiSignin as getSignInData, PostApiPasskeysSignin } from "@g/paths-public";
import { $id } from "@h/dom";

const avatar = $id<HTMLImageElement>("user-avatar");
const title = $id("user-title");
const name = $id<HTMLInputElement>("Input_Name");
const passkeyButton = $id<HTMLButtonElement>("passkey-login");

name.addEventListener("focusout", async () => {
	const res = await getSignInData(name.value);
	if (!res.ok) {
		return;
	}

	avatar.src = res.data.avatar;
	title.innerText = res.data.title ?? "";
});

passkeyButton.addEventListener("click", async () => {
	try {
		const res = await GetApiPasskeysRequestOptions(name.value);
		if (!res.ok) {
			return;
		}

		// The generated type says `string`, but `typedFetch` already parses
		// `application/json` bodies: the data arrives as the options object itself.
		const options = PublicKeyCredential.parseRequestOptionsFromJSON(
			// oxlint-disable-next-line typescript/no-unsafe-type-assertion
			res.data as unknown as PublicKeyCredentialRequestOptionsJSON,
		);

		const assertion = await navigator.credentials.get({ publicKey: options });
		if (!(assertion instanceof PublicKeyCredential)) {
			console.error("No assertion received");
			return;
		}

		const json = JSON.stringify(assertion.toJSON());

		const loginRes = await PostApiPasskeysSignin({ credentials: json });

		if (loginRes.ok) {
			window.location.href = "/";
		}
	} catch (e) {
		console.error("Passkey login failed", e);
	}
});
