# 0008. Open source: AGPL-3.0 products, Apache-2.0 libraries, developed in public

- **Decision:** Accepted
- **Implementation:** Implemented
- **Where:** Licences are in every repository, and every repository is developed in public.
- **Area:** Project

## Context

Security tools must be inspectable, and nobody should be locked in. A permissive licence would also let anyone take the products, close them and sell them as a competing service without giving anything back.

## Decision

- Products and their agents (for example `vpn` and `vpn-server`) are published under AGPL-3.0. Anyone may use, change, share and sell them; whoever runs a changed version for others, including as a hosted service, must offer those users the source code under the same licence.
- The libraries every product embeds, `@openasy/ui` and `@openasy/auth`, and this documentation are under Apache-2.0, so anyone can build on them.
- A contribution is under the licence of the repository it goes into, and its author signs it off (Developer Certificate of Origin). There is no contributor licence agreement: nothing is ever sold under another licence, so nobody has to hand over more.
- "OpenAsy" and its logo are trademarks. Neither licence grants the right to use them; forks must use another name.
- Issues, roadmaps and decisions (these ADRs) are public. Changes go through pull requests.
- One SECURITY.md covers every repository. Vulnerabilities are reported privately on GitHub, and it says how soon they are answered.
- Every product says what it is built on. Its About page, and the help menu in its top bar, name its version and licence, link to its source code, and list the open-source software it uses with each one's version and licence, read from the build so the list never falls behind.

## Consequences

- No closed "enterprise edition" features and no licence keys. The code is the same for everyone.
- The products are free. The project is funded by support plans (Standard and Enterprise), which teams buy only if they want support. Paying never unlocks code.
- Versions released before this decision (`@openasy/ui` 0.1.0, `vpn-manager` 0.1.0, now `vpn`) keep the licence they were released under.
