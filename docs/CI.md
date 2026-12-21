# CI and integrations

unslopped is built to be a gate: `0` means below threshold, `1` means at/above it, `2` means the gate itself is misconfigured. Nothing else is needed — no Node dependencies, no service, no token.

## GitHub Actions — generated workflow

`unslopped init --ci` writes `.github/workflows/unslopped.yml`:

```yaml
name: unslopped
on:
  push:
    branches: [main]
  pull_request:
jobs:
  slop-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Audit UI slop
        run: npx -y unslopped-cli audit . --format markdown --output unslopped-report.md
      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: unslopped-report
          path: unslopped-report.md
```

If the audit fails, the job stops at that step and the report is still uploaded (`if: always()`).

## GitHub Actions — composite action

This repository is also a composite action (`action.yml`), so you can call it directly without installing anything:

```yaml
- uses: happergudroe-lang/unslopped@main
  with:
    path: src                 # file or folder, default '.'
    threshold: 25             # empty = config or default
    format: markdown          # console | json | markdown | html | sarif
    output: unslopped-report.md
    args: --baseline          # any extra CLI arguments
```

## SARIF and GitHub Code Scanning

```yaml
permissions:
  security-events: write
steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-node@v4
    with: { node-version: 20 }
  - run: npx -y unslopped-cli audit . -f sarif -o unslopped.sarif || true
  - uses: github/codeql-action/upload-sarif@v3
    with:
      sarif_file: unslopped.sarif
      category: unslopped
```

Every stored hit becomes a SARIF `result` with `ruleId`, level (`error` for weight ≥ 4, `warning` otherwise), the tip as message, `artifactLocation.uri`, `region.startLine/startColumn/snippet` and a stable `partialFingerprints['unslopped/v1']`. All enabled rules are described in `runs[0].tool.driver.rules`. Run properties carry `slopScore`, `grade`, `verdict`, `threshold`, `filesScanned`.

## Baseline in CI (ratchet)

For a codebase with existing debt, fail only on new slop:

```yaml
- run: npx -y unslopped-cli audit . --baseline
```

Commit `.unslopped-baseline.json`. Refresh it deliberately when paying debt down:

```bash
npx unslopped-cli audit . --write-baseline
git add .unslopped-baseline.json && git commit -m "chore: refresh unslopped baseline"
```

Note that fingerprints include the text of the line, so any edit to a grandfathered line re-judges that line. That is intentional — reformatting a hero headline should not carry its old sin forever.

## GitLab CI

```yaml
unslopped:
  image: node:20
  script:
    - npx -y unslopped-cli audit . --format markdown --output unslopped-report.md
  artifacts:
    when: always
    paths: [unslopped-report.md]
```

## Pre-commit hook (optional, zero dependencies)

```bash
#!/bin/sh
# .git/hooks/pre-commit
npx -y unslopped-cli audit . --quiet || {
  echo "unslopped: UI slop score above threshold. Run 'npx unslopped-cli audit .' for details."
  exit 1
}
```

Most teams prefer CI only, or a hook limited to a `--baseline` ratchet so untouched legacy files never block commits.

## Any CI system

```bash
npx -y unslopped-cli audit . --format json --output unslopped.json
echo "exit=$?"   # 0 pass, 1 fail, 2 usage/config error
```

`--format json` is the stable machine interface (`schemaVersion: 2`). Console output is for humans on a TTY; pipe-safe formats (`json`, `markdown`, `sarif`, `html`) never mix log lines into stdout when `--output` is used.
