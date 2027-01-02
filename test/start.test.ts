// linux.cjs and update.cjs with a pretend Electron: the socket between the two programs, what is handed on, the lock without a sandbox, and the update button.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
const LINUX = join(import.meta.dir, "../linux"), PIPE = "\\\\.\\pipe\\nbplus-" + "0123456789abcdef".repeat(2);
let T = "", run = "";
const start = (main: string, args: string[], env: Record<string, string> = {}) => {
  writeFileSync(join(T, "main.cjs"), main);
  const r = Bun.spawnSync([process.execPath, join(T, "linux.cjs"), ...args], { env: { PATH: process.env.PATH!, TMPDIR: T, XDG_RUNTIME_DIR: run, ...env }, stdin: "ignore", timeout: 8000 });
  return r.stdout.toString() + r.stderr.toString();
};
beforeEach(() => {
  T = mkdtempSync(join(tmpdir(), "nbt-")); run = join(T, "run"); mkdirSync(run, { mode: 0o700 }); cpSync(join(LINUX, "linux.cjs"), join(T, "linux.cjs")); mkdirSync(join(T, "node_modules/electron"), { recursive: true });
  writeFileSync(join(T, "node_modules/electron/index.js"), `const has=n=>process.argv.some(a=>a=='--'+n||a.startsWith('--'+n+'='));exports.app={commandLine:{hasSwitch:has,getSwitchValue:n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)||''},on(){},once(){},getApplicationNameForProtocol:()=>''};
    exports.ipcMain={off:[],removeAllListeners(n){this.off.push(n)},removeHandler(n){this.off.push(n)},handle(n,f){this[n]=f}};`);
});
afterEach(() => rmSync(T, { recursive: true, force: true }));
const TALK = `const net=require('net'),{spawn}=require('child_process'),fs=require('fs');const p=${JSON.stringify(PIPE)};
  if(process.argv.includes('--nb-beside')){const c=net.connect(p);c.on('error',e=>{console.log('shut',e.code);process.exit(1)});c.write('hello '+process.argv.slice(2).join(' '));c.on('close',()=>process.exit(0))}
  else{const s=net.createServer(c=>c.on('data',d=>{console.log(String(d),fs.readdirSync(process.env.LOOK).filter(f=>/^nbplus-/.test(f)).join());process.exit(0)}));s.on('error',e=>{console.log('no socket',e.code);process.exit(1)});s.listen(p,()=>spawn(__dirname+'/go',['--nb-beside'],{stdio:'inherit'}))}`;
test("the two programs meet in the player's own folder, and nothing is left there", () => {
  writeFileSync(join(T, "go"), `#!/bin/sh\nexec '${process.execPath}' '${join(T, "linux.cjs")}' "$@"\n`); chmodSync(join(T, "go"), 0o755);
  expect(start(TALK, ["--modded", "--ozone-platform=x11"], { LOOK: run })).toContain("hello --nb-beside --ozone-platform=x11 " + PIPE.slice(9)); expect(readdirSync(run)).toEqual([]);
  // a folder that others can read is not used: one of its own is made
  chmodSync(run, 0o755); const own = join(T, "nbplus-" + process.getuid!()); mkdirSync(own, { mode: 0o700 }); expect(start(TALK, ["--modded"], { LOOK: own })).toContain("hello"); expect(statSync(own).mode & 0o777).toBe(0o700); expect(readdirSync(run)).toEqual([]);
  chmodSync(own, 0o777); expect(start(TALK, ["--modded"], { LOOK: own })).toContain("no socket"); expect(readdirSync(own)).toEqual([]);
});
test("without the sandbox SoundCloud stays off, with it nothing is touched", () => {
  const main = "const {ipcMain:i}=require('electron');setTimeout(()=>{console.log(JSON.stringify(i.off));for(const n of ['nb:sc','nb:web'])i[n]?.({sender:{send:(c,x)=>console.log(c,x.error)}})},10)";
  expect(start(main, ["--no-sandbox"])).toContain("nb:state SoundCloud stays off"); expect(start(main, [], { ELECTRON_DISABLE_SANDBOX: "1" })).toContain('["nb:place","nb:sc","nb:web"]'); expect(start(main, ["--no-sandbox"])).toContain("nb:web The browser stays off"); expect(start(main, []).trim()).toBe("[]");
});
test("the update button: older, newer, a newer game, and the installer gets the folder of the game", async () => {
  const m = join(T, "up"); mkdirSync(m); cpSync(join(LINUX, "update.cjs"), join(m, "update.cjs")); writeFileSync(join(m, "linux.json"), '{"version":"4.2.1-1"}');
  let pin: any = {}, quit = 0; const out = join(T, "out"), script = `#!/usr/bin/env bash\n# Better Nachtbahn installer\necho "$NB_WAIT $NACHTBAHN_PATH" > '${out}'\n`;
  const make = () => require(join(m, "update.cjs"))({ app: { getPath: () => T, quit: () => quit++ }, game: () => "1.8.1", tell() {}, net: { fetch: async (u: string) => new Response(u.endsWith("pin.json") ? JSON.stringify(pin) : script) } });
  const look = async (version: string, nachtbahn: string) => { pin = { version, nachtbahn }; return (await make().look(true)).state };
  expect(await look("4.2.1-1", "1.8.1")).toBe("none"); expect(await look("4.2.1-2", "1.8.1")).toBe("found"); expect(await look("4.3.0-1", "1.9.0")).toBe("game"); expect(await look("x", "1.8.1")).toBe("failed");
  pin = { version: "4.3.0-1", nachtbahn: "1.8.1" }; const up = make(); await up.look(true); expect((await up.go()).state).toBe("loading"); await Bun.sleep(1100); expect(quit).toBe(1);
  expect(readFileSync(out, "utf8").trim()).toBe("1 " + join(process.execPath, "..")); expect(make().get().state).toBe("broken"); expect(existsSync(join(T, "nb-update.json"))).toBe(false);
});
