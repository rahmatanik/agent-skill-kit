# agent-skill-kit

[![CI](https://github.com/rahmatanik/agent-skill-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/rahmatanik/agent-skill-kit/actions/workflows/ci.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Node](https://img.shields.io/badge/node-%3E%3D22.6-339933?logo=node.js&logoColor=white) ![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

Agent Skills are the fastest-growing kind of repository on GitHub: a folder with a `SKILL.md` that
teaches Claude Code (and other coding agents) how to do one job well. This toolkit makes them easy
to write, check and share.

```bash
npx agent-skill-kit init release-notes "Writes release notes from merged PRs. Use when the user asks for release notes."
npx agent-skill-kit validate .
npx agent-skill-kit pack release-notes        # -> release-notes.zip
```

## What `validate` checks

| Rule | Level |
|---|---|
| `name`: required, lowercase-hyphen, ≤ 64 chars, no "claude"/"anthropic", matches its folder | error |
| `description`: required, ≤ 1024 chars, no angle brackets | error |
| Body is not empty; relative links point to files that exist | error |
| Description says *when* to use the skill; not too short; body ≤ 500 lines; unknown frontmatter keys | warning |

The exit code is `1` when there are errors, so you can run it in CI:

```yaml
- run: npx agent-skill-kit validate skills/
```

## Example skills included

Copy any of these into `~/.claude/skills/` (or your project's `.claude/skills/`):

- [`conventional-commits`](examples/skills/conventional-commits/SKILL.md): commit messages from the staged diff
- [`pr-description`](examples/skills/pr-description/SKILL.md): pull request descriptions with a test plan and risk section
- [`bug-report-triage`](examples/skills/bug-report-triage/SKILL.md): turn a vague report into a reproducible, prioritised ticket

## Writing good skills

1. **The description is the trigger.** Say what the skill does *and* when to use it; that is what the agent reads to decide.
2. **Be specific about the output.** Give a template, not adjectives.
3. **Keep SKILL.md short.** Put long reference material in separate files and link to them.
4. **Never put secrets in a skill.** They are plain text and get shared.

`pack` creates a store-only zip with no dependencies, with the skill folder as the archive root.

## License

MIT © Rahmat Ullah
