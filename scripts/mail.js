const { spawnSync } = require('node:child_process');
const path = require('node:path');

const [action, ...extraArgs] = process.argv.slice(2);
const usage = 'Usage: node scripts/mail.js <up|stop>';

if (!['up', 'stop'].includes(action) || extraArgs.length > 0) {
  console.error(usage);
  process.exit(1);
}

const args = action === 'up' ? ['compose', 'up', '-d', 'mailpit'] : ['compose', 'stop', 'mailpit'];
const result = spawnSync('docker', args, {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit'
});

if (result.error) {
  if (result.error.code === 'ENOENT') {
    console.error('Docker was not found. Install Docker Desktop and ensure the docker command is on PATH.');
  } else {
    console.error(result.error.message);
  }
  process.exit(1);
}

process.exitCode = result.status ?? 1;