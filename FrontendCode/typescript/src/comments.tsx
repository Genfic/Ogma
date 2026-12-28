import { Comment } from "@g/ctconfig";
import { GetApiCommentsThread, GetApiPowIssue, PostApiComments, PostApiCommentsThreadLock } from "@g/paths-public";
import { errorDetail, responseErrorMessage } from "@h/error-helpers";
import { minePow, type PowResult } from "@h/pow";
import { component } from "@h/web-components";
import { createVisibilityObserver } from "@solid-primitives/intersection-observer";
import { noShadowDOM } from "@solidjs/element";
import LucideCircleHelp from "icon:lucide:circle-question-mark";
import LucideMessageSquarePlus from "icon:lucide:message-square-plus";
import MdiLockOpenVariantOutline from "icon:mdi:lock-open-variant-outline";
import MdiLockOutline from "icon:mdi:lock-outline";
import { createEffect, createMemo, createSignal, createStore, Errored, Loading, Show } from "solid-js";
import { CommentList, type CommentListFunctions } from "./comments/comment-list";
import css from "./comments.css";

interface Props {
	csrf: string;
	threadId: number;
	isLoggedIn: boolean;
	isLocked: boolean;
	mdRefRoute: string;
	loginRoute: string;
	registerRoute: string;
}

const adjectives = [
	"insightful",
	"thoughtful",
	"engaging",
	"heartfelt",
	"inspiring",
	"uplifting",
	"perceptive",
	"encouraging",
	"warm",
	"witty",
	"clever",
	"eloquent",
	"sincere",
	"appreciative",
	"supportive",
	"charming",
	"reflective",
	"delightful",
	"constructive",
	"nuanced",
	"expressive",
	"resonant",
	"poetic",
	"admiring",
	"genuine",
];

const article = (adjective: string) => (["a", "e", "i", "o", "u"].includes(adjective[0].toLowerCase()) ? "an" : "a");

const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
const pre = article(adj);

const maxCommentLength = Comment.MaxBodyLength;
// const minCommentLength = Comment.MinBodyLength;

const getPow = async () => {
	const res = await GetApiPowIssue();
	if (!res.ok) {
		throw new Error(responseErrorMessage(res));
	}
	return res.data;
};

