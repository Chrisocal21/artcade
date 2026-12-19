# Tablet Build Workflow (applies to every project Chris creates on the tablet)

Decided Dec 13, 2026; updated Dec 19. Replaces the old copy-and-paste-into-vscode.dev workflow everywhere. The PC counterpart is PC_DUAL_AGENT_WORKFLOW.md.

## How it works
1. The Forge builds and tests (headless browser bot tests plus screenshots) in its own copy of the project's GitHub repo.
2. The Forge shows screenshots. Big changes wait for Chris's approval; once Chris says "keep going" or "your rec", the Forge carries on and reports.
3. The Forge commits and pushes straight to the repo.
4. Vercel deploys automatically from the repo. Chris just opens the app.

## What Chris does
- Approve screenshots (or ask for changes).
- Create a new GitHub repo when a project starts, and add it to the Claude GitHub app (github.com/apps/claude, Configure, Repository access).
- Import the repo into Vercel once (Framework Preset: Other for plain-JavaScript projects).
- Pass messages between the Forge and ChatGPT, and say "landed" when ChatGPT has committed art.
- vscode.dev is optional: only for reading or tweaking code himself.

## What stays the same
- One step at a time.
- ChatGPT makes the art and commits it to art/ only; the Forge makes code and mockups and builds the art in.
- Plain JavaScript, no build step, unless a project decides otherwise.
- Hosting: Vercel.

## Projects on this workflow
- Ourcade (Chrisocal21/artcade)
- Continental Drift (Chrisocal21/continental-drift)
- Any future tablet project
