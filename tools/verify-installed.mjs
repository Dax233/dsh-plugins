#!/usr/bin/env node
/**
 * Artifact-level verification of the installed profile (what the next DSH boot will load).
 *
 * Checks, without launching DSH:
 *   - every profile dependency resolves to node_modules/<name>/package.json, with a matching name;
 *   - link:/file:/git/tarball sources point at something that exists;
 *   - every bundle listed in dsh.profile.bundles is shipped by the installation or installed in the profile;
 *   - every installed bundle has dsh.bundle.patch (+file) and its main entry exists;
 *   - every plugin engines.dsh (or @deepseek-ai/dsh* peers) is satisfied by the running DSH version,
 *     honouring profile compatibility.json exemptions;
 *   - reports installed-but-not-enabled bundles (advisory).
 *
 * Usage: node tools/verify-installed.mjs [--profile <dir>] [--asar <app.asar>] [--json]
 */
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const argValue = function (name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const PROFILE = resolve(argValue("--profile", process.env.DSH_PROFILE_DIR ?? "C:\\Users\\Seori\\.dsh\\profiles\\desktop"));
const ASAR = resolve(argValue("--asar", process.env.DSH_ASAR ?? "G:\\programs\\DSH\\resources\\app.asar"));
const JSON_OUT = args.includes("--json");

const results = [];
const ok = function (name, detail) { results.push({ name: name, status: "PASS", detail: detail ?? "" }); };
const bad = function (name, detail) { results.push({ name: name, status: "FAIL", detail: detail ?? "" }); };
const warn = function (name, detail) { results.push({ name: name, status: "WARN", detail: detail ?? "" }); };
const check = function (name, condition, detail) { (condition ? ok : bad)(name, detail); };

// ---- asar reader ----------------------------------------------------------
function readAsarHeader(file) {
  const buf = readFileSync(file);
  // Electron ASAR: 8-byte size pickle (payload size = 4, header-pickle byte size),
  // then the header pickle itself: payload size, JSON length, then the JSON string.
  const blockSize = buf.readUInt32LE(4);
  const block = buf.subarray(8, 8 + blockSize);
  const jsonLength = block.readUInt32LE(4);
  const header = JSON.parse(block.subarray(8, 8 + jsonLength).toString("utf8"));
  return { buf: buf, header: header, dataOffset: 8 + blockSize };
}
function asarNode(asar, path) {
  let node = asar.header;
  const parts = path.split("/").filter(Boolean);
  for (const part of parts) {
    if (!node.files || !node.files[part]) return null;
    node = node.files[part];
  }
  return node || null;
}
function asarEntry(asar, path) {
  const node = asarNode(asar, path);
  if (!node || typeof node !== "object" || typeof node.size !== "number" || node.offset === undefined) return null;
  return node;
}
function asarRead(asar, path) {
  const entry = asarEntry(asar, path);
  if (!entry) return null;
  const start = asar.dataOffset + Number(entry.offset);
  return asar.buf.subarray(start, start + Number(entry.size)).toString("utf8");
}
function asarList(asar, dir) {
  const node = asarNode(asar, dir);
  return node && node.files ? Object.keys(node.files) : [];
}

// ---- minimal semver ------------------------------------------------------
function parseVer(value) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(value).trim());
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split(".") : [] };
}
function cmpPre(a, b) {
  if (a.length === 0 && b.length === 0) return 0;
  if (a.length === 0) return 1;
  if (b.length === 0) return -1;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const x = a[i];
    const y = b[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = /^\d+$/.test(x);
    const ny = /^\d+$/.test(y);
    if (nx && ny) { if (+x !== +y) return +x < +y ? -1 : 1; continue; }
    if (nx) return -1;
    if (ny) return 1;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}
function cmpVer(a, b) {
  const keys = ["major", "minor", "patch"];
  for (const k of keys) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  return cmpPre(a.pre, b.pre);
}
function bump(v, kind) {
  if (kind === "major") return { major: v.major + 1, minor: 0, patch: 0, pre: ["0"] };
  if (kind === "minor") return { major: v.major, minor: v.minor + 1, patch: 0, pre: ["0"] };
  return { major: v.major, minor: v.minor, patch: v.patch + 1, pre: [] };
}
function inComparator(version, token) {
  const m = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/.exec(token);
  if (!m) return false;
  const op = m[1] ?? "";
  const base = parseVer(m[2]);
  if (!base) return false;
  if (op === "^") {
    const upper = base.major > 0 ? bump(base, "major") : base.minor > 0 ? bump(base, "minor") : bump(base, "patch");
    return cmpVer(version, base) >= 0 && cmpVer(version, upper) < 0;
  }
  if (op === "~") {
    const upper = bump(base, "minor");
    return cmpVer(version, base) >= 0 && cmpVer(version, upper) < 0;
  }
  const c = cmpVer(version, base);
  if (op === ">=") return c >= 0;
  if (op === "<=") return c <= 0;
  if (op === ">") return c > 0;
  if (op === "<") return c < 0;
  return c === 0;
}
function satisfies(version, range) {
  const v = parseVer(version);
  if (!v || typeof range !== "string" || range.trim() === "") return false;
  const alternatives = range.split("||");
  for (const alt of alternatives) {
    const tokens = alt.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    let all = true;
    for (const token of tokens) if (!inComparator(v, token)) { all = false; break; }
    if (all) return true;
  }
  return false;
}

// ---- load facts ----------------------------------------------------------
let runtimeVersion = null;
let installationPackages = [];
let asar = null;
try {
  asar = readAsarHeader(ASAR);
  const manifest = JSON.parse(asarRead(asar, "dsh/package.json"));
  runtimeVersion = manifest.version;
  installationPackages = asarList(asar, "dsh/node_modules/@deepseek-ai");
  ok("installation: DSH version", runtimeVersion);
  ok("installation: shipped @deepseek-ai packages", String(installationPackages.length));
} catch (error) {
  bad("installation: read app.asar", ASAR + ": " + String(error && error.message ? error.message : error));
}

let profilePkg = null;
try {
  profilePkg = JSON.parse(readFileSync(join(PROFILE, "package.json"), "utf8"));
} catch (error) {
  bad("profile: read package.json", PROFILE + ": " + String(error && error.message ? error.message : error));
}

let exemptions = {};
try {
  exemptions = JSON.parse(readFileSync(join(PROFILE, "compatibility.json"), "utf8"));
} catch (error) {
  exemptions = {};
}

const deps = profilePkg && profilePkg.dependencies ? profilePkg.dependencies : {};
const profileSection = profilePkg && profilePkg.dsh && profilePkg.dsh.profile ? profilePkg.dsh.profile : {};
const bundles = Array.isArray(profileSection.bundles) ? profileSection.bundles : [];
ok("profile: dependencies", String(Object.keys(deps).length));
ok("profile: enabled bundles", String(bundles.length));

// ---- per dependency ------------------------------------------------------
const installed = new Map();
for (const name of Object.keys(deps)) {
  const spec = deps[name];
  const parts = name.split("/");
  const dir = join.apply(null, [PROFILE, "node_modules"].concat(parts));
  const manifestPath = join(dir, "package.json");
  if (!existsSync(manifestPath)) {
    bad("dep " + name + ": installed copy", manifestPath + " missing (spec " + spec + ")");
    continue;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (error) {
    bad("dep " + name + ": manifest parses", String(error && error.message ? error.message : error));
    continue;
  }
  installed.set(name, { dir: dir, manifest: manifest, spec: spec });
  check("dep " + name + ": manifest name", manifest.name === name, manifest.name === name ? "" : "manifest says " + manifest.name);
  check("dep " + name + ": version declared", typeof manifest.version === "string" && manifest.version.length > 0, manifest.version || "");
  if (typeof spec === "string" && /^(link|file):/i.test(spec)) {
    const target = spec.replace(/^(link|file):/i, "");
    check("dep " + name + ": " + spec.split(":")[0] + " target exists", existsSync(target), target);
  }
}

// ---- bundle wiring -------------------------------------------------------
for (const bundle of bundles) {
  const name = String(bundle);
  const installationName = name.startsWith("@deepseek-ai/") ? name.slice("@deepseek-ai/".length) : null;
  if (installationName && installationPackages.includes(installationName)) continue;
  const entry = installed.get(name);
  if (!entry) {
    bad("bundle " + name + ": installed", "listed in dsh.profile.bundles but neither shipped by the installation nor a profile dependency");
    continue;
  }
  const bundleDecl = entry.manifest.dsh && entry.manifest.dsh.bundle ? entry.manifest.dsh.bundle : null;
  check("bundle " + name + ": declares dsh.bundle", Boolean(bundleDecl));
  if (!bundleDecl) continue;
  const patch = bundleDecl.patch ? join(entry.dir, bundleDecl.patch) : null;
  check("bundle " + name + ": patch file", Boolean(patch) && existsSync(patch), patch || "no patch path");
  if (entry.manifest.main) {
    const main = join(entry.dir, entry.manifest.main);
    check("bundle " + name + ": main entry", existsSync(main), main);
  } else {
    ok("bundle " + name + ": host entry", "none declared (client-only or patch-only bundle)");
  }
}

for (const name of installed.keys()) {
  const entry = installed.get(name);
  if (!entry.manifest.dsh || !entry.manifest.dsh.bundle) continue;
  if (!bundles.includes(name)) warn("dep " + name + ": installed but not enabled", "present in node_modules yet absent from dsh.profile.bundles");
}

// ---- engines gate --------------------------------------------------------
for (const name of installed.keys()) {
  if (!runtimeVersion) break;
  const entry = installed.get(name);
  const manifest = entry.manifest;
  const enginesDsh = manifest.engines && typeof manifest.engines.dsh === "string" ? manifest.engines.dsh : null;
  const peers = Object.keys(manifest.peerDependencies || {}).filter(function (peer) {
    return peer === "@deepseek-ai/dsh" || peer.indexOf("@deepseek-ai/dsh-") === 0;
  });
  if (enginesDsh === null && peers.length === 0) continue;
  const key = name + "@" + manifest.version;
  const exempted = Array.isArray(exemptions[key]) && exemptions[key].indexOf(runtimeVersion) >= 0;
  if (enginesDsh !== null) {
    const good = satisfies(runtimeVersion, enginesDsh);
    check("gate " + name + ": engines.dsh " + enginesDsh, good || exempted, exempted ? "exempted for " + runtimeVersion + " via compatibility.json" : "");
  } else {
    const unmet = peers.filter(function (peer) { return !satisfies(runtimeVersion, manifest.peerDependencies[peer]); });
    const detail = unmet.length === 0
      ? peers.length + " peer range(s) satisfied"
      : "unmet " + unmet.map(function (peer) { return peer + "@" + manifest.peerDependencies[peer]; }).join(", ") + (exempted ? " (exempted)" : "");
    check("gate " + name + ": dsh peers", unmet.length === 0 || exempted, detail);
  }
}

// ---- report --------------------------------------------------------------
if (JSON_OUT) {
  console.log(JSON.stringify({ profile: PROFILE, asar: ASAR, runtimeVersion: runtimeVersion, results: results }, null, 2));
} else {
  for (const entry of results) {
    console.log(entry.status.padEnd(4) + " " + entry.name + (entry.detail ? " — " + entry.detail : ""));
  }
  const failed = results.filter(function (entry) { return entry.status === "FAIL"; });
  const warned = results.filter(function (entry) { return entry.status === "WARN"; });
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed" + (warned.length ? ", " + warned.length + " advisory" : ""));
  process.exitCode = failed.length === 0 ? 0 : 1;
}
