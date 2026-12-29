import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

export interface Frontmatter { [key: string]: string }
export interface Parsed { data: Frontmatter; body: string; error?: string }
export interface Issue { level: "error" | "warn"; code: string; message: string }

const ALLOWED_KEYS = new Set(["name", "description", "license", "allowed-tools", "metadata", "compatibility"]);
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Parse the small YAML subset used by SKILL.md frontmatter: `key: value`, quoted values and `>` / `|` block scalars. */
export function parseSkill(text: string): Parsed {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (!src.startsWith("---\n")) return { data: {}, body: src, error: "File must start with a --- frontmatter block" };
  const end = src.indexOf("\n---", 4);
  if (end < 0) return { data: {}, body: "", error: "Frontmatter is not closed with ---" };
  const head = src.slice(4, end).split("\n");
  const body = src.slice(end + 4).replace(/^\n/, "");
  const data: Frontmatter = {};
  for (let i = 0; i < head.length; i++) {
    const line = head[i]!;
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!m) { if (/^\s/.test(line)) continue; return { data, body, error: `Cannot parse frontmatter line: "${line}"` }; }
    const key = m[1]!;
    let value = m[2]!.trim();
    if (/^[>|][+-]?$/.test(value)) {
      const folded = value.startsWith(">");
      const parts: string[] = [];
      while (i + 1 < head.length && (/^\s+/.test(head[i + 1]!) || head[i + 1]!.trim() === "")) parts.push(head[++i]!.trim());
      value = parts.filter((p, idx, a) => !(p === "" && idx === a.length - 1)).join(folded ? " " : "\n").trim();
    } else if ((value.startsWith('"') && value.endsWith('"') && value.length > 1) || (value.startsWith("'") && value.endsWith("'") && value.length > 1)) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body };
}

export interface LintOptions { dirName?: string; baseDir?: string }

/** Check a SKILL.md against the Agent Skills conventions. */
export function lintSkill(text: string, opts: LintOptions = {}): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue["level"], code: string, message: string) => issues.push({ level, code, message });
  const { data, body, error } = parseSkill(text);
  if (error) { add("error", "frontmatter", error); return issues; }

  const name = data.name;
  if (!name) add("error", "name-missing", "`name` is required");
  else {
    if (!NAME_RE.test(name)) add("error", "name-format", "`name` must be lowercase letters, digits and single hyphens (e.g. pr-description)");
    if (name.length > 64) add("error", "name-length", "`name` must be 64 characters or fewer");
    if (/claude|anthropic/.test(name)) add("error", "name-reserved", "`name` must not contain the reserved words \"claude\" or \"anthropic\"");
    if (opts.dirName && name !== opts.dirName) add("error", "name-dir", `\`name\` ("${name}") must match its folder name ("${opts.dirName}")`);
  }

  const desc = data.description;
  if (!desc) add("error", "description-missing", "`description` is required");
  else {
    if (desc.length > 1024) add("error", "description-length", `\`description\` is ${desc.length} characters; the limit is 1024`);
    if (/[<>]/.test(desc)) add("error", "description-chars", "`description` must not contain angle brackets");
    if (desc.length < 40) add("warn", "description-short", "`description` is very short; say what the skill does AND when to use it");
    if (!/\b(use when|when the user|when you need|use for|use this)\b/i.test(desc)) add("warn", "description-trigger", "`description` should say when to use the skill (e.g. \"Use when the user ...\")");
  }

  for (const key of Object.keys(data)) if (!ALLOWED_KEYS.has(key)) add("warn", "unknown-key", `Unknown frontmatter key "${key}"`);

  if (!body.trim()) add("error", "body-empty", "The skill has no instructions below the frontmatter");
  const lines = body.split("\n").length;
  if (lines > 500) add("warn", "body-long", `Body is ${lines} lines; move detail into referenced files to keep the skill under 500 lines`);

  if (opts.baseDir) {
    const noCode = body.replace(/```[\s\S]*?```/g, "");
    for (const m of noCode.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1]!;
      if (/^([a-z]+:|#|\/\/)/i.test(target)) continue;
      const file = target.split("#")[0]!;
      if (file && !existsSync(resolve(opts.baseDir, file))) add("error", "link-broken", `Linked file does not exist: ${file}`);
    }
  }
  return issues;
}

/** Find every folder under `root` (or `root` itself) that contains a SKILL.md. */
export function findSkills(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (existsSync(join(dir, "SKILL.md"))) { out.push(dir); return; }
    if (depth > 4) return;
    for (const entry of readdirSync(dir)) {
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      const p = join(dir, entry);
      if (statSync(p).isDirectory()) walk(p, depth + 1);
    }
  };
  walk(root, 0);
  return out.sort();
}

export function lintDir(dir: string): Issue[] {
  const abs = resolve(dir);
  return lintSkill(readFileSync(join(abs, "SKILL.md"), "utf8"), { dirName: abs.split(sep).pop(), baseDir: abs });
}

/** A starter SKILL.md for `agent-skill-kit init`. */
export function scaffold(name: string, description: string): string {
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name.split("-").map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" ")}\n\n## When to use\n\nDescribe the situations where this skill applies.\n\n## Steps\n\n1. First step\n2. Second step\n\n## Output\n\nDescribe exactly what the result should look like.\n`;
}

// ---------------------------------------------------------------- zip (store-only, zero dependencies)

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

export function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(files: Array<{ name: string; data: Uint8Array }>): Buffer {
  const chunks: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt16LE(0, 10); local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(f.data.length, 18); local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    chunks.push(local, name, Buffer.from(f.data));
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(0, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(f.data.length, 20); c.writeUInt32LE(f.data.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + f.data.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, end]);
}

/** Package a skill folder as `<name>.zip` with the folder name as the archive root. */
export function packDir(dir: string): { name: string; zip: Buffer; files: string[] } {
  const abs = resolve(dir);
  const name = abs.split(sep).pop()!;
  const files: Array<{ name: string; data: Uint8Array }> = [];
  const walk = (d: string) => {
    for (const entry of readdirSync(d).sort()) {
      if (entry === "node_modules" || entry === ".git" || entry === ".DS_Store") continue;
      const p = join(d, entry);
      if (statSync(p).isDirectory()) walk(p);
      else files.push({ name: `${name}/${relative(abs, p).split(sep).join("/")}`, data: readFileSync(p) });
    }
  };
  walk(abs);
  return { name, zip: zip(files), files: files.map((f) => f.name) };
}

export { dirname };
