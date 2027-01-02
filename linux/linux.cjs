// The first file that runs on Linux: what differs from Windows, then the mod's own main file, unchanged.
const { app, ipcMain } = require('electron'),
  child = require('child_process'),
  fs = require('fs'),
  net = require('net'),
  os = require('os'),
  path = require('path');
const MODDED = process.argv.includes('--modded'),
  BESIDE = process.argv.includes('--nb-beside'),
  asked = app.commandLine.getSwitchValue('ozone-platform'),
  WAYLAND = asked ? asked == 'wayland' : process.env.XDG_SESSION_TYPE == 'wayland' && !!process.env.WAYLAND_DISPLAY;

// The ZIP version of the game loads newer data files into the player's folder and serves them instead of its own. The mod changes the files of exactly one version,
// so a mix of two would come out. This tells the game "portable copy": it uses its own files and does not look for new ones. A new version comes as a new ZIP.
process.env.PORTABLE_EXECUTABLE_FILE = process.execPath;

// "Is there a Spotify app?" Electron has that question under another name on Linux.
app.getApplicationInfoForProtocol = async url => {
  const name = app.getApplicationNameForProtocol(url);
  if (!name) throw new Error('no app for ' + url);
  return { name };
};

// ---- the modded game and the music beside it talk over a named pipe of Windows; here it is a socket in a folder that only this user can open ----
const own = d => {
  try {
    const s = fs.lstatSync(d);
    return s.isDirectory() && s.uid == process.getuid() && !(s.mode & 0o077);
  } catch {
    return false;
  }
};
const room = () => {
  const run = process.env.XDG_RUNTIME_DIR;
  if (run && path.isAbsolute(run) && own(run)) return run;
  const d = path.join(os.tmpdir(), 'nbplus-' + process.getuid());
  try {
    fs.mkdirSync(d, { mode: 0o700 });
  } catch {}
  return own(d) ? d : '/dev/null'; // nothing can lie in there: then there is no music, but no open door either
};
const socket = p => {
  const name = /^\\\\\.\\pipe\\(nbplus-[0-9a-f]{32})$/.exec(p)?.[1];
  return name ? path.join(room(), name) : p;
};
if (MODDED) {
  const listen = net.Server.prototype.listen,
    spawn = child.spawn,
    // which screen system the game was started for counts for the music too
    screen = process.argv.filter(a => a.startsWith('--ozone-platform='));
  net.Server.prototype.listen = function (p, ...rest) {
    const at = socket(p);
    if (at !== p) process.once('exit', () => fs.rmSync(at, { force: true }));
    return listen.call(this, at, ...rest);
  };
  child.spawn = (exe, args, o) => spawn(exe, args?.[0] == '--nb-beside' ? [...args, ...screen] : args, o);
  // some desktops keep only one window on the whole screen: the game gets it back when the page beside it is closed
  if (WAYLAND)
    app.on('browser-window-created', (_, w) => {
      let full = false;
      w.webContents.on('before-input-event', (_, k) => {
        if (k.type == 'keyDown' && k.code == 'F8' && w.isFullScreen()) full = true;
      });
      w.on('focus', () => {
        if (full && !w.isFullScreen()) w.setFullScreen(true);
        full = false;
      });
    });
}
if (BESIDE) {
  const connect = net.connect;
  net.connect = (p, ...rest) => connect(socket(p), ...rest);
  // On Wayland a window can neither choose its place nor lie on top of others, it would open unseen behind the game. It may ask for the whole screen, so the page takes that.
  if (WAYLAND)
    app.once('browser-window-created', (_, w) => {
      const show = w.show;
      w.show = () => {
        w.setFullScreen(true);
        show.call(w);
      };
    });
}

require('./main.cjs');

// Without the sandbox of the browser engine no website is opened. The game itself keeps its window for mods shut then, for the same reason.
if (
  !MODDED &&
  !BESIDE &&
  (app.commandLine.hasSwitch('no-sandbox') || ['1', 'true'].includes(String(process.env.ELECTRON_DISABLE_SANDBOX || '').toLowerCase()))
) {
  const error = 'SoundCloud stays off, because the game was started without its sandbox (--no-sandbox).';
  ipcMain.removeAllListeners('nb:place');
  ipcMain.removeHandler('nb:sc');
  ipcMain.handle('nb:sc', e => {
    e.sender.send('nb:state', { error });
    return null;
  });
  ipcMain.removeHandler('nb:web');
  ipcMain.handle('nb:web', e => {
    e.sender.send('nb:web', { url: '', error: 'The browser stays off, because the game was started without its sandbox (--no-sandbox).' });
    return null;
  });
}
