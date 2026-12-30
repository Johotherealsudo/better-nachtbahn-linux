// The first file that runs on Linux: four things that differ from Windows, then the mod's own main file.
const { app, screen } = require('electron');
// The game's own updater knows only the Windows installer. This says "portable copy, no updates here"; the mod's update button brings new versions of both.
process.env.PORTABLE_EXECUTABLE_FILE = process.execPath;
// "Open the Spotify app" asks whether there is one. Electron has that question under another name on Linux.
app.getApplicationInfoForProtocol = async url => {
  const name = app.getApplicationNameForProtocol(url);
  if (!name) throw new Error('no app for ' + url);
  return { name };
};
// the name of the window for the desktop, so it gets the right icon
app.setDesktopName?.('better-nachtbahn.desktop');
// The game asks for the size of the screen in real pixels with a function that exists only on Windows.
app.whenReady().then(() => {
  screen.dipToScreenRect ??= (_, r) => {
    const k = screen.getDisplayMatching(r).scaleFactor,
      n = v => Math.round(v * k);
    return { x: n(r.x), y: n(r.y), width: n(r.width), height: n(r.height) };
  };
});
require('./main.cjs');
