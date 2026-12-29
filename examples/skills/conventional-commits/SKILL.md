---
name: conventional-commits
description: Writes Conventional Commits messages from a staged diff. Use when the user asks for a commit message, wants to commit changes, or asks to clean up commit history wording.
---

# Conventional Commits

Write the commit message from the staged diff (`git diff --cached`). If nothing is staged, say so instead of guessing.

## Format

```
<type>(<optional scope>): <summary>

<optional body: what and why, wrapped at 72 columns>

<optional footer: BREAKING CHANGE: ..., Closes #123>
```

## Rules

1. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
2. Summary: imperative mood, lower case, no trailing period, 72 characters or fewer.
3. One logical change per commit. If the diff mixes unrelated changes, propose splitting it and list which files go in which commit.
4. A breaking change needs `!` after the type/scope and a `BREAKING CHANGE:` footer describing the migration.
5. The body explains *why*, not *what*; the diff already shows what.
6. Never invent issue numbers. Only reference ones the user gave you or that appear in the branch name.

## Output

Return the message in a single fenced block so it can be copied as is, followed by one sentence on why you chose that type.
