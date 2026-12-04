import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  appleRoot,
  kitRoot,
  repoRoot,
  run,
  sourceIdentity,
  platformConfig,
  buildPlan,
  readJSON,
  writeJSON,
  sha,
} from './core.mjs';

export function doctor() {
  const checks = [];
  for (const [name, tool, argv] of [
    ['xcode', 'xcodebuild', ['-version']],
    ['developerDirectory', 'xcode-select', ['-p']],
    ['swift', 'swift', ['--version']],
    ['xcodegen', 'xcodegen', ['--version']],
    [
      'simulators',
      'xcrun',
      ['simctl', 'list', 'devices', 'available', '--json'],
    ],
    ['instruments', 'xcrun', ['xctrace', 'list', 'templates']],
  ]) {
    try {
      checks.push({ name, ok: true, detail: run(tool, argv) });
    } catch (error) {
      checks.push({ name, ok: false, detail: error.message });
    }
  }
  return {
    ok: checks.every((check) => check.ok),
    checks,
    appleRoot,
    artifacts: kitRoot,
  };
}

export function executeLogged(tool, argv, log, timeout = 30 * 60 * 1000) {
  fs.mkdirSync(path.dirname(log), { recursive: true });
  const fd = fs.openSync(log, 'w');
  try {
    run(tool, argv, { stdio: ['ignore', fd, fd], timeout });
  } catch (error) {
    throw new Error(`${tool} failed: ${error.message} Full output: ${log}`);
  } finally {
    fs.closeSync(fd);
  }
}

export function build(args) {
  const argv = buildPlan(args.platform);
  if (args['dry-run']) return { executable: 'xcodebuild', argv };
  const config = platformConfig(args.platform);
  const before = sourceIdentity();
  const id = randomUUID();
  const log = path.join(kitRoot, 'builds', id, 'build.log');
  executeLogged('xcodebuild', argv, log);
  const after = sourceIdentity();
  if (before.sourceFingerprint !== after.sourceFingerprint)
    throw new Error(
      `Sources changed during build. Build again before launching. Log: ${log}`,
    );
  const executable =
    args.platform === 'macos'
      ? path.join(config.app, 'Contents/MacOS/Echo')
      : path.join(config.app, 'Echo');
  // Debug dylibs contain the implementation; fingerprint those as well as the launcher.
  const binaryDirectory = path.dirname(executable);
  const artifacts = fs
    .readdirSync(binaryDirectory)
    .filter((name) => name === 'Echo' || name.endsWith('.dylib'))
    .map((name) => ({
      file: path.join(binaryDirectory, name),
      sha256: sha(path.join(binaryDirectory, name)),
    }));
  const receipt = {
    id,
    platform: args.platform,
    configuration: 'Debug',
    builtAt: new Date().toISOString(),
    ...after,
    app: config.app,
    executable,
    artifacts,
    log,
  };
  writeJSON(config.receipt, receipt);
  return receipt;
}

export function verifiedBuild(args) {
  const file = platformConfig(args.platform).receipt;
  if (!fs.existsSync(file))
    throw new Error('No devkit build receipt. Run build first.');
  const receipt = readJSON(file);
  return verifyBuildReceipt(receipt, sourceIdentity().sourceFingerprint);
}

export function verifyBuildReceipt(receipt, fingerprint) {
  if (receipt.sourceFingerprint !== fingerprint)
    throw new Error(
      'Sources differ from the built inputs. Rebuild before launch.',
    );
  for (const artifact of receipt.artifacts) {
    if (!fs.existsSync(artifact.file) || sha(artifact.file) !== artifact.sha256)
      throw new Error(
        'Built binaries changed since the receipt. Rebuild before launch.',
      );
  }
  return receipt;
}

export function test(args) {
  const argv = ['test', '--package-path', appleRoot, '--no-parallel'];
  if (args.filter) argv.push('--filter', args.filter);
  if (args['dry-run']) return { executable: 'swift', argv };
  const directory = path.join(kitRoot, 'checks', randomUUID());
  const identity = sourceIdentity();
  const steps = [
    ['maintainability', 'bun', ['run', 'apple:maintainability']],
    [
      'devkit',
      'bun',
      ['test', path.join(appleRoot, 'scripts/devkit.test.mjs')],
    ],
    ['swift', 'swift', argv],
  ];
  const results = [];
  for (const [name, tool, command] of steps) {
    const log = path.join(directory, `${name}.log`);
    try {
      executeLogged(tool, command, log);
      results.push({ name, ok: true, log });
    } catch {
      results.push({ name, ok: false, log });
    }
  }
  const report = {
    ok: results.every((result) => result.ok),
    ...identity,
    results,
    scope: args.filter ?? 'all Swift package tests',
    repoRoot,
  };
  writeJSON(path.join(directory, 'report.json'), report);
  return report;
}
