import { expect, test } from "bun:test"; import { chmodSync, copyFileSync, mkdtempSync, writeFileSync } from "fs"; import { tmpdir } from "os"; import { join } from "path";
const took: string[] = ((globalThis as any).took = []), at = mkdtempSync(join(tmpdir(), "hearmod-")); copyFileSync(join(import.meta.dir, "../linux/hear.cjs"), join(at, "hear.cjs"));
writeFileSync(join(at, "hear-base.cjs"), "module.exports=()=>({take:l=>globalThis.took.push(l),song(){},listen(){},stop(){},at:()=>({})})"); const make = require(join(at, "hear.cjs"));
test("the Spotify app is found among everything that plays, and nothing else is taken for it", () => {
  const s = (index: number, name: string, bin: string, corked = false) => ({ index, corked, properties: { "application.name": name, "application.process.binary": bin } });
  expect(make.find(JSON.stringify([s(3, "Firefox", "firefox"), s(7, "Spotify", "spotify")]))).toBe(7);
  expect(make.find(JSON.stringify([s(7, "spotify", "spotify", true), s(9, "spotify", "spotify")]))).toBe(9);
  expect(make.find(JSON.stringify([s(3, "not spotify", "firefox")]))).toBe(null); expect(make.find("rubbish")).toBe(null);
});
test("its sound comes in half seconds, and the listener ends when the music does", async () => {
  const d = mkdtempSync(join(tmpdir(), "hear-")), put = (n: string, t: string) => { writeFileSync(join(d, n), "#!/bin/sh\n" + t); chmodSync(join(d, n), 0o755) }, was = process.env.PATH;
  put("pactl", `echo '[{"index":5,"corked":false,"properties":{"application.name":"Spotify"}}]'\n`); put("parec", "echo $$ > " + d + "/pid\nhead -c 40000 /dev/zero\nexec sleep 20\n"); process.env.PATH = d + ":" + was;
  const h = make(); h.song({ title: "a", artist: "b", dur: 100, pos: 1, paused: false }); for (let i = 0; i < 40 && took.length < 2; i++) await Bun.sleep(50);
  expect(took.length).toBe(2); expect(took[0]).toMatch(/^\d{13} [A-Za-z0-9+/=]+$/); expect(h.at().child).toBe(true);
  h.song(null); await Bun.sleep(200); expect(h.at().child).toBe(false); const pid = +(await Bun.file(join(d, "pid")).text()); expect(() => process.kill(pid, 0)).toThrow(); process.env.PATH = was;
});
