import {
	DeleteApiPasskeysDelete as deletePasskey,
	GetApiPasskeysList as listPasskeys,
	GetApiPasskeysOptions as getOptions,
	PostApiPasskeysRegister as setPasskey,
} from "@g/paths-public";
import { attempt, attemptAsync, responseErrorMessage } from "@h/error-helpers";
import { log } from "@h/logger";
import { iso8601 } from "@h/tinytime-templates";
import { component } from "@h/web-components";
import { noShadowDOM } from "@solidjs/element";
import { clsx } from "clsx";
import { type Component, createSignal, createStore, For, Loading } from "solid-js";
import css from "./setup-passkey.css";

const makeRaw = (data: ArrayBuffer): string =>
	new Uint8Array(data).toBase64({
		alphabet: "base64url",
		omitPadding: true,
	});

const SetupPasskey: Component<{ csrf: string }> = (props) => {
	noShadowDOM();

	const headers = () => ({ RequestVerificationToken: props.csrf });

	const [passkeys, setPasskeys] = createStore(async () => {
		const res = await listPasskeys();
		if (!res.ok) {
			throw new Error(responseErrorMessage(res));
		}
		return res.data;
	}, []);

	const [loading, setLoading] = createSignal(false);
	const [name, setName] = createSignal<string | null>(null);
	const [errors, setErrors] = createSignal<string[]>([]);

	const remove = async (id: string) => {
		if (!confirm("Are you sure you want to delete the passkey?")) {
			return;
		}

		const res = await deletePasskey(encodeURIComponent(id), headers());
		if (!res.ok) {
			throw new Error(responseErrorMessage(res));
		}
		setPasskeys((draft) => draft.filter((p) => p.id !== id));
	};

	const setup = async () => {
		setLoading(true);
		const res = await getOptions();

		if (!res.ok) {
			throw new Error(responseErrorMessage(res));
		}

		const optionsResult = attempt<PublicKeyCredentialCreationOptions>(() =>
			PublicKeyCredential.parseCreationOptionsFromJSON(
				// The generated type says `string`, but `typedFetch` already parses
				// `application/json` bodies: the data arrives as the options object itself.
				// oxlint-disable-next-line typescript/no-unsafe-type-assertion
				res.data as unknown as PublicKeyCredentialCreationOptionsJSON,
			),
		);

		if (!optionsResult.success) {
			log.warn(`Failed to parse options: ${optionsResult.error.message}`);
			setLoading(false);
			return;
		}

		const options = optionsResult.value;

		const credentialsResult = await attemptAsync<PublicKeyCredential>(async () => {
			const credential = await navigator.credentials.create({ publicKey: options });
			if (!(credential instanceof PublicKeyCredential)) {
				throw new Error("No credential received");
			}
			return credential;
		});

		if (!credentialsResult.success) {
			log.warn(`Failed to create credentials: ${credentialsResult.error.message}`);
			setLoading(false);
			return;
		}
		const credentials = credentialsResult.value;

		const response = credentials.response;
		if (!(response instanceof AuthenticatorAttestationResponse)) {
			log.warn("Unexpected credential response type");
			setLoading(false);
			return;
		}

		log.info(`Credentials created: ${credentials.id}, ${credentials.type}`);

		const payload = {
			id: credentials.id,
			rawId: makeRaw(credentials.rawId),
			type: credentials.type,
			response: {
				attestationObject: makeRaw(response.attestationObject),
				clientDataJSON: makeRaw(response.clientDataJSON),
			},
			clientExtensionResults: credentials.getClientExtensionResults(),
		};

		const keyRes = await setPasskey(
			{
				credentials: JSON.stringify(payload),
				name: name(),
			},
			headers(),
		);

		if (keyRes.status === 400) {
			setErrors(Array.isArray(keyRes.data) ? keyRes.data : [keyRes.data]);
			console.error(errors());
			return;
		}

		if (!keyRes.ok) {
			return;
		}

		const newKey = keyRes.data;
		setPasskeys((draft) => [...draft, newKey]);

		setLoading(false);
	};

	return (
		<>
			<h3>Existing passkeys</h3>
			<br />
			<Loading fallback={<p>Loading passkeys...</p>}>
				<table class="o-table">
					<thead>
						<tr>
							<td>Name</td>
							<td>Created At</td>
						</tr>
					</thead>
					<tbody>
						<For each={passkeys}>
							{(key) => (
								<tr>
									<td>{key.name ?? "[unnamed]"}</td>
									<td>
										<time datetime={key.creationDate.toISOString()}>
											{iso8601.render(key.creationDate)}
										</time>
									</td>
									<td>
										<button title={key.id} type="button" class="btn" onClick={() => remove(key.id)}>
											Delete
										</button>
									</td>
								</tr>
							)}
						</For>
					</tbody>
				</table>
			</Loading>

			<br />
			<hr />

			<h3>Add passkey</h3>
			<form class="form">
				<div class="o-form-group">
					<label for="passkey-name">Name (optional)</label>
					<input
						id="passkey-name"
						type="text"
						onChange={({ currentTarget }) => setName(currentTarget.value)}
					/>
				</div>

				<button class={clsx(["btn", "wide", loading() && "loading"])} type="button" onClick={setup}>
					Add Passkey
				</button>
			</form>
		</>
	);
};

component("setup-passkey", { csrf: "" }, SetupPasskey, css);
