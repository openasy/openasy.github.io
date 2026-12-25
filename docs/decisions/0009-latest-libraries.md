# 0009. Current, supported libraries

- **Decision:** Accepted
- **Implementation:** Implemented
- **Where:** Dependabot runs on every repository. In every product, agent and server, and in `@openasy/ui`, `@openasy/auth` and the code style, CI merges its minor and patch updates.
- **Area:** Engineering

## Context

Old dependencies are the most common source of vulnerabilities, and upgrades get harder the longer they wait. A brand-new major, on the other hand, often has bugs and is not yet supported by the libraries around it.

## Decision

- We use versions that are current and supported by their maintainers (today: React 19, Vite 8, Tailwind CSS 4, TypeScript 7, Storybook 11, Vitest 5). Nothing past its end of life.
- Node.js: only LTS releases (today: Node 26).
- A new major is adopted once it has had its first patch release and the libraries we depend on support it, not on the day it ships.
- An update bot opens one pull request a week for the minor and patch updates of each kind, such as npm packages or base images, with versions at least three days old. It merges by itself when CI passes. Security updates come at once.
- A new major has a pull request of its own and waits for a maintainer. So do updates of the GitHub Actions, since the token CI merges with may not change workflows.
- We do not add a dependency for something a few lines of code can do.

## Consequences

- Users on old browsers or runtimes are not supported.
- We are usually a few weeks behind a new major, never years.
