# 0074. Access: who has which role in every product, in one file

- **Decision:** Accepted
- **Implementation:** In progress
- **Where:** `@openasy/auth` 0.12.0 and later: `OPENASY_ACCESS` names the file, and Settings, Members shows the rule each role comes from. Rules for part of a product (`where`) are not built yet.
- **Area:** Security

## Context

Roles are per product (ADR 0003). An install with many products therefore had as many places to give someone a role: the Members page of each, or a role mapping of the sign-in provider's groups in each. Nobody could read in one place who may do what, a change had no review, and someone who left a team kept a role wherever it was forgotten.

The hosts, endpoints and repositories already come from files every product reads (ADR 0052). Who may use the products fits the same way of working.

## Decision

- **One YAML file, named in `OPENASY_ACCESS`, the same for every product.** An install keeps it in `inventory/access.yaml`. It holds no secret, so it can be kept in git and a change reviewed like code. Without the variable, a product keeps its roles itself, as before.
- **A rule gives a role to a group or a person.** It names either `group` or `person` (an email address), the `products` (a list of product ids, or `"*"` for all) and the `role`. There are no rules that take a role away: the highest role any rule gives wins.
- **The file is the only way in while it is used.** Inviting people, changing roles and the provider's role mapping are refused, and Members shows the rule behind each role. A product with users, such as Identity, still invites people as `user`. Disabling someone at once and API tokens stay in the product.
- **Groups come from the sign-in provider,** by the names it sends, so the file works with Identity, Keycloak, Entra ID or any other provider. The groups of the last sign-in are kept, so a change to the file reaches people without a new sign-in.
- **A change applies within a minute.** People the file leaves out are disabled and signed out, and a token with more than its creator's role is revoked.
- **A mistake changes nothing.** The whole file is checked by every product, an unknown field is an error, and each product must have an owner in it. A file that fails leaves its last good version in place, and Members says what to fix.

```yaml
access:
  - person: ayse@example.com
    products: "*"
    role: owner
  - group: ops
    products: [infra, logs, uptime]
    role: editor
```

## Consequences

- Who may do what in the whole install is one file, and its history is the history of access.
- Whoever can change the file can make themselves an owner of every product, so it needs the same care as the install's keys.
- Groups are as fresh as the last sign-in: someone removed from a group at the provider keeps its role until they sign in again. Identity is the exception, since it keeps the groups itself. To shut someone out at once, disable them.
- `where`, to limit a rule to some hosts or endpoints, is refused until it is built, rather than giving more than the rule says.
