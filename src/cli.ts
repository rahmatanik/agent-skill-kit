#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { findSkills, lintDir, packDir, scaffold } from "./index.ts";

const [cmd, arg, ...rest] = process.argv.slice(2);

function usage(): never {
  console.error(`agent-skill-kit <command>

  init <name> ["description"]   create <name>/SKILL.md from a template
  validate [dir]                lint every SKILL.md under dir (default: .)
  pack <skill-dir>              write <skill-name>.zip, ready to upload or share
`);
  process.exit(2);
}

if (cmd === "init") {
  if (!arg) usage();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(arg)) { console.error("Name must be lowercase letters, digits and hyphens."); process.exit(2); }
  const dir = resolve(arg);
  if (existsSync(dir)) { console.error(`${arg}/ already exists`); process.exit(1); }
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), scaffold(arg, rest.join(" ") || "Describe what this skill does. Use when the user asks for ..."));
  console.log(`Created ${arg}/SKILL.md`);
} else if (cmd === "validate") {
  const root = resolve(arg ?? ".");
  const skills = findSkills(root);
  if (!skills.length) { console.error("No SKILL.md found."); process.exit(1); }
  let errors = 0, warns = 0;
  for (const dir of skills) {
    const issues = lintDir(dir);
    const e = issues.filter((i) => i.level === "error").length;
    errors += e; warns += issues.length - e;
    console.log(`${e ? "FAIL" : "ok  "}  ${dir.slice(root.length + 1) || "."}`);
    for (const i of issues) console.log(`      ${i.level === "error" ? "error" : "warn "} [${i.code}] ${i.message}`);
  }
  console.log(`\n${skills.length} skill(s), ${errors} error(s), ${warns} warning(s)`);
  process.exit(errors ? 1 : 0);
} else if (cmd === "pack") {
  if (!arg) usage();
  const issues = lintDir(arg).filter((i) => i.level === "error");
  if (issues.length) { for (const i of issues) console.error(`error [${i.code}] ${i.message}`); console.error("Fix the errors above before packing."); process.exit(1); }
  const out = packDir(arg);
  writeFileSync(`${out.name}.zip`, out.zip);
  console.log(`Wrote ${out.name}.zip (${out.files.length} files)`);
} else usage();
