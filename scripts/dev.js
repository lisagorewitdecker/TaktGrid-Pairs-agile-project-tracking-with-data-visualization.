const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const readline = require('node:readline');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const shell = process.platform === 'win32';

let shuttingDown = false;
let exitCode = 0;
const children = [];

function configuredPort() {
  if (process.env.PORT !== undefined) {
    return process.env.PORT;
  }

  try {
    const envFile = fs.readFileSync(path.join(backendDir, '.env'), 'utf8');
    const portLine = envFile.match(/^\s*(?:export\s+)?PORT\s*=\s*(.*?)\s*$/m);
    if (portLine) {
      let value = portLine[1].replace(/\s+#.*$/, '').trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      return value;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  return '5000';
}

function validatePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  return port;
}

async function canListen(port, host) {
  const server = net.createServer();
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.once('listening', resolve);
      if (host) {
        server.listen(port, host);
      } else {
        server.listen(port);
      }
    });
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    return true;
  } catch (error) {
    if (server.listening) {
      await new Promise((resolve) => server.close(() => resolve()));
    }
    if (error.code === 'EADDRINUSE' || error.code === 'EACCES') {
      return false;
    }
    throw error;
  }
}

async function isPortAvailable(port) {
  return (await canListen(port)) && canListen(port, '127.0.0.1');
}

async function findApiPort() {
  const requestedPort = validatePort(configuredPort());
  if (await isPortAvailable(requestedPort)) {
    return requestedPort;
  }

  console.warn(`[dev] API port ${requestedPort} is unavailable; looking for a free port.`);
  const firstPort = requestedPort + 1;
  const lastPort = Math.min(65535, requestedPort + 100);
  for (let port = firstPort; port <= lastPort; port += 1) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }

  if (firstPort > lastPort) {
    throw new Error(`API port ${requestedPort} is unavailable, and there are no higher ports to try.`);
  }
  throw new Error(`No free API port found between ${firstPort} and ${lastPort}.`);
}

function stopChildren(signal) {
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null && !child.killed) {
      child.kill(signal);
    }
  }
}

function fail(error, serviceName) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  exitCode = 1;
  console.error(`[${serviceName}] ${error.message}`);
  stopChildren('SIGTERM');
}

function startService(service) {
  const child = spawn(npmCommand, service.args, {
    cwd: service.cwd,
    env: service.env,
    shell,
    stdio: ['inherit', 'pipe', 'pipe']
  });
  children.push(child);

  for (const [stream, output] of [
    [child.stdout, process.stdout],
    [child.stderr, process.stderr]
  ]) {
    const lines = readline.createInterface({ input: stream, crlfDelay: Infinity });
    lines.on('line', (line) => output.write(`[${service.name}] ${line}\n`));
  }

  child.on('error', (error) => fail(error, service.name));
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      shuttingDown = true;
      exitCode = code === 0 && !signal ? 0 : 1;
      stopChildren('SIGTERM');
    }
  });
}

process.on('SIGINT', () => {
  shuttingDown = true;
  exitCode = 130;
  stopChildren('SIGINT');
});

process.on('SIGTERM', () => {
  shuttingDown = true;
  exitCode = 143;
  stopChildren('SIGTERM');
});

async function main() {
  const apiPort = await findApiPort();
  const backendEnv = { ...process.env, PORT: String(apiPort) };
  const frontendEnv = { ...process.env, TAKTGRID_API_PORT: String(apiPort) };
  delete frontendEnv.PORT;

  console.log(`[dev] API available at http://localhost:${apiPort}/api`);
  const services = [
    { name: 'backend', cwd: backendDir, args: ['run', 'dev'], env: backendEnv },
    { name: 'frontend', cwd: path.join(rootDir, 'frontend'), args: ['start'], env: frontendEnv }
  ];
  for (const service of services) {
    startService(service);
  }
}

main().catch((error) => {
  console.error(`[dev] ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
});

process.on('beforeExit', () => {
  process.exitCode = exitCode;
});