const Comments = (props: Props) => {
	noShadowDOM();

	let listRef: CommentListFunctions | undefined;

	const [body, setBody] = createSignal("");
	const [powResult, setPowResult] = createSignal<PowResult & { expiry: Date; token: string }>();

	const [threadData] = createStore(
		async () => {
			// Status check, not `ok`: the 304 member also has ok === "true" with data undefined
			const res = await GetApiCommentsThread(props.threadId);
			if (res.status !== 200) {
				throw new Error(responseErrorMessage(res));
			}
			const isStaff = res.headers.get("X-IsStaff")?.toLowerCase() === "true";
			return { ...res.data, isStaff };
		},
		{
			perPage: 10,
			isStaff: false,
			isLocked: false,
			source: "Blogpost",
		},
	);

	const [isLocked, setIsLocked] = createSignal(() => props.isLocked);

	const isStaff = createMemo(() => threadData.isStaff);

	const initialHash = window.location.hash;
	const hasCommentHash = /^#comment-[a-zA-Z0-9]+$/.test(initialHash);

	const [visibilityTrigger, setVisibilityTrigger] = createSignal<Element>();
	const visible = createVisibilityObserver(visibilityTrigger, { threshold: 0.2, initialValue: false });
	const [listVisible, setListVisible] = createSignal(hasCommentHash);
	createEffect(
		() => visible(),
		(isVisible) => {
			if (isVisible) {
				setListVisible(true);
			}
		},
	);

	const textareaFocused = async () => {
		if (powResult()) {
			return;
		}
		const pow = await getPow();
		const result = await minePow(pow.token, pow.difficulty);

		console.log("Pow result", pow, result);
		setPowResult({ ...result, expiry: pow.expiresAt, token: pow.token });
	};

	const handleEnterKey = async (e: KeyboardEvent) => {
		if (e.key === "Enter" && e.ctrlKey) {
			await send();
		}
	};

	const submit = async (e: Event) => {
		e.preventDefault();
		await send();
	};

	const [mining, setMining] = createSignal(false);
	const send = async () => {
		if (body().trim().length >= maxCommentLength) {
			return;
		}

		// Reads lag writes under Solid 2's staged writes, so the freshly mined
		// proof is carried in a local instead of being read back from the signal.
		let current = powResult();
		if (!current || current.expiry < new Date()) {
			console.log(`Pow ${current ? "expired" : "undefined"}, fetching new one`);
			const pow = await getPow();
			setMining(true);
			const result = await minePow(pow.token, pow.difficulty);
			current = { ...result, expiry: pow.expiresAt, token: pow.token };
			setPowResult(current);
		}

		const res = await PostApiComments(
			{
				body: body(),
				thread: props.threadId,
				powToken: current.token,
				powNonce: current.nonce,
				powHash: current.hash,
			},
			{ RequestVerificationToken: props.csrf },
		);

		setPowResult(undefined);
		setMining(false);

		if (!res.ok) {
			return;
		}

		setBody("");
		listRef?.submitted(res.data);
	};

	const lock = async () => {
		if (!isStaff()) {
			return false;
		}
		const res = await PostApiCommentsThreadLock({ threadId: props.threadId });
		if (!res.ok) {
			console.error(responseErrorMessage(res));
			return false;
		}
		const locked = res.ok && res.data;
		setIsLocked(locked);
		return locked;
	};

	return (
		<div class="comments-container" style={{ width: "100%", opacity: 1, margin: "auto" }}>
			<Show when={!props.isLoggedIn}>
				<div class="info">
					<a href={props.loginRoute}>Log in</a>&nbsp;or&nbsp;
					<a href={props.registerRoute}>register</a> to be able to leave comments
				</div>
			</Show>

			<Show when={props.isLoggedIn}>
				<Loading fallback={<span class="loading">Loading...</span>}>
					<Errored fallback={(err) => <span class="error">{errorDetail(err)}</span>}>
						<Show when={isLocked()}>
							<div class="info">Thread is locked.</div>
						</Show>
						<Show when={!isLocked()}>
							<form>
								<textarea
									class="comment-box active-border"
									onInput={(e) => setBody(e.target.value)}
									onFocus={textareaFocused}
									value={body()}
									onKeyUp={handleEnterKey}
									name="body"
									id="body"
									rows="3"
									aria-label="Comment"
									placeholder={`Write ${pre} ${adj} comment...`}
								/>

								<div class={["counter", { invalid: body().length >= maxCommentLength }]}>
									<div
										class="o-progress-bar"
										style={{ width: `${Math.min(100, 100 * (body().length / maxCommentLength))}%` }}
									/>
									<span>
										{body().length} / {maxCommentLength}
									</span>
								</div>

								<div class="buttons">
									<button
										type="submit"
										class={{ "comment-btn": true, "active-border": true, loading: mining() }}
										onClick={submit}
										disabled={powResult() === undefined}
									>
										<LucideMessageSquarePlus />
										Comment
									</button>
									<a
										class="help-btn active-border"
										rel="noreferrer"
										target="_blank"
										href={props.mdRefRoute}
									>
										<LucideCircleHelp />
									</a>
								</div>
							</form>
						</Show>

						<div class="buttons">
							<Show when={isStaff()}>
								<button type="button" class={["action-btn", { active: isLocked() }]} onClick={lock}>
									{isLocked() ? <MdiLockOutline /> : <MdiLockOpenVariantOutline />}
									&nbsp;
									{isLocked() ? "Unlock" : "Lock"}
								</button>
							</Show>
						</div>
					</Errored>
				</Loading>
			</Show>

			<div ref={setVisibilityTrigger}>
				<Show when={listVisible()} fallback={<p>Loading comments...</p>}>
					<CommentList ref={(f) => (listRef = f)} id={props.threadId} />
				</Show>
			</div>
		</div>
	);
};

component(
	"o-comments",
	{
		csrf: "",
		threadId: 0,
		isLoggedIn: false,
		isLocked: false,
		mdRefRoute: "",
		loginRoute: "",
		registerRoute: "",
	},
	Comments,
	css,
);
