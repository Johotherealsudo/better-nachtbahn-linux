// The installer and the uninstaller against a pretend game: a small program with Electron's switches in it, and a pretend package. No network, no game file.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import { tmpdir } from "os";
import { join } from "path";
const MARK = "dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX", REPO = join(import.meta.dir, ".."), SWITCHES = "000011001", sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const program = (switches: string, mark = MARK) => Buffer.concat([readFileSync(realpathSync("/usr/bin/bash")), Buffer.from(mark), Buffer.from([1, switches.length]), Buffer.from(switches + "the rest of it")]);
let T = "", G = "", R = "";
const files = (d: string): Record<string, string> => Object.fromEntries(readdirSync(d, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => [join(e.parentPath, e.name).slice(d.length), sha(readFileSync(join(e.parentPath, e.name)))]).sort());
const run = (script: string, args: string[] = [], env: Record<string, string> = {}) => {
  const r = Bun.spawnSync(["bash", script, ...args], { env: { PATH: process.env.PATH!, HOME: join(T, "home"), NB_MOD: join(T, "mod"), TMPDIR: tmpdir(), ...env }, stdin: "ignore" });
  return { code: r.exitCode, text: r.stdout.toString() + r.stderr.toString() };
};
const install = (...a: any[]) => run(join(R, "install.sh"), a[0] ?? [G], a[1]);
beforeEach(() => {
  T = mkdtempSync(join(tmpdir(), "nb-test-")); G = join(T, "home/Downloads/nachtbahn linux"); R = join(T, "repo");
  mkdirSync(join(G, "resources"), { recursive: true }); mkdirSync(R); mkdirSync(join(T, "mod"));
  writeFileSync(join(G, "nachtbahn-bin"), program(SWITCHES)); chmodSync(join(G, "nachtbahn-bin"), 0o755); writeFileSync(join(G, "resources/app.asar"), "the game");
  for (const f of ["install.sh", "uninstall.sh", "linux"]) cpSync(join(REPO, f), join(R, f), { recursive: true });
  const pin = JSON.parse(readFileSync(join(REPO, "pin.json"), "utf8"));
  writeFileSync(join(R, "pin.json"), JSON.stringify({ ...pin, switches: SWITCHES, game_sha256: sha(Buffer.from("the game")), program_sha256: sha(program(SWITCHES)) }, null, 2) + "\n");
  for (const [f, t] of [["package.json", '{\n  "version": "4.2.1",\n  "main": "main.cjs"\n}'], ["main.cjs", "//"], ["music.js", "'Windows does not answer'"], ["spotify.ps1", "x"], ["update.ps1", "x"]]) writeFileSync(join(T, "mod", f), t);
});
afterEach(() => rmSync(T, { recursive: true, force: true }));

