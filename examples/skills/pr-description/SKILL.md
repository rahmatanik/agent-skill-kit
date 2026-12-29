---
name: pr-description
description: Drafts a clear pull request description from a branch diff and commit log. Use when the user asks for a PR description, a PR summary, or release notes for a branch.
---

# Pull request description

Gather context first: `git log --oneline main..HEAD` and `git diff main...HEAD --stat`. Read the changed files that matter before writing.

## Template

```
## Summary
One or two sentences: the problem and the approach.

## Changes
- Bullet per meaningful change, grouped by area. No file-by-file listing.

## How to test
1. Concrete steps a reviewer can follow
2. Expected result

## Risks and rollout
Migrations, feature flags, config changes, anything that can break production. Write "None" if there are none.

## Screenshots
Only for UI changes.
```

## Rules

- Lead with the user-visible effect, not the implementation.
- Flag anything a reviewer should look at closely (security, data loss, performance).
- Do not claim tests pass unless you ran them. Say which commands you ran.
- Keep it under 300 words unless the change is large.
