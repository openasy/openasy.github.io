# 0015. Your data stays yours

- **Decision:** Accepted
- **Implementation:** In progress
- **Where:** No telemetry in any product and nothing loaded from a CDN. By default Expenses and Invoices read exchange rates from TCMB, Passwords sends the first five characters of a password's SHA-1 hash to Have I Been Pwned (`PASSWORDS_LEAK_CHECK=false` turns it off), Attack Surface searches crt.sh (`ATTACK_SURFACE_CT_URL=off`) and Analytics downloads a location database (`ANALYTICS_GEOIP=off`). Export and delete for a person are not built in every product yet.
- **Area:** Privacy

## Context

Security and operations data is among the most sensitive data a company has.

## Decision

- No telemetry, no phone-home, no external fonts or CDNs at runtime.
- A product goes outside only for a feature that looks something up there, documents it, and keeps working without it, so it can run on a closed network.
- Every product has retention settings and can export or delete data about a person (GDPR Art. 15 and 17).

## Consequences

- The Assistant runs a model inside your network and is read-only.

## Where you can see it

- [Assistant sources](https://openasy.github.io/ui/?path=/story/products-assistant--sources)
