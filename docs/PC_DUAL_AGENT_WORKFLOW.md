# PC Dual-Agent Workflow (Claude Code + Codex)

Decided Dec 15, 2026. The PC counterpart to TABLET_BUILD_WORKFLOW.md. For Ourcade specifics on the PC, see ARTCADE_DESKTOP_HANDOFF.md.

## The setup
- VS Code on the PC with two official extensions side by side.
- Claude Code: signed in with Chris's Claude plan.
- Codex: signed in with Chris's ChatGPT plan.
- Both work in the same repo. No extra cost beyond the two subscriptions.
- Not possible: a custom site that signs into the Claude subscription. Anthropic's terms block that, so the setup stays inside VS Code.
- The tablet can't run it, because vscode.dev has no terminal. Tablet projects stay on TABLET_BUILD_WORKFLOW.md.

## Lanes (Forge call)
- **Claude Code builds:** new features, structure, the main code.
- **Codex checks:** reviews changes, writes tests, fixes the bugs it finds.
- Chris is the referee: he hands out tasks and approves the work before anything moves on.

## House rules
1. Every task is claimed in TASKS.md before any work starts.
2. Only one agent edits a file at a time. Never both on the same file.
3. When a task is done, the agent moves it to Done and leaves a handoff note.
4. Each agent commits only its own work, with a prefix: `[claude]` or `[codex]`.
5. If something conflicts, stop and ask Chris. Neither agent overrides the other.

## Making them read the board automatically
- Claude Code reads **CLAUDE.md** and Codex reads **AGENTS.md** at the start of a session.
- Put the same line in both files:
  > Read TASKS.md before starting. Only work on tasks assigned to you. Update TASKS.md when done.

## TASKS.md template
Copy this into the root of each PC repo.

```
# TASKS

## Lanes
- Claude Code: builds features
- Codex: reviews, tests, bug fixes

## Now
- [ ] [claude] Task name (files: ...)
- [ ] [codex] Task name (files: ...)

## Next
- [ ] Task name (owner TBD)

## Done
- [x] [claude] Task name (Dec 15)

## Handoff notes
- [claude -> codex] What I changed, what to review
- [codex -> claude] What I found, what needs fixing
```

## What Chris does
- Writes or approves the tasks in Now.
- Tells each agent "check TASKS.md and do your task."
- Reviews the handoff notes and approves before the next round.
