import { describe, test } from "bun:test";
// Client + development conditions come from the `bun test` invocation flags
// (browser, development) — the diagnostics channels only exist in the dev runtime.
import { captureArtifact, expectDiagnostic, expectNoDiagnostics } from "@solidjs/diagnostics";
import { createEffect, createMemo, createSignal } from "solid-js";

describe("@solidjs/diagnostics smoke", () => {
	test("a clean reactive scenario produces an empty artifact", async () => {
		const { artifact } = await captureArtifact(() => {
			const [count, setCount] = createSignal(0);
			const double = createMemo(() => count() * 2);
			// Drive the scenario from the apply phase, where writes are legal.
			createEffect(
				() => double(),
				(value) => {
					if (value === 0) {
						setCount(2);
					}
				},
			);
			return double;
		});

		expectNoDiagnostics(artifact);
	});

	test("expectDiagnostic finds [REACTIVE_WRITE_IN_OWNED_SCOPE] on an illegal write", async () => {
		const { artifact } = await captureArtifact(
			() => {
				const [count, setCount] = createSignal(0);
				// ILLEGAL under Solid 2: writing to a signal from a pure computation.
				// oxlint-disable-next-line solid/no-write-in-pure-computation
				const memo = createMemo(() => {
					const value = count();
					// oxlint-disable-next-line solid/no-write-in-pure-computation
					setCount(value + 1);
					return value;
				});
				return memo;
			},
			{ attribution: false },
		);

		expectDiagnostic(artifact, "REACTIVE_WRITE_IN_OWNED_SCOPE");
	});
});
