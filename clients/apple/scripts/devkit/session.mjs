import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  kitRoot,
  run,
  readJSON,
  writeJSON,
  scenarios,
  sourceIdentity,
  platformConfig,
  processIdentity,
  sessionFile,
  getSession,
  verifySession,
} from './core.mjs';
import { build, verifiedBuild, executeLogged } from './build.mjs';

export function simulatorDevice(device) {
  if (!device)
    throw new Error(
      'iOS launch requires --device UDID. Choose one from doctor; no implicit booted device.',
    );
  const devices = Object.values(
    JSON.parse(
      run('xcrun', ['simctl', 'list', 'devices', 'available', '--json']),
    ).devices,
  ).flat();
  const selected = devices.find((candidate) => candidate.udid === device);
  if (!selected || selected.state !== 'Booted')
    throw new Error(
      'Select an available, booted simulator UDID. The devkit does not boot or erase devices implicitly.',
    );
  return selected;
}

export async function launch(args) {
  if (
    args.scenario !== 'app' &&
    !scenarios().some((scenario) => scenario.id === args.scenario)
  )
    throw new Error(`Unknown scenario: ${args.scenario}. Run scenarios.`);
  if (args.platform === 'ios' && !args.device)
    throw new Error('iOS launch requires --device UDID.');
  if (args['dry-run'])
    return {
      platform: args.platform,
      scenario: args.scenario,
      device: args.device ?? null,
      rebuild: !args['no-build'],
      diagnostics: 'Debug only, numeric/static labels, session-scoped',
    };
  if (args.platform === 'ios') simulatorDevice(args.device);
  if (!args['no-build']) build(args);
  const receipt = verifiedBuild(args);
  const id = randomUUID();
  const directory = path.join(kitRoot, 'runs', id);
  fs.mkdirSync(directory, { recursive: true });
  const consoleLog = path.join(directory, 'console.log');
  const environment = {
    ECHO_DEV_SESSION: id,
    ECHO_DEV_BUILD_ID: receipt.id,
    ECHO_DEV_SCENARIO: args.scenario,
  };
  let runtimeDirectory = path.join(directory, 'runtime');
  let pid;
  if (args.platform === 'ios') {
    const config = platformConfig(args.platform);
    run('xcrun', ['simctl', 'install', args.device, receipt.app]);
    const childEnv = Object.fromEntries(
      Object.entries(environment).map(([key, value]) => [
        `SIMCTL_CHILD_${key}`,
        value,
      ]),
    );
    const container = run('xcrun', [
      'simctl',
      'get_app_container',
      args.device,
      config.bundleID,
      'data',
    ]);
    runtimeDirectory = path.join(
      container,
      'Library/Caches/EchoDevelopment',
      id,
    );
    const output = run(
      'xcrun',
      [
        'simctl',
        'launch',
        '--terminate-running-process',
        `--stdout=${consoleLog}`,
        `--stderr=${consoleLog}`,
        args.device,
        config.bundleID,
      ],
      { env: { ...process.env, ...childEnv } },
    );
    pid = Number(output.match(/:\s*(\d+)\s*$/)?.[1]);
  } else {
    const fd = fs.openSync(consoleLog, 'a');
    try {
      const child = spawn(receipt.executable, [], {
        cwd: directory,
        detached: true,
        stdio: ['ignore', fd, fd],
        env: {
          ...process.env,
          ...environment,
          ECHO_DEV_OUTPUT: runtimeDirectory,
        },
      });
      await new Promise((resolve, reject) => {
        child.once('spawn', resolve);
        child.once('error', reject);
      });
      pid = child.pid;
      child.unref();
    } finally {
      fs.closeSync(fd);
    }
  }
  if (!Number.isInteger(pid) || pid <= 0)
    throw new Error('Launch did not return a valid process ID.');
  const identity = processIdentity(pid);
  if (!identity)
    throw new Error(`Application exited during launch. Console: ${consoleLog}`);
  const session = {
    id,
    pid,
    platform: args.platform,
    scenario: args.scenario,
    device: args.device ?? null,
    launchedAt: new Date().toISOString(),
    processIdentity: identity,
    runtimeDirectory,
    consoleLog,
    build: receipt,
  };
  writeJSON(sessionFile(id), session);
  writeJSON(path.join(kitRoot, `latest-${args.platform}.json`), session);
  return {
    ...session,
    runtimeVerified: false,
    next: `bun run apple:dev -- status --session ${id}`,
  };
}

