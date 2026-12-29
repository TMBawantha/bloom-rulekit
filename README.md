# bloom-rulekit

Bloom turns lists of people and items into a plan you can review before applying. The project is experimental.

This branch implements expenses, seat allocation, teams, checklists and voting in Blood. Ollama remains optional future work.

## Check the rules and build offline

Use Blood 0.0.26 with its bundled std-store. The virtual machine tests need no browser. Building the browser module also requires Clang 16+ and wasm-ld. Verified on Linux ARM64 with Clang and wasm-ld 18.1.8 on PATH. Use Node.js 22+ for the smoke test.

```sh
blood check
blood test --engine vm
blood build plans --target wasm32-unknown-unknown --emit cdylib -o web/plans.wasm
node tests/web-smoke.cjs
```

Only after a successful build, serve the web folder with Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8765/ and choose Dinner. Select **Review plan**, check who paid and who shares each item, then select **Apply plan**. Undo restores the previous applied plan while keeping your lists. Stop the server with Ctrl+C.

No account or model is needed for this preview. Use sample data. The browser stores lists on this origin, and clearing site data can erase them.

- [Architecture, input examples and trust boundaries](docs/architecture.md)
- [Verification steps and open tests](docs/testing.md)

## Plan a second activity with the same group

Open Dinner and apply the split. Select **Related plan**, name it Vote for a venue, enter one venue per line and choose Voting. Review and apply. Use the group buttons to switch between the two plans.

Changing people updates all linked lists. Each plan keeps its own items, result and Undo history. Review each changed plan before relying on its result. Undo restores a previous result without reverting the group list. Use **New canvas** for an independent group.

Group buttons show Draft, Applied or Review needed. Unlink keeps the current roster, results and history while stopping future roster updates. Use one editing tab. If another tab holds the editor lock, close it and reload.

Only the current preview can apply a plan. After choosing Back and reopening a preview, an earlier Apply action cannot close or save the new preview.
