import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const appleRoot = fileURLToPath(new URL('../../', import.meta.url));
export const repoRoot = path.resolve(appleRoot, '../..');
export const kitRoot = path.join(appleRoot, 'build/devkit');
export const catalogPath = path.join(
  appleRoot,
  'Modules/EchoFeatures/Resources/Development/scenarios.json',
);
export const commands = new Set([
  'help',
  'doctor',
  'scenarios',
  'build',
  'test',
  'launch',
  'status',
  'logs',
  'stop',
  'capture',
  'profile',
]);
const valueFlags = new Set([
  'platform',
  'device',
  'session',
  'filter',
  'seconds',
  'scenario',
  'template',
]);
const booleanFlags = new Set(['dry-run', 'no-build']);

const commandFlags = {
  help: [],
  doctor: [],
  scenarios: [],
  build: ['platform', 'dry-run'],
  test: ['filter', 'dry-run'],
  launch: ['platform', 'device', 'scenario', 'no-build', 'dry-run'],
  status: ['platform', 'session'],
  logs: ['platform', 'session'],
  stop: ['platform', 'session', 'dry-run'],
  capture: ['platform', 'session', 'seconds', 'dry-run'],
  profile: ['platform', 'session', 'seconds', 'template', 'dry-run'],
};

export function parseArgs(argv) {
  const args = {
    command: argv[0] ?? 'help',
    platform: 'macos',
    seconds: 10,
    scenario: 'app',
  };
  if (!commands.has(args.command))
    throw new Error(`Unknown command: ${args.command}`);
  for (let i = 1; i < argv.length; i++) {
    const flag = argv[i].replace(/^--/, '');
    if (!commandFlags[args.command].includes(flag))
      throw new Error(`--${flag} is not supported by ${args.command}`);
    if (!argv[i].startsWith('--'))
      throw new Error(`Expected option, got ${argv[i]}`);
    if (booleanFlags.has(flag)) args[flag] = true;
    else if (
      valueFlags.has(flag) &&
      argv[i + 1] &&
      !argv[i + 1].startsWith('--')
    )
      args[flag] = argv[++i];
    else throw new Error(`Unknown option or missing value: --${flag}`);
  }
  if (!['macos', 'ios'].includes(args.platform))
    throw new Error('--platform must be macos or ios');
  args.seconds = Number(args.seconds);
  if (!Number.isInteger(args.seconds) || args.seconds < 1 || args.seconds > 60)
    throw new Error('--seconds must be an integer from 1 to 60');
  if (
    args.session &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      args.session,
    )
  )
    throw new Error('--session must be a session UUID');
  if (
    args.device &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      args.device,
    )
  )
    throw new Error('--device must be an explicit simulator UDID');
  return args;
}

export function run(executable, argv = [], options = {}) {
  const result = spawnSync(executable, argv, {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    timeout: 30000,
    ...options,
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      `${executable} failed (${result.status ?? result.error?.code}). ${String(result.stderr ?? '').slice(-2000)}`,
    );
  }
  return String(result.stdout ?? '').trim();
}

export function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
export function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(`${file}.tmp`, file);
}
export function scenarios() {
  return readJSON(catalogPath);
}
export function sha(file) {
  return crypto
    .createHash('sha256')
    .update(fs.readFileSync(file))
    .digest('hex');
}
export function sourceIdentity() {
  const files = run('git', [
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    'clients/apple',
  ])
    .split('\0')
    .filter(
      (file) =>
        /\.(swift|yml|plist|entitlements|xcstrings|json|resolved|pbxproj|xcconfig)$/.test(
          file,
        ) && fs.existsSync(path.join(repoRoot, file)),
    )
    .sort();
  const hash = crypto.createHash('sha256');
  for (const file of files)
    hash
      .update(file)
      .update('\0')
      .update(fs.readFileSync(path.join(repoRoot, file)))
      .update('\0');
  return {
    revision: run('git', ['rev-parse', 'HEAD']),
    sourceFingerprint: hash.digest('hex'),
    inputCount: files.length,
  };
}
export function platformConfig(platform) {
  const ios = platform === 'ios';
  const derived = path.join(kitRoot, `DerivedData-${platform}`);
  return {
    scheme: ios ? 'EchoiOS' : 'EchoMacOS',
    sdk: ios ? 'iphonesimulator' : 'macosx',
    derived,
    app: path.join(
      derived,
      'Build/Products',
      ios ? 'Debug-iphonesimulator' : 'Debug',
      'Echo.app',
    ),
    bundleID: ios ? 'com.echo.ios.adelmac' : 'com.echo.macos',
    receipt: path.join(kitRoot, `build-${platform}.json`),
  };
}
export function buildPlan(platform) {
  const config = platformConfig(platform);
  return [
    '-project',
    path.join(appleRoot, 'EchoApple.xcodeproj'),
    '-scheme',
    config.scheme,
    '-sdk',
    config.sdk,
    '-configuration',
    'Debug',
    '-destination',
    platform === 'ios' ? 'generic/platform=iOS Simulator' : 'platform=macOS',
    '-derivedDataPath',
    config.derived,
    'build',
    'CODE_SIGNING_ALLOWED=NO',
  ];
}
export function processIdentity(pid) {
  try {
    return run('/bin/ps', ['-p', String(pid), '-o', 'lstart=', '-o', 'comm=']);
  } catch {
    return null;
  }
}
export function sessionFile(id) {
  return path.join(kitRoot, 'sessions', `${id}.json`);
}
export function getSession(args) {
  const file = args.session
    ? sessionFile(args.session)
    : path.join(kitRoot, `latest-${args.platform}.json`);
  if (!fs.existsSync(file))
    throw new Error('No devkit session. Run launch, or supply --session UUID.');
  return readJSON(file);
}
export function verifySession(session, allowStarting = false) {
  const identity = processIdentity(session.pid);
  if (!identity || identity !== session.processIdentity)
    throw new Error(
      'Managed process exited or its PID was reused. Launch a new session.',
    );
  const file = path.join(session.runtimeDirectory, 'state.json');
  if (!fs.existsSync(file) && allowStarting) return null;
  if (!fs.existsSync(file))
    throw new Error(
      'Runtime diagnostics are not ready. Inspect the session console log; retry status after launch.',
    );
  const state = readJSON(file);
  if (
    state.sessionID !== session.id ||
    state.pid !== session.pid ||
    state.buildID !== session.build.id
  )
    throw new Error(
      'Runtime identity does not match this session. Refusing to inspect or control another process.',
    );
  return state;
}
