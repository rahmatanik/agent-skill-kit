import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { crc32, findSkills, lintDir, lintSkill, packDir, parseSkill, scaffold, zip } from "../src/index.ts";

const GOOD = "---\nname: my-skill\ndescription: Does a useful thing for the user. Use when the user asks for the useful thing.\n---\n\n# My skill\n\nDo the thing.\n";
const codes = (text: string, opts = {}) => lintSkill(text, opts).map((i) => `${i.level}:${i.code}`);

test("parses quoted values and block scalars", () => {
  const p = parseSkill('---\nname: "x-y"\ndescription: >-\n  first line\n  second line\nlicense: MIT\n---\nBody\n');
  assert.deepEqual(p.data, { name: "x-y", description: "first line second line", license: "MIT" });
  assert.equal(p.body, "Body\n");
  assert.ok(parseSkill("no frontmatter").error);
  assert.ok(parseSkill("---\nname: x\n").error);
});

test("a valid skill has no issues", () => {
  assert.deepEqual(lintSkill(GOOD, { dirName: "my-skill" }), []);
});

test("name rules: format, reserved words, folder match", () => {
  assert.ok(codes(GOOD.replace("my-skill", "My_Skill")).includes("error:name-format"));
  assert.ok(codes(GOOD.replace("my-skill", "claude-helper")).includes("error:name-reserved"));
  assert.ok(codes(GOOD, { dirName: "other" }).includes("error:name-dir"));
  assert.ok(codes(GOOD.replace("name: my-skill", "name: " + "a".repeat(65))).includes("error:name-length"));
});

test("description rules: required, limits, brackets, trigger hint", () => {
  assert.ok(codes("---\nname: a-b\n---\nBody").includes("error:description-missing"));
  assert.ok(codes(GOOD.replace("useful thing for the user", "<b>thing</b> for the user")).includes("error:description-chars"));
  assert.ok(codes(GOOD.replace(/description: .*/, "description: " + "x".repeat(1025))).includes("error:description-length"));
  assert.ok(codes(GOOD.replace(/description: .*/, "description: Formats the code nicely and carefully for everyone.")).includes("warn:description-trigger"));
});

test("empty body and unknown keys", () => {
  assert.ok(codes("---\nname: a-b\ndescription: Does things when asked. Use when the user wants things.\n---\n").includes("error:body-empty"));
  assert.ok(codes(GOOD.replace("---\n\n#", "color: red\n---\n\n#")).includes("warn:unknown-key"));
});

test("broken relative links are errors, code blocks and URLs are ignored", () => {
  const dir = mkdtempSync(join(tmpdir(), "skill-"));
  mkdirSync(join(dir, "my-skill"));
  writeFileSync(join(dir, "my-skill", "ref.md"), "x");
  const text = GOOD + "\nSee [ref](ref.md), [web](https://example.com), [gone](missing.md).\n\n```\n[ignored](nope.md)\n```\n";
  writeFileSync(join(dir, "my-skill", "SKILL.md"), text);
  const issues = lintDir(join(dir, "my-skill"));
  assert.deepEqual(issues.map((i) => i.message), ["Linked file does not exist: missing.md"]);
});

test("scaffold output passes the linter", () => {
  assert.deepEqual(lintSkill(scaffold("release-notes", "Writes release notes from merged pull requests. Use when the user asks for release notes."), { dirName: "release-notes" }), []);
});

test("the bundled example skills are all valid", () => {
  const root = resolve(import.meta.dirname, "../examples/skills");
  const dirs = findSkills(root);
  assert.equal(dirs.length, 3);
  for (const d of dirs) assert.deepEqual(lintDir(d), [], d);
});

test("crc32 matches the standard check value", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
});

test("zip writes a well-formed archive", () => {
  const z = zip([{ name: "a/hello.txt", data: Buffer.from("hello") }, { name: "a/b.txt", data: Buffer.from("world!") }]);
  assert.equal(z.readUInt32LE(0), 0x04034b50);
  const eocd = z.length - 22;
  assert.equal(z.readUInt32LE(eocd), 0x06054b50);
  assert.equal(z.readUInt16LE(eocd + 10), 2);
  const cdOffset = z.readUInt32LE(eocd + 16);
  assert.equal(z.readUInt32LE(cdOffset), 0x02014b50);
  assert.equal(z.readUInt32LE(cdOffset + 16), crc32(Buffer.from("hello")));
});

test("packDir keeps the folder name as the archive root", () => {
  const out = packDir(resolve(import.meta.dirname, "../examples/skills/pr-description"));
  assert.equal(out.name, "pr-description");
  assert.deepEqual(out.files, ["pr-description/SKILL.md"]);
});
