// Trying one product on this computer: the two lines on the home page. Only released products that start with nothing
// but a key belong here. No React here; the images come from the product list.
import { PRODUCTS } from "@openasy/ui";
import { statusFor } from "./status";

export const TRY_PRODUCTS = [
  { id: "uptime", page: "checks", caption: "HTTP, TCP, DNS and TLS checks run from where your users are, with a public status page." },
  { id: "logs", page: "explorer", caption: "Every host's lines in one place, searched as they arrive." },
  { id: "metrics", page: "dashboard", caption: "Metrics from OpenTelemetry and Prometheus exporters, with dashboards and service levels." },
  { id: "siem", page: "signals", caption: "Sigma rules over your security events; a signal opens as an incident." },
  { id: "vpn", page: "sessions", caption: "Who is connected right now, from where, and a way to end any session." },
  { id: "identity", page: "people", caption: "One sign-in for every product, with passkeys and the groups that give roles." },
] as const;

export type TryProduct = (typeof TRY_PRODUCTS)[number]["id"];

/** The key seals sign-in secrets (ADR 0021). The data is in a volume that --rm deletes, and the port is open to this computer only. */
export const tryCommand = (id: TryProduct) =>
  [
    "openssl rand -hex 32 > openasy-kek",
    "docker run --rm -p 127.0.0.1:8080:8080 \\",
    '  -v "$PWD/openasy-kek:/run/secrets/openasy-kek:ro" \\',
    `  ${PRODUCTS[id].image}:${statusFor(id).version}`,
  ].join("\n");