export function status(args) {
  const session = getSession(args);
  const state = verifySession(session);
  const sourcesMatchBuild =
    sourceIdentity().sourceFingerprint === session.build.sourceFingerprint;
  return {
    ok: sourcesMatchBuild,
    runtimeVerified: true,
    session,
    state,
    sourcesMatchBuild,
  };
}

export function logs(args) {
  const session = getSession(args);
  verifySession(session);
  const file = path.join(session.runtimeDirectory, 'events.jsonl');
  return {
    sessionID: session.id,
    events: fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map(JSON.parse),
  };
}

export function stop(args) {
  const session = getSession(args);
  verifySession(session, true);
  if (args['dry-run'])
    return { pid: session.pid, action: 'terminate verified devkit process' };
  if (session.platform === 'ios')
    run('xcrun', [
      'simctl',
      'terminate',
      session.device,
      platformConfig('ios').bundleID,
    ]);
  else process.kill(session.pid, 'SIGTERM');
  return { stopped: true, sessionID: session.id, pid: session.pid };
}

export function capture(args, profile = false) {
  const session = getSession(args);
  const state = verifySession(session, true);
  const directory = path.join(kitRoot, 'evidence', randomUUID());
  const argv = profile
    ? [
        'xctrace',
        'record',
        '--template',
        args.template ?? 'Time Profiler',
        '--attach',
        String(session.pid),
        '--time-limit',
        `${args.seconds}s`,
        '--output',
        path.join(directory, 'profile.trace'),
      ]
    : [
        String(session.pid),
        String(args.seconds),
        '-file',
        path.join(directory, 'sample.txt'),
      ];
  if (args['dry-run'])
    return { executable: profile ? 'xcrun' : '/usr/bin/sample', argv };
  fs.mkdirSync(directory, { recursive: true });
  writeJSON(path.join(directory, 'manifest.json'), {
    schemaVersion: 1,
    runtimeVerified: state !== null,
    session,
    state,
    capturedAt: new Date().toISOString(),
    currentSources: sourceIdentity(),
    operation: profile ? 'profile' : 'sample',
    seconds: args.seconds,
    argv,
    configuration: 'Debug',
    interactionVerified: false,
  });
  const log = path.join(directory, 'capture.log');
  let failure;
  try {
    executeLogged(
      profile ? 'xcrun' : '/usr/bin/sample',
      argv,
      log,
      (args.seconds + 60) * 1000,
    );
  } catch (error) {
    failure = error.message;
  }
  if (profile && !failure) {
    try {
      executeLogged(
        'xcrun',
        [
          'xctrace',
          'export',
          '--input',
          path.join(directory, 'profile.trace'),
          '--toc',
          '--output',
          path.join(directory, 'trace-toc.xml'),
        ],
        path.join(directory, 'export.log'),
        60000,
      );
    } catch (error) {
      failure = error.message;
    }
  }
  for (const file of ['state.json', 'events.jsonl']) {
    const source = path.join(session.runtimeDirectory, file);
    if (fs.existsSync(source))
      fs.copyFileSync(source, path.join(directory, file));
  }
  if (failure)
    throw new Error(`${failure}. Partial evidence retained: ${directory}`);
  return {
    ok: true,
    directory,
    log,
    interactionVerified: false,
    note: 'Reproduce the interaction during capture; an idle trace does not validate it. Debug traces are diagnostic, not shipping performance budgets.',
  };
}
