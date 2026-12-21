# CI and integrations

slopsniff is built to be a gate: `0` means below threshold, `1` means at/above it, `2` means the gate itself is misconfigured. Nothing else is needed — no Node dependencies, no service, no token.

## GitHub Actions — generated workflow

`slopsniff init --ci` writes `.github/workflows/slopsniff.yml`:

```yaml
name: slopsniff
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
        run: npx -y slopsniff audit . --format markdown --output slopsniff-report.md
      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: slopsniff-report
          path: slopsniff-report.md
```

If the audit fails, the job stops at that step and the report is still uploaded (`if: always()`).

## GitHub Actions — composite action

This repository is also a composite action (`action.yml`), so you can call it directly without installing anything:

```yaml
- uses: happergudroe-lang/slopsniff@main
  with:
    path: src                 # file or folder, default '.'
    threshold: 25             # empty = config or default
    format: markdown          # console | json | markdown | html | sarif
    output: slopsniff-report.md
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
  - run: npx -y slopsniff audit . -f sarif -o slopsniff.sarif || true
  - uses: github/codeql-action/upload-sarif@v3
    with:
      sarif_file: slopsniff.sarif
      category: slopsniff
```

Every stored hit becomes a SARIF `result` with `ruleId`, level (`error` for weight ≥ 4, `warning` otherwise), the tip as message, `artifactLocation.uri`, `region.startLine/startColumn/snippet` and a stable `partialFingerprints['slopsniff/v1']`. All enabled rules are described in `runs[0].tool.driver.rules`. Run properties carry `slopScore`, `grade`, `verdict`, `threshold`, `filesScanned`.

## Baseline in CI (ratchet)

For a codebase with existing debt, fail only on new slop:

```yaml
- run: npx -y slopsniff audit . --baseline
```

Commit `.slopsniff-baseline.json`. Refresh it deliberately when paying debt down:

```bash
npx slopsniff audit . --write-baseline
git add .slopsniff-baseline.json && git commit -m "chore: refresh slopsniff baseline"
```

Note that fingerprints include the text of the line, so any edit to a grandfathered line re-judges that line. That is intentional — reformatting a hero headline should not carry its old sin forever.

## GitLab CI

```yaml
slopsniff:
  image: node:20
  script:
    - npx -y slopsniff audit . --format markdown --output slopsniff-report.md
  artifacts:
    when: always
    paths: [slopsniff-report.md]
```

## Pre-commit hook (optional, zero dependencies)

```bash
#!/bin/sh
# .git/hooks/pre-commit
npx -y slopsniff audit . --quiet || {
  echo "slopsniff: UI slop score above threshold. Run 'npx slopsniff audit .' for details."
  exit 1
}
```

Most teams prefer CI only, or a hook limited to a `--baseline` ratchet so untouched legacy files never block commits.

## Any CI system

```bash
npx -y slopsniff audit . --format json --output slopsniff.json
echo "exit=$?"   # 0 pass, 1 fail, 2 usage/config error
```

`--format json` is the stable machine interface (`schemaVersion: 2`). Console output is for humans on a TTY; pipe-safe formats (`json`, `markdown`, `sarif`, `html`) never mix log lines into stdout when `--output` is used.
