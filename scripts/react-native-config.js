/**
 * Prints React Native autolinking config with one drive letter.
 * gradlew.bat builds from a subst drive so Ninja paths stay under 260
 * characters. The CLI otherwise realpaths that drive back to the desktop
 * folder, and Gradle then refuses to relativize S: against C:.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const realRoot = fs.realpathSync.native(root);
const cli = path.join(
  root,
  'node_modules',
  '@react-native-community',
  'cli',
  'build',
  'bin.js',
);

const output = execFileSync(process.execPath, [cli, 'config'], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
  stdio: ['ignore', 'pipe', 'inherit'],
});

let rewritten = output;
if (realRoot.toLowerCase() !== root.toLowerCase()) {
  const substRoot = root.replace(/[\\/]+$/, '');
  const pairs = [
    [realRoot.replace(/\\/g, '\\\\'), substRoot.replace(/\\/g, '\\\\')],
    [realRoot.replace(/\\/g, '/'), substRoot.replace(/\\/g, '/')],
    [realRoot, substRoot],
  ];
  for (const [from, to] of pairs) {
    rewritten = rewritten.split(from).join(to);
  }
}

process.stdout.write(rewritten);
