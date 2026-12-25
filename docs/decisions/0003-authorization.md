# 0003. Authorization: per-product roles and scoped tokens

- **Decision:** Accepted
- **Implementation:** In progress
- **Where:** `@openasy/auth`, used by every product: the four roles per product, IdP groups mapped to roles, API tokens with one role and an expiry, new members invited as Viewers by default. Denied requests go to the audit log (ADR 0013) with each product's next release.
- **Area:** Security

## Context

Being an admin in Logs must not make you an admin in Access or Secrets.

## Decision

- Roles are per product: Owner, Admin, Editor and Viewer. There are no custom roles: four roles that mean the same everywhere are easier to review, and the access file (ADR 0074) already gives each group the role it needs in each product.
- Groups from the identity provider can be mapped to roles, so access follows HR changes.
- API tokens are scoped to a product, one role and an expiry date. There are no all-powerful tokens.
- Least privilege is the default: new members are Viewers.

## Consequences

- Every action in the UI and API checks a role, and every denied action is logged.

## Where you can see it

- [Settings → Members (any product)](https://openasy.github.io/ui/?path=/story/products-vpn--settings)
