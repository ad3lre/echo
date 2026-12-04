# Apple development kit

Use the repository-owned kit for native development and debugging:

```bash
bun run apple:dev -- help
bun run apple:dev -- doctor
bun run apple:dev -- scenarios
```

Every command returns JSON on stdout and a nonzero exit on failure. Long tool
output is saved to the reported log path, not mixed into the JSON. Commands work
from the repository root; artifacts live in gitignored
`clients/apple/build/devkit/`. No additional MCP server or plugin is required.

## What already exists

- Swift package tests under `clients/apple/Tests/`, including URLProtocol-based
  networking fixtures; `bun run apple:test` remains available.
- `apple:e2e`: backend REST + Socket.IO contracts against the local Postgres/API
  stack. This is **not** a native UI or scrolling test.
- `apple:maintainability` and its own tests: source size, dependency direction,
  localization and logging guards.
- XcodeGen (`project.yml`), SwiftUI previews, formatter, and separate iOS/macOS apps.

The kit adds a consistent entry point, verified build/session identities, offline
component scenarios, opt-in runtime diagnostics, and evidence directories.
It reuses these tools rather than replacing the backend harness or test suite.

## Build, launch, and identify the app

```bash
bun run apple:dev -- build --platform macos
bun run apple:dev -- launch --platform macos --scenario controls --no-build
bun run apple:dev -- status --platform macos
bun run apple:dev -- logs --platform macos
```

`launch` builds by default. `--no-build` only works with a matching source
fingerprint and matching binary hashes from a successful kit build. Debug dylibs
are hashed along with the launcher: hashing only the small executable is not
sufficient to identify an Xcode Debug build. Do not edit Swift sources while a
build or test compile is running; the kit rejects builds whose inputs changed.

Build receipts include revision, input fingerprint, configuration, artifact
hashes, and compiler log. The fingerprint covers tracked and untracked Apple
Swift, project, plist, entitlement, catalog, JSON and package-resolution inputs;
it is not a content hash of every binary artwork asset. Changes to artwork
still require a rebuild. After changing `project.yml`, regenerate with
`cd clients/apple && xcodegen generate` before building.

Launch returns a session UUID. Subsequent commands accept `--session UUID`, or
use the last launched session for `--platform`. Sessions have isolated working
and diagnostic directories. Runtime state reports PID, executable path, OS,
scenario, build ID, named container bounds and diagnostic counts. Process start
identity and runtime session/build IDs must match before inspection or termination.
`status` reports whether current sources still match the build and returns a nonzero exit if they differ. A successful
launch does not claim the UI has finished rendering: call `status` after startup.

```bash
bun run apple:dev -- stop --session SESSION_UUID
```

This stops only a verified kit session, including a process that has not produced a runtime snapshot yet (using its recorded process start identity). The kit never kills apps by name,
clears the user's Keychain, deletes caches, or erases simulators.

### iOS Simulator

```bash
bun run apple:dev -- doctor
bun run apple:dev -- build --platform ios
bun run apple:dev -- launch --platform ios --device SIMULATOR_UDID --scenario markdown --no-build
bun run apple:dev -- status --platform ios
```

Choose an available booted simulator UDID from `doctor`. The kit deliberately
rejects the ambiguous `booted` alias. It installs the Debug application and
terminates the previous instance **on that simulator** before launching the new
session. It does not boot devices or target physical phones. Runtime files live
in that simulator application's cache container; the host session records their
location. `launch --dry-run` and `build --dry-run` show plans without building or
launching an application.

## Offline component scenarios

`--scenario app` opens the real application, including its normal authentication
and backend behavior. Other scenarios use an in-memory session store and bypass `EchoRootView`'s session restoration
and backend tasks; they render real components with local fixture inputs:

| Scenario        | Purpose                                                 |
| --------------- | ------------------------------------------------------- |
| `welcome`       | Welcome surface and responsive layout                   |
| `error`         | Error presentation and retry intent                     |
| `markdown`      | Fixed rich-text formatting inputs                       |
| `markdown-long` | 200 stable lazy rows for repeatable scrolling           |
| `controls`      | Deterministic counter interaction and loading indicator |

Fixture controls have stable `development.*` accessibility identifiers, for
example `development.controls.increment` and `development.controls.count`.
The controls scenario must visibly change the count after an increment; a
successful build is not that assertion. Operate native UI using the agent's
available native UI tool or Xcode UI tests. This CLI does not synthesize gestures
or claim a screenshot/interaction has been verified.