test("in and out again: the original comes back byte for byte", () => {
  const before = files(G), i = install();
  expect(i.text).toContain("Done."); expect(i.code).toBe(0);
  const app = join(G, "resources/app");
  expect(existsSync(join(G, "resources/app.asar"))).toBe(false); expect(existsSync(join(G, "resources/game.asar"))).toBe(true);
  expect(readFileSync(join(G, "nachtbahn-bin"))).toEqual(program("000010001"));
  expect(JSON.parse(readFileSync(join(app, "package.json"), "utf8")).main).toBe("linux.cjs");
  expect(readdirSync(app).sort()).toEqual(["hear.cjs", "linux.cjs", "linux.json", "main.cjs", "music.js", "package.json", "spotify.cjs", "uninstall.sh", "update.cjs"]);
  expect(readFileSync(join(app, "music.js"), "utf8")).toContain("The desktop does not answer");
  const again = install(); expect(again.code).toBe(0); expect(files(G)["/nachtbahn-bin"]).toBe(sha(program("000010001")));
  const conf = join(T, "home/.config/nachtbahn"); mkdirSync(join(conf, "Partitions/soundcloud"), { recursive: true }); writeFileSync(join(conf, "settings.json"), "scores");
  const u = run(join(app, "uninstall.sh")); expect(u.text).toContain("byte for byte"); expect(u.code).toBe(0);
  expect(files(G)).toEqual(before); expect(readFileSync(join(conf, "settings.json"), "utf8")).toBe("scores"); expect(existsSync(join(conf, "Partitions/soundcloud"))).toBe(false);
});
test("the game is found by itself, and what stands in the way is named", () => {
  expect(install([]).text).toContain("Game: " + realpathSync(G));
  run(join(G, "resources/app/uninstall.sh")); rmSync(G, { recursive: true });
  expect(install([]).text).toContain("was not found");
  mkdirSync(join(T, "home/Downloads/win")); writeFileSync(join(T, "home/Downloads/win/NACHTBAHN.exe"), ""); expect(install([]).text).toContain("is the Windows version");
  writeFileSync(join(T, "home/Downloads/nachtbahn-linux.zip"), ""); expect(install([]).text).toContain("still packed"); expect(install([]).code).toBe(1);
});
test("an unknown game, a foreign mod and a damaged program are refused, and nothing changes", () => {
  const refused = (why: string) => { const b = files(G), r = install(); expect(r.text).toContain(why); expect(r.code).toBe(1); expect(files(G)).toEqual(b) };
  writeFileSync(join(G, "resources/app.asar"), "a newer game"); refused("this is not NACHTBAHN 1.7.1"); writeFileSync(join(G, "resources/app.asar"), "the game");
  writeFileSync(join(G, "nachtbahn-bin"), Buffer.concat([program(SWITCHES), Buffer.from("x")])); refused("not known");
  writeFileSync(join(G, "nachtbahn-bin"), Buffer.concat([program(SWITCHES), program(SWITCHES)])); refused("not known");
  writeFileSync(join(G, "nachtbahn-bin"), program(SWITCHES, "x".repeat(32))); refused("not known"); writeFileSync(join(G, "nachtbahn-bin"), program(SWITCHES));
  mkdirSync(join(G, "resources/app")); writeFileSync(join(G, "resources/app/own.js"), ""); refused("is not from this mod");
});
test("over an older mod: nothing of it stays, and a second folder with odd signs works too", () => {
  install(); const app = join(G, "resources/app"); writeFileSync(join(app, "old-part.cjs"), "x"); writeFileSync(join(app, "linux.json"), readFileSync(join(app, "linux.json"), "utf8").replace(/"version": "[^"]*"/, `"version": "4.1.0-1"`)); mkdirSync(join(G, "resources/app.new")); writeFileSync(join(G, "resources/app.new/half"), "x");
  expect(install().code).toBe(0); expect(existsSync(join(app, "old-part.cjs"))).toBe(false); expect(existsSync(join(G, "resources/app.new"))).toBe(false); expect(readFileSync(join(app, "linux.json"), "utf8")).toContain(JSON.parse(readFileSync(join(import.meta.dir, "../pin.json"), "utf8")).version);
  expect(run(join(app, "uninstall.sh")).text).toContain("byte for byte");
  const odd = join(T, "Müller's games $(x) [1]"); cpSync(G, odd, { recursive: true }); const before = files(odd), i = install([odd]); expect(i.code).toBe(0);
  // the printed command is run exactly as it stands there
  const u = Bun.spawnSync(["bash", "-c", i.text.split("To remove it: ")[1].split("\n")[0]], { env: { PATH: process.env.PATH!, HOME: join(T, "home") } }); expect(u.stdout.toString()).toContain("byte for byte"); expect(files(odd)).toEqual(before);
});
test("the old 2.8 copy of this project is not taken for the game", () => {
  rmSync(G, { recursive: true }); const old = join(T, "home/.local/share/better-nachtbahn/game/resources"); mkdirSync(old, { recursive: true }); writeFileSync(join(old, "game.asar"), "1.6.1"); writeFileSync(join(old, "../nachtbahn"), "");
  expect(install([]).text).toContain("was not found");
});
test("a running game is refused by both", async () => {
  chmodSync(join(G, "nachtbahn-bin"), 0o755); let p = Bun.spawn([join(G, "nachtbahn-bin"), "-c", "sleep 20; :"]);
  try { expect(install().text).toContain("is running") } finally { p.kill(); await p.exited }
  expect(install().code).toBe(0); p = Bun.spawn([join(G, "nachtbahn-bin"), "-c", "sleep 20; :"]);
  try { expect(run(join(G, "resources/app/uninstall.sh")).text).toContain("is running") } finally { p.kill(); await p.exited }
  expect(run(join(G, "resources/app/uninstall.sh")).code).toBe(0);
});
test("a newer game unpacked over the mod: its own files win", () => {
  install(); writeFileSync(join(G, "resources/app.asar"), "a newer game"); const newer = program("000011011"); writeFileSync(join(G, "nachtbahn-bin"), Buffer.concat([newer, Buffer.from("2")]));
  const u = run(join(G, "resources/app/uninstall.sh")); expect(u.text).toContain("has changed since"); expect(readFileSync(join(G, "resources/app.asar"), "utf8")).toBe("a newer game");
  expect(readFileSync(join(G, "nachtbahn-bin"))).toEqual(Buffer.concat([newer, Buffer.from("2")])); expect(readdirSync(join(G, "resources"))).toEqual(["app.asar"]);
});
test("started by the update button it waits for the game, and opens it again even when it fails", async () => {
  const p = Bun.spawn([join(G, "nachtbahn-bin"), "-c", "sleep 1.5; :"]); const open = () => readdirSync("/proc").some(d => { try { return /^\d+$/.test(d) && realpathSync(`/proc/${d}/exe`) == realpathSync(join(G, "nachtbahn-bin")) } catch { return false } });
  const r = install(["-c", "sleep 0.9; :"], { NB_WAIT: "1", NACHTBAHN_PATH: G }); await p.exited; expect(r.text).toContain("Done."); await Bun.sleep(200); expect(open()).toBe(true); await Bun.sleep(1200); expect(open()).toBe(false);
  writeFileSync(join(R, "pin.json"), "{}"); expect(install(["-c", "sleep 0.9; :"], { NB_WAIT: "1", NACHTBAHN_PATH: G }).code).toBe(1); await Bun.sleep(200); expect(open()).toBe(true); await Bun.sleep(1000);
}, 15000);
