# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 3.1.x | Yes |
| < 3.1 | No |

## Reporting a vulnerability

Please report security issues privately through GitHub Security Advisories:

https://github.com/happergudroe-lang/slopsniff/security/advisories/new

Do not open a public issue for a security report. Include the version, a minimal repro (HTML/CSS or config), and the impact you expect. You can expect an acknowledgement within a few days; fixes are released as a patch version with a note in `CHANGELOG.md`.

## Scope and threat model

slopsniff is a static text auditor. It reads files as text and never renders, evaluates or executes the code it scans. Plugins are the one exception: a plugin is JavaScript loaded into the CLI process from a path or package you pass with `--plugin`, so only load plugins you trust.

Areas worth reporting:

- **Regex denial of service** — a small input that makes a built-in rule's pattern run super-linearly.
- **Path escape** — walking into unexpected directories, following symlinks outside the target, or reading files the target should have excluded.
- **Report injection** — input that breaks out of a text/markdown/HTML report in a way that executes script when the report is opened (the HTML reporter must stay self-contained and must escape scanned content).
- **Config/plugin loading surprise** — a config or plugin resolution that loads code from an untrusted lookup path without being asked.

Out of scope: the quality of UI judgments (this is a heuristic linter), and features that only work on an already-compromised machine.
