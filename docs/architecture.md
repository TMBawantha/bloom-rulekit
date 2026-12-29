# How a plan reaches the canvas

## Browser prototype

The canvas holds a title, people and items. The user can choose a plan manually or paste JSON into **Preview planner JSON** and select **Preview proposal**. The JavaScript handler parses the text and checks the resulting object for exactly one key. The type selects a built-in rule. The proposal cannot supply the canvas or executable code.

| Proposal | Example items, one per line |
| --- | --- |
| `{"type":"expenses"}` | Rice 3600, Juice 900 |
| `{"type":"seats"}` | Van 3, Car 2 |
| `{"type":"teams"}` | Green, Orange |
| `{"type":"checklist"}` | Cake, Playlist |
| `{"type":"vote"}` | Park, Beach |

Use distinct names and distinct item lines, up to 100 each. Seats require positive integers. Expenses accept positive amounts with up to two decimal places. For example, `{"type":"vote","apply":true}` fails the key check. Review builds a draft. Apply stores the result and up to 30 previous applied states under `bloom.web.1` in localStorage.

Storage is origin-specific and accessible to scripts on that origin. Avoid sensitive data and simultaneous edits in multiple tabs. A changed-input warning does not guarantee conflict protection.

## Blood boundary

The browser loads plans.wasm before rendering. JavaScript handles forms, storage and display. The Blood evaluate export consumes signed 64-bit integers for plan ID, people count and row count plus input and output slices. Plan IDs follow the table from zero. Expenses use cents, payer index and one exclusion flag per person per row. Seats use capacities, teams need no extra data, tasks use completion bits and votes use option indices with -1 for abstentions.

Outputs are balances, vehicle indices (-1 waiting), team indices, task owners or vote counts respectively. The return value is the expense total, completed count or zero on other successes. Negative means rejection. There is no JavaScript calculation fallback.

## Proposed design

An optional local Ollama planner would only suggest JSON. Keep the manual route available offline. Never grant model output permission to execute commands or write state. Validate meaning and permissions independently of the schema.

A possible future proposal is `{"v":1,"base":17,"rules":["expenses","checklist"]}`. The current preview rejects this format. Capture canvas and revision outside the planner. Require a supported version and one to five unique allowed rule IDs. Reject conflicts and stale revisions, preview the result, then compare the revision again within an atomic save. Advance the revision on Undo to prevent replay.

## Design references

These are research pointers, not installed dependencies or security guarantees.

- [Blood baseline](https://github.com/anomalyco/blood/tree/v0.0.26), [finite models](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/verify/README.md) and [transactions](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/sql/README.md). Treat the pre-alpha runtime and its TLS implementation as unreviewed here.
- [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs) for schema constraints.
- [CEL](https://cel.dev/overview/cel-overview), [Excel recalculation](https://learn.microsoft.com/en-us/office/client-developer/excel/excel-recalculation) and [JSON Forms](https://jsonforms.io/examples/gen-uischema) for expressions, dependency ordering and generated controls.
- [SQLite](https://www.sqlite.org/whentouse.html) for single-writer constraints.

## Linked canvases and saving

Related plans share a group number allocated from the append-only canvas list. A people edit copies the text to every member of that group in one stored snapshot. Each applied result keeps the original inputs until reviewed again. A new standalone canvas has no group.

Every save including Undo advances the stored revision. Apply checks the canvas and the snapshot captured when the preview opened. Before writing, the editor compares storage with its last snapshot. On conflict it loads the newer state and discards the attempted edit. A storage write failure rolls back to the last saved state. On secure origins supporting Web Locks, only one Bloom tab can edit at a time. Closing the tab releases the lock. Without Web Locks the read and write are separate operations, so use one editing tab.
