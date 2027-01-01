// The sound of the Spotify app for "Listen along". The sound system of the desktop (PipeWire or PulseAudio) gives the sound of this one program: pactl finds it, parec hears it.
// What is done with it is the same as on Windows (hear-base.cjs). It stays in memory, nothing is kept.
const { spawn, execFile } = require('child_process');
const APPS = /^(spotify|spotifyd|ncspot|librespot)$/i,
  HALF = 16000; // bytes of half a second
// the number of the app's sound among all that is playing
const find = text => {
  try {
    const l = JSON.parse(text).filter(x => ['application.process.binary', 'application.name'].some(k => APPS.test(String(x.properties?.[k] || '').split('/').pop())));
    return (l.find(x => !x.corked) || l[0])?.index ?? null;
  } catch {
    return null;
  }
};
const ask = () => new Promise(ok => execFile('pactl', ['-f', 'json', 'list', 'sink-inputs'], { timeout: 4000, maxBuffer: 4e6, env: { ...process.env, LC_ALL: 'C' } }, (e, out) => ok(e ? null : find(out))));
module.exports = () => {
  const h = require('./hear-base.cjs')();
  let child = null,
    busy = false,
    heard = 0,
    falls = 0,
    wait = 0;
  const quiet = () => {
    const c = child;
    child = null;
    c?.kill();
  };
  const start = async () => {
    if (child && Date.now() - heard > 4000) quiet(); // the app plays through a new way
    if (child || busy || Date.now() < wait) return;
    busy = true;
    const id = await ask();
    if (!busy) return; // stopped meanwhile
    busy = false;
    const later = () => (wait = Date.now() + Math.min(60000, 3000 * 2 ** falls++));
    if (id == null) return later();
    const c = (child = spawn('parec', ['--monitor-stream=' + id, '--format=s16le', '--rate=16000', '--channels=1', '--latency-msec=100'], { stdio: ['ignore', 'pipe', 'ignore'] }));
    let rest = Buffer.alloc(0);
    heard = Date.now();
    c.stdout.on('data', d => {
      if (c != child) return;
      heard = Date.now();
      falls = 0;
      for (rest = Buffer.concat([rest, d]); rest.length >= HALF; rest = rest.subarray(HALF)) h.take(Date.now() + ' ' + rest.subarray(0, HALF).toString('base64'));
    });
    const gone = () => {
      if (c != child) return;
      child = null;
      later();
    };
    c.on('error', gone);
    c.on('exit', gone);
  };
  const stop = () => {
    busy = false;
    quiet();
    h.stop();
  };
  process.once('exit', quiet);
  return {
    ...h,
    song: (x, now) => {
      if (!x) return stop();
      h.song(x, now);
      if (!x.paused) start();
    },
    stop,
    at: () => ({ ...h.at(), child: !!child }),
  };
};
module.exports.find = find;
