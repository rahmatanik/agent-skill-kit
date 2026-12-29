---
name: bug-report-triage
description: Turns a vague bug report into a reproducible, prioritised ticket. Use when the user pastes a bug report, error log, or support message and wants it triaged, reproduced, or written up as an issue.
---

# Bug report triage

## Steps

1. **Extract facts.** Pull out: expected behaviour, actual behaviour, environment (OS, browser, version), frequency, and any error text. Quote error text exactly.
2. **Find the gaps.** List what is missing for reproduction. Ask at most three questions, most important first.
3. **Reproduce.** If the code is available, try to reproduce locally and record the exact commands. State clearly when you could not reproduce.
4. **Locate.** Point to the most likely files or functions with `path:line` references. Mark guesses as guesses.
5. **Prioritise.** Use this scale and give one sentence of justification:
   - **P0** data loss, security issue, or total outage
   - **P1** core feature broken with no workaround
   - **P2** feature broken with a workaround
   - **P3** cosmetic or minor

## Output

```
Title: <component>: <symptom in under 80 characters>
Priority: P? — <reason>
Steps to reproduce:
1. ...
Expected: ...
Actual: ...
Environment: ...
Suspected cause: ... (confidence: low/medium/high)
Open questions: ...
```
