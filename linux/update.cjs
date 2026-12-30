// "Update the mod" on Linux: looks on this project's GitHub page for a newer version. The same install.sh as in the README puts it in, after the game has closed.
// states: idle, checking, none, failed (no answer), found, game (never on Linux), loading, broken (could not be installed), done (just updated)
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const RAW = 'https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn-linux/main';
// 2.7.5-2 is the second Linux build of the mod's version 2.7.5
const parts = v => {
  const m = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})(?:-(\d{1,3}))?$/.exec(v);
  return m && m.slice(1).map(x => +(x || 0));
};
const newer = (a, b) => {
  const x = parts(a),
    y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 4; i++) if (x[i] != y[i]) return x[i] > y[i];
  return false;
};

module.exports = ({ app, net, tell }) => {
  const now = require('./linux.json').version;
  const note = path.join(app.getPath('userData'), 'nb-update.json');
  let st = { state: 'idle', now };
  const set = x => {
    tell((st = { ...st, ...x }));
    return st;
  };
  const get = async f => {
    const r = await net.fetch(`${RAW}/${f}`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw Error('status ' + r.status);
    const t = await r.text();
    if (t.length > 1e5) throw Error('size');
    return t;
  };
  // what became of an update before this start
  try {
    const { want, dir } = JSON.parse(fs.readFileSync(note, 'utf8'));
    fs.unlinkSync(note);
    if (parts(want)) st = newer(want, now) ? { state: 'broken', now, next: want } : { state: 'done', now };
    if (st.state == 'done' && path.dirname(dir) == os.tmpdir() && path.basename(dir).startsWith('better-nachtbahn-'))
      fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
  const look = async asked => {
    if (['checking', 'loading'].includes(st.state) || (!asked && st.state != 'idle')) return st;
    set({ state: 'checking' });
    try {
      const p = JSON.parse(await get('version.json'));
      if (!parts(p.version)) throw Error('version');
      // the installer brings the game along, so a newer game is no reason to wait. "needs" is what it was made for
      return set(newer(p.version, now) ? { state: 'found', next: p.version, needs: p.nachtbahn } : { state: 'none' });
    } catch {
      return set({ state: asked ? 'failed' : 'idle' });
    }
  };
  const go = async () => {
    if (!['found', 'broken'].includes(st.state)) return st;
    set({ state: 'loading' });
    try {
      const text = await get('install.sh');
      if (!text.startsWith('#!/usr/bin/env bash\n# Better Nachtbahn installer')) throw Error('installer');
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'better-nachtbahn-')),
        file = path.join(dir, 'install.sh'),
        log = fs.openSync(path.join(dir, 'log.txt'), 'w');
      fs.writeFileSync(file, text);
      fs.writeFileSync(note, JSON.stringify({ want: st.next, dir }));
      // it waits for the game to end and opens it again, whatever happened
      const p = spawn('bash', [file, ...process.argv.slice(1)], {
        cwd: dir,
        detached: true,
        stdio: ['ignore', log, log],
        env: { ...process.env, NB_WAIT: String(process.pid), NB_HOME: path.dirname(path.dirname(process.execPath)) },
      });
      await new Promise((ok, no) => {
        p.once('spawn', ok);
        p.once('error', no);
      });
      p.unref();
      setTimeout(() => app.quit(), 900);
      return st;
    } catch {
      return set({ state: 'broken' });
    }
  };
  return { get: () => st, look, go };
};
module.exports.newer = newer;
