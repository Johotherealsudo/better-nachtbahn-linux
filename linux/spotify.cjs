// What the Spotify app on this PC is playing, and its buttons. It asks the desktop (MPRIS, the same as the media keys) with busctl, which every systemd has.
// Only the cover comes from the internet: MPRIS gives its address on Spotify's picture server.
const { execFile } = require('child_process'),
  { net } = require('electron');
const PLAYER = 'org.mpris.MediaPlayer2.Player',
  PATH = '/org/mpris/MediaPlayer2',
  APPS = /^org\.mpris\.MediaPlayer2\.(spotify|spotifyd|ncspot)(\.|$)/i;
const bus = (...a) =>
  new Promise((ok, no) =>
    execFile('busctl', ['--user', '--json=short', '--timeout=3', 'call', ...a], { timeout: 4000, maxBuffer: 1e6 }, (e, out) => {
      if (e) return no(e);
      try {
        ok(out.trim() ? JSON.parse(out).data : null);
      } catch (x) {
        no(x);
      }
    }),
  );
const names = async () =>
  (await bus('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'ListNames'))[0].filter(n => APPS.test(n));
const all = async name => (await bus(name, PATH, 'org.freedesktop.DBus.Properties', 'GetAll', 's', PLAYER))[0];
const set = (name, what, type, v) => bus(name, PATH, 'org.freedesktop.DBus.Properties', 'Set', 'ssv', PLAYER, what, type, v);

// exact to a thousandth of a second: the lyrics on the road follow it
const at = (v, dur) => {
  const x = Math.round(Math.max(0, +v || 0) / 1e3) / 1e3;
  return dur ? Math.min(dur, x) : x;
};
// the desktop's answer as the page wants it
const read = p => {
  const m = p.Metadata?.data || {},
    t = v => String((Array.isArray(v?.data) ? v.data.join(', ') : v?.data) ?? '').slice(0, 200),
    s = v => Math.floor(Math.max(0, +v?.data || 0) / 1e6);
  const dur = s(m['mpris:length']);
  return {
    song: {
      title: t(m['xesam:title']),
      artist: t(m['xesam:artist']),
      paused: p.PlaybackStatus?.data != 'Playing',
      pos: at(p.Position?.data, dur),
      dur,
      shuffle: !!p.Shuffle?.data,
      repeat: { Track: 'one', Playlist: 'all' }[p.LoopStatus?.data] || '',
      off: [p.Shuffle ? '' : 'shuffle', p.LoopStatus ? '' : 'repeat'].filter(Boolean),
    },
    id: String(m['mpris:trackid']?.data || ''),
    length: Math.max(0, +m['mpris:length']?.data || 0),
    art: t(m['mpris:artUrl']),
  };
};
const allowed = u => {
  try {
    const x = new URL(u);
    return x.protocol == 'https:' && !x.username && (x.hostname == 'i.scdn.co' || x.hostname.endsWith('.spotifycdn.com'));
  } catch {
    return false;
  }
};
const picture = async u => {
  if (!allowed(u)) return '';
  const r = await net.fetch(u, { credentials: 'omit', signal: AbortSignal.timeout(8000) }),
    type = (r.headers.get('content-type') || '').split(';')[0];
  if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return '';
  const b = Buffer.from(await r.arrayBuffer());
  return b.length < 100 || b.length > 3e6 ? '' : `data:${type};base64,${b.toString('base64')}`;
};

module.exports = send => {
  let on = false,
    timer = null,
    name = '',
    last = null,
    said = '',
    now = null,
    art = '',
    cover = '',
    falls = 0;
  const say = x => {
    const k = JSON.stringify([{ ...x, pos: Math.floor(x.pos || 0) }, cover.length]); // told once a second, not with every look
    if (k == said || !on) return;
    said = k;
    send((last = x));
  };
  const look = async () => {
    try {
      if (!name) name = (await names())[0] || '';
      falls = 0;
      if (!name) return say({ none: true, title: '' });
      try {
        now = read(await all(name));
      } catch {
        // it was closed a moment ago
        name = '';
        now = null;
        return say({ none: true, title: '' });
      }
      if (!now.song.title) return say({ none: true, title: '' });
      if (now.art != art) {
        const mine = (art = now.art);
        cover = '';
        picture(mine)
          .then(c => {
            if (mine != art || !c) return;
            cover = c;
            if (now) say({ ...now.song, cover });
          })
          .catch(() => {});
      }
      say({ ...now.song, cover });
    } catch {
      // the desktop itself does not answer
      if (++falls == 4) say({ title: '', broken: true });
    }
  };
  const round = async () => {
    clearTimeout(timer);
    await look();
    clearTimeout(timer);
    if (on) timer = setTimeout(round, 700);
  };
  const press = {
    play: () => bus(name, PATH, PLAYER, 'PlayPause'),
    pause: () => bus(name, PATH, PLAYER, 'Pause'),
    next: () => bus(name, PATH, PLAYER, 'Next'),
    prev: () => bus(name, PATH, PLAYER, 'Previous'),
    shuffle: () => set(name, 'Shuffle', 'b', String(!now.song.shuffle)),
    repeat: () => set(name, 'LoopStatus', 's', { '': 'Playlist', all: 'Track', one: 'None' }[now.song.repeat]),
    seek: k => bus(name, PATH, PLAYER, 'SetPosition', 'ox', now.id, String(Math.round(now.length * k))),
  };
  return {
    start: () => {
      if (on) {
        if (last) send(last);
        return true;
      }
      on = true;
      falls = 0;
      said = '';
      round();
      return true;
    },
    stop: () => {
      on = false;
      clearTimeout(timer);
      last = null;
    },
    tell: (w, k) => {
      if (!on || !name || !now || !Object.hasOwn(press, w) || (w == 'seek' && !(k >= 0 && k <= 1))) return false;
      press[w](k).then(
        () => setTimeout(round, 120),
        () => {},
      );
      return true;
    },
  };
};
module.exports.read = read;
module.exports.allowed = allowed;
