const { execFile } = require('child_process');
const path = require('path');

const adb = path.join(
  process.env.LOCALAPPDATA ?? '',
  'Android',
  'Sdk',
  'platform-tools',
  process.platform === 'win32' ? 'adb.exe' : 'adb',
);

function forward() {
  execFile(adb, ['reverse', 'tcp:3000', 'tcp:3000'], () => undefined);
}

forward();
setInterval(forward, 5000);
