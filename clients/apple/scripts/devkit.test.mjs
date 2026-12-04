import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  parseArgs,
  buildPlan,
  scenarios,
  writeJSON,
  readJSON,
  sourceIdentity,
  verifySession,
  processIdentity,
  sha,
  platformConfig,
} from './devkit/core.mjs';
import { verifyBuildReceipt } from './devkit/build.mjs';
import { launch } from './devkit/session.mjs';

const id = '12345678-1234-1234-1234-123456789abc';

describe('Apple devkit command contract', () => {
  test('rejects invalid options and unbounded capture durations', () => {
    for (const args of [
      ['wat'],
      ['build', '--platform', 'watch'],
      ['capture', '--seconds', '0'],
      ['capture', '--seconds', '61'],
      ['capture', '--seconds', 'NaN'],
      ['launch', '--wat'],
      ['launch', '--scenario'],
      ['status', '--session', '../other'],
      ['launch', '--device', 'booted'],
    ]) {
      expect(() => parseArgs(args)).toThrow();
    }
  });
  test('builds select explicit SDK, scheme, configuration and artifact directory', () => {
    const ios = buildPlan('ios');
    expect(ios).toContain('EchoiOS');
    expect(ios).toContain('iphonesimulator');
    expect(ios).toContain('generic/platform=iOS Simulator');
    expect(buildPlan('macos')).toContain('EchoMacOS');
    expect(ios).toContain('Debug');
    expect(platformConfig('ios').bundleID).toBe('com.echo.ios.adelmac');
  });
  test('CLI and runtime share one fixture catalog', () => {
    const catalog = scenarios();
    expect(new Set(catalog.map((scenario) => scenario.id)).size).toBe(
      catalog.length,
    );
    expect(
      catalog.some(
        (scenario) => scenario.id === 'markdown-long' && scenario.rows === 200,
      ),
    ).toBe(true);
  });
  test('launch validates scenarios and requires explicit iOS target before executing tools', async () => {
    await expect(
      launch(parseArgs(['launch', '--scenario', 'missing', '--dry-run'])),
    ).rejects.toThrow('Unknown scenario');
    await expect(
      launch(parseArgs(['launch', '--platform', 'ios', '--dry-run'])),
    ).rejects.toThrow('--device');
    expect(
      await launch(
        parseArgs(['launch', '--scenario', 'controls', '--dry-run']),
      ),
    ).toMatchObject({ scenario: 'controls', rebuild: true });
  });
  test('identity check refuses exited processes instead of controlling another app', () => {
    expect(() =>
      verifySession({ pid: 2147483647, processIdentity: 'not running' }),
    ).toThrow('exited');
  });
  test('artifact JSON is atomically readable in paths containing spaces', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'echo devkit '));
    try {
      const file = path.join(directory, 'nested', 'state.json');
      writeJSON(file, { sessionID: id });
      expect(readJSON(file)).toEqual({ sessionID: id });
      expect(fs.existsSync(`${file}.tmp`)).toBe(false);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
  test('source identity includes untracked Apple implementation files', () => {
    const identity = sourceIdentity();
    expect(identity.sourceFingerprint).toMatch(/^[a-f0-9]{64}$/);
    expect(identity.inputCount).toBeGreaterThan(100);
  });
  test('stale sources and overwritten Debug dylibs invalidate a receipt', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'echo binary '));
    try {
      const file = path.join(directory, 'Echo.debug.dylib');
      fs.writeFileSync(file, 'first build');
      const receipt = {
        sourceFingerprint: 'source-a',
        artifacts: [{ file, sha256: sha(file) }],
      };
      expect(verifyBuildReceipt(receipt, 'source-a')).toBe(receipt);
      expect(() => verifyBuildReceipt(receipt, 'source-b')).toThrow(
        'Sources differ',
      );
      fs.writeFileSync(file, 'another build');
      expect(() => verifyBuildReceipt(receipt, 'source-a')).toThrow(
        'binaries changed',
      );
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
  test('runtime state must match the session, process and build', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'echo runtime '));
    try {
      const session = {
        id,
        pid: process.pid,
        processIdentity: processIdentity(process.pid),
        runtimeDirectory: directory,
        build: { id: 'known-build' },
      };
      expect(verifySession(session, true)).toBeNull();
      expect(() => verifySession(session)).toThrow('not ready');
      writeJSON(path.join(directory, 'state.json'), {
        sessionID: id,
        pid: process.pid,
        buildID: 'known-build',
      });
      expect(verifySession(session).buildID).toBe('known-build');
      writeJSON(path.join(directory, 'state.json'), {
        sessionID: id,
        pid: process.pid,
        buildID: 'different-build',
      });
      expect(() => verifySession(session)).toThrow('does not match');
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
  test('entrypoint failures are structured JSON with nonzero exit', () => {
    const result = spawnSync(
      process.execPath,
      [
        new URL('./devkit.mjs', import.meta.url).pathname,
        'capture',
        '--seconds',
        '999',
      ],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ ok: false });
  });
});
