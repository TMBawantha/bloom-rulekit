# Verification record

## Checked locally

Blood 0.0.26 passed type checking and six VM tests covering the dinner balances, rounding and exclusions, seat overflow, team rotation, tasks and voting. JavaScript syntax passed. The WebAssembly build passed with Clang and wasm-ld 18.1.8. Run `node tests/web-smoke.cjs` after building. It runs the actual module through the frontend adapter with simulated document and storage objects, checks all five previews and applies, then verifies a vote survives a new participant, reordered options and reload. Matching relies on unchanged names and labels. Browser smoke covered all five samples, checklist and vote changes, roster propagation, vote preservation, unlink, second-tab lock and Undo. Timing results remain pending.

## Reported manual browser checks

Before the Blood migration, the frontend team reported preview and apply for all five samples at 1265 × 715. They also clicked Undo. The captures predate final wording edits, so these results describe an earlier prototype run. No automated browser suite ran.

| Sample | Reported result |
| --- | --- |
| Dinner | Rs 4,500 split with the balances below |
| Vehicle seats | 3 of 3 and 2 of 2 occupied |
| Teams | Groups of 3 and 2 |
| Party checklist | 0 of 3 complete |
| Voting | 3 options |

A separate 375 × 844 report covered reload, Undo, exclusions, payer credit and mixed-language input. Repeat these checks after integration using the same host and port for reload.

The prototype suggests one plan using keywords in the title and items. Try `split`, `bill` and `expense` separately for expenses. This tests keyword matching only. There is no multiuser sync or connected model in this snapshot.

## Reproduce the balances

Open a fresh Dinner sample. Nila pays Rs 3,600 for rice shared by five. Ravi pays Rs 900 for juice shared by everyone except Asha. Each rice share is Rs 720 and each juice share is Rs 225. Positive balances are owed to the payer.

| Nila | Ravi | Mal | Dev | Asha |
| ---: | ---: | ---: | ---: | ---: |
| +2655 | −45 | −945 | −945 | −720 |

The arithmetic sums to zero. Keep the separate three-person expectation (+1950, −750, −1200) out of this sample. Its original input still needs confirmation.

## Pending integrated checks

- Preview and apply each [example](architecture.md) with matching inputs. Reload on the same origin and compare lists and results.
- Try broken JSON, an unknown type and an extra field. Confirm the active plan stays unchanged.
- Once revisions exist, preview in two tabs, apply in one and reject the stale second apply. Undo and retry the old proposal. Check that no partial edits survive.
- Check English suggestions for “split expenses” and “dinner bill”. Record manual selection and planner output separately.
- Benchmark 1,000 registered rules in the runtime, separately from the UI input limit. Record runtime build, hardware, fixture, warmup, trial count, median and p95 elapsed time. No measurements yet.

No browser execution of Blood, Ollama integration or independent browser retest is claimed here.

The Node smoke check simulates a competing storage update without Web Locks. Undo must load the newer canvas, ignore the old button and restore the previous vote exactly once on a fresh click.

Seat validation checks vehicle names separately from capacities. Entering `Van 3` and `Van 5` on separate lines must leave the preview closed and saved state unchanged. Use distinct names such as `Blue Van 3` and `Red Van 5`.

The Blood expense evaluator checks every row before writing balances. Each exclusion flag must be 0 (included) or 1 (excluded), with at least one person included per row. Invalid expenses return -1 and leave the previous balances intact, even when a later row fails.

All five plans preserve the output buffer when evaluation returns -1. The regression reuses a populated buffer across invalid seat, team, checklist, vote and unknown plan inputs, then checks that a valid vote replaces the old totals.

The Wasm smoke test removes a selected voting option. Apply stays blocked until confirmation, and backing out resets consent on the next preview. After confirming replacement, Undo must restore the full voting snapshot across reload.

The Node smoke test simulates two tabs with separate Wasm instances and shared storage. When one tab votes while the other has a preview open, Apply must close the stale preview, report the conflict and load the winning snapshot without adding an Undo entry. No storage event is delivered in this test.

The Node smoke test simulates full local storage during Apply and Undo. Each failed write must report the error and restore the entire saved snapshot, including revision and history. Retrying each operation after storage recovers must change history exactly once.

### Unreadable local plans (#1, #5)

The Node smoke test covers truncated JSON, an invalid canvas list, malformed voting history and expense snapshots in both active and Undo slots. Expense source must contain three strings. Parsed names and item lines must match the snapshot in order, including amounts in cents. Blank lines and surrounding whitespace are allowed.

Startup must explain unreadable data and disable canvas selection. A competing invalid save must restore the last readable state. Both paths must leave stored bytes untouched. Saving can resume after storage is repaired.

### Stale choices (#6)

After another tab changes the plan and Undo refreshes it, invoking the old vote handler must leave storage and the refreshed plan unchanged.
