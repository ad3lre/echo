# Apple development instructions

Read the [canonical contributor charter](../../docs/overview/agents.md),
[Apple README](README.md), and [development kit guide](../../docs/development/apple-devkit.md).

- Start native investigations with `bun run apple:dev -- doctor` and `scenarios`.
- Build/launch through `apple:dev`; verify `status` before assessing a change.
  A launch result alone is not proof that the expected build/UI is running.
- Reproduce with a deterministic fixture when possible. Extend fixtures using
  real views and injectable dependencies; do not duplicate feature behavior.
- Gather runtime/profiling evidence before changing behavior. Use static-label
  Debug probes and numeric events; never dump sessions, content or credentials.
- State a falsifiable cause, then repeat the same interaction after the change.
  An idle profile and a successful build do not verify a scrolling/UI fix.
- Keep Apps thin and runtime diagnostics in EchoFeatures/Development. Debug-only
  tools must not expose a product menu, restore fixture accounts, or activate in Release.
- Do not modify source files while builds/tests are compiling them.
- Run `bun run apple:dev:test`, `bun run apple:maintainability`, appropriate Swift
  tests, and app builds for affected platforms. Report skipped checks accurately.
- Preserve unrelated local work. `project.yml` owns Xcode configuration; regenerate
  with XcodeGen rather than editing the generated project.
