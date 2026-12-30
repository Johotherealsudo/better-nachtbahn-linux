import { expect, mock, test } from "bun:test";
mock.module("electron", () => ({ net: {} }));
mock.module("../linux/linux.json", () => ({ default: { version: "2.7.5-1" }, version: "2.7.5-1" }));
const { newer } = require("../linux/update.cjs"), { read, allowed } = require("../linux/spotify.cjs");
const V = (data: any) => ({ data });
test("a newer version and a newer Linux build are found, nothing else", () => {
  expect(newer("2.7.6-1", "2.7.5-1")).toBe(true);
  expect(newer("2.7.5-2", "2.7.5-1")).toBe(true);
  expect(newer("2.10.0", "2.9.9-3")).toBe(true);
  for (const v of ["2.7.5-1", "2.7.5", "2.7.4-9", "x", "2.7", "", "2.7.6;rm"]) expect(newer(v, "2.7.5-1")).toBe(false);
});
test("the desktop's answer becomes a song", () => {
  const p = { PlaybackStatus: V("Playing"), Position: V(30e6), Shuffle: V(true), LoopStatus: V("Track"), Metadata: V({ "xesam:title": V("A"), "xesam:artist": V(["B", "C"]), "mpris:length": V(200e6), "mpris:trackid": V("/t/1"), "mpris:artUrl": V("https://i.scdn.co/image/x") }) };
  expect(read(p)).toEqual({ song: { title: "A", artist: "B, C", paused: false, pos: 30, dur: 200, shuffle: true, repeat: "one", off: [] }, id: "/t/1", length: 200e6, art: "https://i.scdn.co/image/x" });
});
test("an empty answer is no song, and missing buttons are named", () => {
  expect(read({}).song).toEqual({ title: "", artist: "", paused: true, pos: 0, dur: 0, shuffle: false, repeat: "", off: ["shuffle", "repeat"] });
});
test("covers come only from Spotify's picture servers", () => {
  expect(allowed("https://i.scdn.co/image/x")).toBe(true);
  for (const u of ["http://i.scdn.co/x", "https://evil.com/i.scdn.co", "https://i.scdn.co.evil.com/x", "file:///etc/passwd", "https://a@i.scdn.co/x", ""]) expect(allowed(u)).toBe(false);
});
