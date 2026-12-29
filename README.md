# bloom-rulekit

Bloom turns lists of people and items into a plan you can review before applying. The project is experimental.

**Availability.** The main snapshot at `e53df5a` contains only the license and README. The separate browser prototype supports expenses, seats, teams, checklists and voting. Blood and Ollama are planned integrations.

## Try the offline prototype

Use a copy containing both prototype files. A checkout of the snapshot above alone cannot run the demo. From the project root with Python 3 and a modern browser, run

```sh
test -f web/index.html && test -f web/app.js && python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8765/ and choose Dinner. Select **Review plan**, check who paid and who shares each item, then select **Apply plan**. Undo restores the previous applied plan while keeping your lists. Stop the server with Ctrl+C.

No account, model or package install is needed for this preview. Use sample data. The browser stores lists on this origin, and clearing site data can erase them.

- [Architecture, input examples and trust boundaries](docs/architecture.md)
- [Verification steps and open tests](docs/testing.md)
