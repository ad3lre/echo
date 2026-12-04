#!/usr/bin/env bun
import { parseArgs, scenarios } from './devkit/core.mjs';
import { doctor, build, test } from './devkit/build.mjs';
import { launch, status, logs, stop, capture } from './devkit/session.mjs';

const help = {
  usage: 'bun run apple:dev -- COMMAND [OPTIONS]',
  commands: {
    doctor:
      'Report Xcode, Swift, XcodeGen, Instruments templates and available simulators.',
    scenarios:
      'List offline fixtures rendered using real production components.',
    build:
      'Build Debug and save source/binary identity plus full compiler output.',
    test: 'Run maintainability, devkit tests, and Swift tests; --filter limits Swift scope.',
    launch:
      'Build and launch a managed session; --no-build requires a current build receipt.',
    status: 'Verify runtime/process identity and show named layout bounds.',
    logs: 'Read bounded static-label/numeric runtime events as JSON.',
    stop: 'Terminate only an identity-verified devkit session.',
    capture: 'Capture a bounded CPU sample and session diagnostics.',
    profile:
      'Record an Instruments trace; reproduce the interaction while recording.',
  },
  options: [
    '--platform macos|ios',
    '--device SIMULATOR_UDID (required for iOS launch)',
    '--scenario app|SCENARIO_ID',
    '--session UUID',
    '--seconds 1..60',
    '--template NAME',
    '--filter SWIFT_TEST_FILTER',
    '--dry-run',
    '--no-build',
  ],
  docs: 'docs/development/apple-devkit.md',
};

try {
  const args = parseArgs(process.argv.slice(2).filter((arg) => arg !== '--'));
  const handlers = {
    help: () => help,
    doctor,
    scenarios: () => scenarios(),
    build,
    test,
    launch,
    status,
    logs,
    stop,
    capture,
    profile: (options) => capture(options, true),
  };
  const result = await handlers[args.command](args);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result?.ok === false) process.exitCode = 1;
} catch (error) {
  process.stdout.write(
    `${JSON.stringify({ ok: false, error: error.message })}\n`,
  );
  process.exitCode = 1;
}
