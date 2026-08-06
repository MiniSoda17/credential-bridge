---
name: commit-changes
description: Stage relevant changes and create a git commit with a well-formed, meaningful message following the Conventional Commits standard. Use when the user asks to commit changes, add and commit, or create a commit.
disable-model-invocation: true
---

# Commit Changes

Stage and commit the current changes with a concise, "why"-focused commit message. Always use the standard format below — do not adapt to or match whatever style already exists in the repo's git history.

## Message format

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <imperative subject, lowercase, no trailing period>

<optional body explaining why the change was made, wrapped at ~72 chars>
```

Valid `type` values: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `style`, `build`, `ci`. Pick the one that best matches the change.

Example:

```
feat(auth): add JWT-based session refresh

Sessions were expiring silently after 1 hour with no way to
re-authenticate without a full page reload.
```

## Workflow

1. Gather context in parallel: `git status` (untracked files), `git diff` and `git diff --staged` (all pending changes).
2. Draft a subject line in the format above, describing *why* the change was made where that's not obvious from the subject alone — not just a restatement of the diff.
3. Stage only the files relevant to this change (`git add <specific files>`). Do not blindly run `git add -A`/`git add .` if the working tree has unrelated changes.
4. Never stage files that likely contain secrets (`.env`, `credentials.json`, private keys, etc.) — warn the user instead if they explicitly ask for one of these to be committed.
5. Commit via heredoc so multi-line formatting is preserved exactly:

   ```bash
   git commit -m "$(cat <<'EOF'
   <subject line>

   <optional body explaining why, if not obvious from the subject>
   EOF
   )"
   ```

6. Run `git status` afterward to confirm the commit succeeded and report what's left uncommitted, if anything.
7. Ask the user what they'd like to do next — push, merge, open a PR, or nothing further — then carry out exactly what they choose. Do not push, merge, or take any other follow-on action unless they say so.

## Rules

- Only commit when the user explicitly asks in this request — never commit proactively as a side effect of unrelated work.
- Never amend (`--amend`) unless the user asked for it, or a commit you just made in this same session failed a pre-commit hook that auto-modified files and hasn't been pushed yet.
- Never use `--no-verify`, force flags, or skip hooks unless the user explicitly requests it.
- Never force-push, and warn the user if they explicitly ask for one.
- If there's nothing staged or changed, say so rather than creating an empty commit.
- When the user asks to push or merge in step 7, follow standard git safety practice: don't rewrite history, don't skip hooks, and confirm before anything destructive (e.g. merging into a shared branch, force-pushing).
