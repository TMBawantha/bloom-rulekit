# Verification record

## Checked locally

A fresh checkout at `e53df5a` lacks both web assets. With the separate prototype supplied, the [quickstart](../README.md) served the root page and app.js on loopback with HTTP 200 and byte-for-byte matches. The script passed Node syntax checking. These checks do not exercise browser behavior.

Prototype SHA-256 identifiers

- app.js `6e1c16871242b9033fc6264ba2455d3586a7f2c1d47014d2c39ac86410de8f0f`
- index.html `ca3c2477d29c95fc5f4b37e7d84a5d1b26937686e820b82d662f904cf4e72e20`

## Reported manual browser checks

The frontend team reported preview and apply for all five samples at 1265 × 715. They also clicked Undo. The captures predate final wording edits, so these results describe an earlier prototype run. No automated browser suite ran.

| Sample | Reported result |
| --- | --- |
| Dinner | Rs 4,500 split with the balances below |
| Vehicle seats | 3 of 3 and 2 of 2 occupied |
| Teams | Groups of 3 and 2 |
| Party checklist | 0 of 3 complete |
| Voting | 3 options |

A separate 375 × 844 report covered reload, Undo, exclusions, payer credit and mixed-language input. Repeat these checks after integration using the same host and port for reload.

The prototype suggests one plan using keywords in the title and items. Try `split`, `වියදම්` and `salli` separately for expenses. This tests keyword matching only. There is no multiuser sync or connected model in this snapshot.

## Reproduce the balances

Open a fresh Dinner sample. Nila pays Rs 3,600 for rice shared by five. Ravi pays Rs 900 for juice shared by everyone except Asha. Each rice share is Rs 720 and each juice share is Rs 225. Positive balances are owed to the payer.

| Nila | Ravi | මල් | Dev | Asha |
| ---: | ---: | ---: | ---: | ---: |
| +2655 | −45 | −945 | −945 | −720 |

The arithmetic sums to zero. Keep the separate three-person expectation (+1950, −750, −1200) out of this sample. Its original input still needs confirmation.

## Pending integrated checks

- Preview and apply each [example](architecture.md) with matching inputs. Reload on the same origin and compare lists and results.
- Try broken JSON, an unknown type and an extra field. Confirm the active plan stays unchanged.
- Once revisions exist, preview in two tabs, apply in one and reject the stale second apply. Undo and retry the old proposal. Check that no partial edits survive.
- Compare equivalent requests such as “වියදම් බෙදමු”, “wiyadam bedamu” and “split expenses”. Record manual selection and planner output separately.
- Benchmark 1,000 registered rules in the runtime, separately from the UI input limit. Record runtime build, hardware, fixture, warmup, trial count, median and p95 elapsed time. No measurements yet.

No Blood execution, Ollama integration or independent browser retest is claimed here.