The single catalog is
`clients/apple/Modules/EchoFeatures/Resources/Development/scenarios.json`, shared
by CLI discovery and Swift runtime loading. Add feature-specific scenarios to
that catalog and render them in `EchoDevelopmentScenarios.swift`. Use the real
production view and injectable model dependencies, not a second implementation.
Keep IDs stable and fixture data synthetic. For network-dependent features,
reuse the existing URLProtocol harness in tests or introduce a feature-owned
service protocol; do not globally intercept production networking.

These initial scenarios are component fixtures, not full mocked conversations,
account flows, network fault injection, or a media benchmark. Extend the catalog
when a task needs one of those capabilities; do not assume coverage exists.

## Runtime observations and timing

Runtime recording requires both a Debug build and a valid `ECHO_DEV_SESSION`.
Normal launches do not record. Release renders the original content and does
not route to development scenarios. No settings menu is added to the product.

The root records its bounds, scene activity, and authentication booleans. Add
probes at the screen/container boundaries relevant to an investigation:

```swift
featureView
  .echoDevelopmentProbe("settings.content")
```

A probe records global x/y/width/height; it does not impose a frame or alter
alignment. Attach it to the view whose allocation you need to inspect, not just
a larger wrapper. Avoid probes on every cell: instrumentation itself has cost.

For operation events or Instruments intervals, inside EchoFeatures:

```swift
#if DEBUG
  EchoDevelopmentDiagnostics.event("history.request", values: ["count": Double(count)])
  let interval = EchoDevelopmentDiagnostics.begin("history.load")
#endif
// Existing operation; keep its original actor and cancellation behavior.
#if DEBUG
  EchoDevelopmentDiagnostics.end("history.load", interval)
#endif
```

Balance intervals on success, failure and cancellation (use `defer` where
appropriate). Labels must be static; values must be numeric. Do not record
message contents, tokens, passwords, URLs, user IDs, or arbitrary model dumps.
The recorder does not export the process environment. Events are bounded to
1,000, with a dropped-event count, and writes are coalesced over 200 ms and
performed by a background writer. State/event files are atomic individually,
not a transactional pair. Await `recorder.flush()` at a deliberate observation
point if a test needs a settled snapshot.

## Capture evidence before changing behavior

```bash
bun run apple:dev -- capture --platform macos --seconds 10
bun run apple:dev -- profile --platform macos --seconds 20 --template 'Time Profiler'
```

Reproduce the interaction **during** recording. `doctor` lists installed
Instruments templates; select `SwiftUI` or a custom template when available to
investigate view updates and their causes. Capture saves a CPU sample; profile
saves a `.trace` for Instruments and a machine-readable `trace-toc.xml` index. Both retain session/build identity, current
source identity, runtime events/state, and capture logs together. Startup captures can proceed before a runtime snapshot exists; the manifest marks runtime verification false. Failed captures retain partial evidence. Permissions/tool availability failures are reported;
the kit does not disable protections or silently substitute an idle sample.

These sessions are Debug builds. Use them to diagnose causes, not to claim
shipping performance budgets. Confirm performance changes with an optimized
build on the target device using the same interaction, inputs, window size and
cache conditions. Use `xcrun xctrace export --input PATH/profile.trace --xpath EXPRESSION` with the
exported table index to inspect trace data programmatically. Raw traces still require interpretation; this kit does not export frame-time statistics or automatically
attribute a hitch to a particular function.

## Verification and agent workflow

```bash
bun run apple:dev -- test --filter EchoDevelopmentKitTests
bun run apple:dev -- test
bun run apple:dev:test
```

`test` runs maintainability, CLI tests and Swift package tests, keeps all logs,
and writes a report. A filter narrows Swift tests only; it does not imply the
whole suite passed. It does not build the apps: run `build` for each affected
platform as well. Formatting remains the existing `swift-format` workflow.

For every bug investigation:

1. Run `doctor`; select the actual platform/device and a reproducible scenario.
2. Verify running identity with `status`. Record inputs and the expected behavior.
3. Observe the failure. Use diagnostics or a relevant trace to distinguish causes.
4. State a concrete hypothesis and the observation that could disprove it.
5. Change the owning layer. Repeat the same scenario and compare evidence.
6. Report separately: compilation, tests, observed behavior, and performance.
   Name anything not verified and the concrete reason.

Do not infer coordinate inversion from a screenshot, smoothness from a build,
or a scrolling bottleneck from an idle CPU sample. Do not keep stacking layout
workarounds when measurements disagree with the hypothesis. If the needed state
is not observable, add a targeted probe or fixture before changing behavior.
See the [contributor charter](../overview/agents.md) for canonical debugging and
layer responsibilities.
