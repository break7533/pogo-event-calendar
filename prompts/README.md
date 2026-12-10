# Prompts

| File | Purpose |
|---|---|
| `weekly-task.md` | The exact text pasted into the ChatGPT task: research → JSON → pull request. |
| `VERSION` | Prompt version. The week JSON's `promptVersion` must match it; CI warns when it does not. |

## Changing the prompt

1. Edit `weekly-task.md`. Bump `VERSION` and the version in the prompt (title, fixed values, PR body). `tests/prompt.test.ts` fails when they disagree, or when the prompt's category or coverage lists drift from the code.
2. Schema changes and prompt changes go in the same PR (spec §13).
3. After merging, paste the new text into the ChatGPT task. The task keeps its own copy; CI's `prompt-version` warning shows when the copy is stale.

## One-time setup (phase C3)

### 1. Fine-grained token (GitHub)

GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token:

- **Name:** e.g. "ChatGPT weekly briefing". **Expiration:** 90 days (set a reminder to renew).
- **Resource owner:** `break7533`. **Repository access:** Only select repositories → `pogo-event-calendar`.
- **Repository permissions:** Contents: **Read and write** · Pull requests: **Read and write** · Metadata: Read-only (added automatically). Everything else stays **No access**; in particular **Workflows**, so the token can never change `.github/workflows/`.

Keep the token only in the connector settings. Never commit it or paste it into a chat.

### 2. GitHub connector in ChatGPT

ChatGPT's built-in GitHub app is read-only, so the task needs a connector that can **create a branch, create a file and open a pull request**, authenticated with the token above. GitHub's official MCP server has these tools (`create_branch`, `create_or_update_file`, `create_pull_request`); its hosted endpoint is `https://api.githubcopilot.com/mcp/`.

In ChatGPT this means adding it as a custom connector (developer mode). **Not verified:** the current ChatGPT steps, which plan allows custom connectors, whether they accept a token, and whether scheduled tasks can use them (spec §13, risk 5). If the connector lets you choose tools, enable only the three above.

### 3. Manual run (phase C3)

1. Open a new chat with **web search** and the **GitHub connector** enabled.
2. Paste the whole of `weekly-task.md` and send it. Any day works: the period is computed from the run date.
3. ChatGPT may pause for approval before each write; approve them and note how many there were.
4. Expected result: a PR titled `Week <start> → <end>` from a `week/…` branch, adding one file. CI labels it `weekly-auto` and posts the preview comment. Nothing merges automatically yet.

### Fallback (connector unavailable)

ChatGPT attaches the JSON instead (Delivery step 6). On GitHub: create a branch `week/<start>-manual` → **Add file → Upload files** → `content/weeks/<start>.json` → commit → open a PR into `main`. CI handles it the same way.

### Record after the run (docs/roadmap.md, C3 note)

- Did ChatGPT open the PR itself? Which plan or feature made it possible?
- Approval pauses: how many, for which actions?
- Did the whole prompt fit (about 18,000 characters)?
- Validation and link results from the preview comment.
