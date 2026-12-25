// Starts this install and connects its products, with one command in the folder that holds compose.yaml:
//
//   docker compose run --rm setup
//
// It starts the products, makes each one's owner, adds every product to Identity, gives each agent its one-time token,
// does the first start of the servers behind Mail, Calendar, Files and Chat, and prints one link: the one you choose
// your password with. Safe to run again: it does only what is not done yet, so it also connects a product added later.
//
// It drives Docker through its socket while it runs, and is gone afterwards. What it must remember is in
// keys/setup-state.json, next to the other keys. Written for the folder made at openasy.com/install.
import { execFile } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

// ---- What this install has ----------------------------------------------------------------------------------------

// Each product is a file in products/ (ADR 0054). What setup needs to know of a container is on its x-openasy line: a
// product's name, address and Identity template, and which of its keys take a one-time token.
interface Product {
  name: string;
  service: string;
  url: string;
  file: string;
  template?: string;
}
interface Target {
  file: string;
  service: string;
  key: string;
}
const SERVICE = /^ {2}([a-z0-9][a-z0-9-]*):\s*$/;
const text = readFileSync("compose.yaml", "utf8");
const products: Product[] = [];
const services = new Set<string>();
const targets: Record<string, Target[]> = {};
for (const file of ["compose.yaml", ...[...text.matchAll(/^ {2}- \{ path: (products\/[a-z0-9-]+\.yaml)/gm)].map((m) => m[1]!)]) {
  let service = "";
  for (const line of readFileSync(file, "utf8").split("\nvolumes:\n")[0]!.split("\n")) {
    const s = SERVICE.exec(line)?.[1];
    if (s) services.add((service = s));
    const x = /^ {4}x-openasy: (\{.*\})/.exec(line.replace(/\s{2,}#.*$/, ""));
    if (!x) continue;
    const meta = JSON.parse(x[1]!) as { name?: string; url?: string; template?: string; fills?: Record<string, string> };
    if (meta.url) products.push({ name: meta.name ?? service, service, url: meta.url, file, ...(meta.template && { template: meta.template }) });
    for (const [key, name] of Object.entries(meta.fills ?? {})) (targets[name] ??= []).push({ file, service, key });
  }
}
services.delete("setup");
const signIn = readFileSync("sign-in.env", "utf8");
const identity = /^OPENASY_OIDC_PROVIDER=openasy-identity$/m.test(signIn) ? products.find((p) => p.service === "identity") : undefined;
const internal = /^\s*local_certs$/m.test(existsSync("config/Caddyfile") ? readFileSync("config/Caddyfile", "utf8") : "");

/** Products that wait for something only a person can make. */
const waiting = new Set<string>();

// ---- What it remembers --------------------------------------------------------------------------------------------

const STATE = "keys/setup-state.json";
interface Entry {
  /** The password setup made for the owner, until the owner chooses their own. */
  password?: string;
  totp?: string;
  token?: string;
  done?: boolean;
}
const state: { owner?: string; products: Record<string, Entry> } = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { products: {} };
const save = () => writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
const entry = (p: Product) => (state.products[p.service] ??= {});

// ---- The lines of a product's file --------------------------------------------------------------------------------

/** A value as YAML reads it back as the same text, and compose leaves alone: anything unusual is quoted, $ doubled. */
const yamlValue = (v: string) =>
  /^[A-Za-z0-9_./@+=,~][A-Za-z0-9_./@+=,~:-]*$/.test(v) && !v.endsWith(":") && !/^(true|false|yes|no|on|off|null|[-+]?[0-9][0-9._]*(e[0-9]+)?)$/i.test(v)
    ? v
    : JSON.stringify(v).replaceAll("$", () => "$$");
const block = (lines: string[], service: string) => {
  const start = lines.findIndex((l) => l === `  ${service}:`);
  if (start < 0) throw new Error(`There is no ${service} in its file.`);
  let end = start + 1;
  while (end < lines.length && !/^ {0,2}[a-z]/.test(lines[end]!)) end++;
  return { start, end };
};
/** One key of a service's environment, or undefined when it is empty or not set. */
function readKey(t: Target): string | undefined {
  const lines = readFileSync(t.file, "utf8").split("\n");
  const { start, end } = block(lines, t.service);
  const line = lines.slice(start, end).find((l) => l.startsWith(`      ${t.key}: `));
  const v = line
    ?.slice(t.key.length + 8)
    .replace(/\s{2,}#.*$/, "")
    .trim();
  if (!v) return undefined;
  return (v.startsWith('"') ? (JSON.parse(v) as string).replaceAll("$$", "$") : v) || undefined;
}
/** Sets a key of a service's environment, in place of its line or its commented-out example. */
function writeKey(t: Target, value: string) {
  const lines = readFileSync(t.file, "utf8").split("\n");
  const { start, end } = block(lines, t.service);
  const at = lines.findIndex((l, i) => i > start && i < end && (l.startsWith(`      ${t.key}:`) || l.startsWith(`      # ${t.key}:`)));
  const line = `      ${t.key}: ${yamlValue(value)}`;
  if (at >= 0) lines[at] = line;
  else lines.splice(lines.findIndex((l, i) => i > start && i < end && l === "    environment:") + 1, 0, line);
  writeFileSync(t.file, lines.join("\n"));
}

// ---- Docker, and each product's API -------------------------------------------------------------------------------

const say = (line = "") => console.log(line);
const done = (line: string) => say(`\x1b[32m✓\x1b[0m ${line}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
class Stop extends Error {}

function compose(...args: string[]): Promise<string> {
  return new Promise((resolve, reject) =>
    execFile("docker", ["compose", "--progress", "quiet", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }, (err, out, errors) =>
      err
        ? reject(
            Object.assign(new Stop(`docker compose ${args.filter((a) => !a.includes("=")).join(" ")} failed:\n${(errors || out || err.message).trim()}`), {
              status: err.code,
            }),
          )
        : resolve(out),
    ),
  );
}
const has = (service: string) => services.has(service);

function totp(secret: string) {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac("sha1", Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2))))
    .update(counter)
    .digest();
  return String((mac.readUInt32BE(mac[19]! & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

class Refused extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
type Call = <T = any>(path: string, body?: unknown, method?: string) => Promise<T>;

/** Calls a product inside the compose network, with an API token or as whoever signs in through it. */
function client(p: Product, token?: string): Call {
  const jar = new Map<string, string>();
  return async (path, body, method) => {
    const verb = method ?? (body === undefined ? "GET" : "POST");
    let res: Response | undefined;
    // A product that was just started again may close the connection while it comes up.
    for (let i = 0; !res; i++) {
      try {
        res = await fetch(`http://${p.service}:8080${path}`, {
          method: verb,
          headers: {
            origin: p.url,
            ...(token ? { authorization: `Bearer ${token}` } : { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") }),
            ...(body !== undefined && { "content-type": "application/json" }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch (err) {
        if (i >= 30) throw err;
        await sleep(2000);
      }
    }
    for (const c of res.headers.getSetCookie()) jar.set(c.slice(0, c.indexOf("=")), c.slice(c.indexOf("=") + 1, c.indexOf(";")));
    const answer = await res.text();
    if (!res.ok) throw new Refused(`${p.name} answered ${verb} ${path} with ${res.status}: ${answer.slice(0, 400)}`, res.status);
    return answer ? JSON.parse(answer) : undefined;
  };
}

async function ready(p: Product) {
  for (let i = 0; i < 180; i++) {
    const ok = await fetch(`http://${p.service}:8080/healthz`).then(
      (r) => r.ok,
      () => false,
    );
    if (ok) return;
    await sleep(1000);
  }
  throw new Stop(`${p.name} did not start. Its log says why: docker compose logs ${p.service}`);
}

// ---- The owner ----------------------------------------------------------------------------------------------------

const AUTH = "/api/v1/auth";
const newPassword = () => randomBytes(24).toString("base64url");

async function askOwner(): Promise<string> {
  const given = (state.owner ?? process.env.OPENASY_OWNER ?? "").trim();
  if (given) return given;
  if (!process.stdin.isTTY) throw new Stop("Say who the owner is: docker compose run --rm -e OPENASY_OWNER=you@example.com setup");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const email = (await rl.question("Your email address, for the owner's account: ")).trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return email;
    }
  } finally {
    rl.close();
  }
}

/** Adds an authenticator app: an owner may do nothing before it has one. */
async function addFactor(call: Call): Promise<string> {
  const { secret } = await call<{ secret: string }>(`${AUTH}/me/totp`, {});
  await call(`${AUTH}/me/totp/confirm`, { code: totp(secret) });
  return secret;
}

const signedIn = new Map<Product, Call>();
/** Signed in as the owner, with the password setup made; undefined once the owner has chosen their own. */
async function asOwner(p: Product): Promise<Call | undefined> {
  const e = entry(p);
  const open = signedIn.get(p);
  if (open) return open;
  if (!e.password) return undefined;
  const call = client(p);
  let answer: { status?: string };
  try {
    answer = await call(`${AUTH}/login`, { email: state.owner, password: e.password });
  } catch (err) {
    if (err instanceof Refused && err.status === 401) return undefined;
    throw err;
  }
  if (answer?.status === "mfa-required") {
    if (!e.totp) return undefined;
    // A code works once, so the one this script used a moment ago is refused: then the next one is waited for.
    await call(`${AUTH}/login/mfa`, { code: totp(e.totp) }).catch(async (err) => {
      if (!(err instanceof Refused) || err.status !== 401) throw err;
      await sleep(31_000 - (Date.now() % 30_000));
      return call(`${AUTH}/login/mfa`, { code: totp(e.totp!) });
    });
  } else {
    e.totp = await addFactor(call);
    save();
  }
  signedIn.set(p, call);
  return call;
}

/** Makes the owner with the one-time link of the product's log, so nobody else can. */
async function claim(p: Product) {
  await ready(p);
  const e = entry(p);
  if (e.done || e.token || (await asOwner(p))) return;
  const log = await compose("logs", "--no-log-prefix", p.service);
  const link = [...log.matchAll(/no owner yet.*?"url":"([^"]+)"|"url":"([^"]+)".*?no owner yet/g)].at(-1);
  const url = link?.[1] ?? link?.[2];
  if (!url) {
    // Someone opened its link by hand before: it is theirs, and setup leaves it alone.
    e.done = true;
    return save();
  }
  e.password = newPassword();
  save();
  await client(p)(`${AUTH}/setup`, {
    token: new URL(url).searchParams.get("setup"),
    name: state.owner!.split("@")[0],
    email: state.owner,
    password: e.password,
  });
}

/** An API token of the owner's, for what setup adds in the product. */
async function admin(p: Product, days: number): Promise<Call> {
  const e = entry(p);
  if (e.token) {
    const call = client(p, e.token);
    const known = await call(`${AUTH}/tokens`).then(
      () => true,
      (err) => {
        if (err instanceof Refused && err.status === 401) return false;
        throw err;
      },
    );
    if (known) return call;
    delete e.token;
  }
  const owner = await asOwner(p);
  if (!owner)
    throw new Stop(
      `Setup has no way into ${p.name} any more. Make an API token of the admin role there, under Settings, API tokens,\nand put it in ${STATE} as "token" of "${p.service}". Then run setup again.`,
    );
  e.token = (await owner<{ token: string }>(`${AUTH}/tokens`, { name: "OpenAsy setup", role: "admin", expiresInDays: days })).token;
  save();
  return client(p, e.token);
}

/**
 * The link the owner chooses their password with. A product gives such a link only for someone else's account, so a
 * second owner asks for it and is removed again.
 */
async function ownerLink(p: Product): Promise<string | undefined> {
  const e = entry(p);
  let owner = await asOwner(p);
  if (!owner) return undefined;
  const members = (await owner<{ members: Array<{ id: string; email: string }> }>(`${AUTH}/members`)).members;
  const me = members.find((m) => m.email === state.owner!.toLowerCase())!;
  const HELPER = "setup@openasy.invalid";
  const left = members.find((m) => m.email === HELPER);
  if (left) await owner(`${AUTH}/members/${left.id}`, undefined, "DELETE");
  const made = await owner<{ member: { id: string }; link: string }>(`${AUTH}/members`, { email: HELPER, name: "OpenAsy setup", role: "owner" });
  const helper = client(p);
  const token = new URL(made.link).searchParams.get("link")!;
  await helper(`${AUTH}/links/${token}`, { password: newPassword(), name: "OpenAsy setup" });
  await addFactor(helper);
  const { link } = await helper<{ link: string }>(`${AUTH}/members/${me.id}/reset`, { mfa: true });
  // That ended the owner's session and took its authenticator app.
  delete e.totp;
  save();
  signedIn.delete(p);
  owner = (await asOwner(p))!;
  await owner(`${AUTH}/members/${made.member.id}`, undefined, "DELETE");
  // The owner adds a second factor of their own when they open the link.
  await owner(`${AUTH}/me/totp`, undefined, "DELETE");
  await owner(`${AUTH}/logout`, {});
  signedIn.delete(p);
  delete e.totp;
  save();
  return link;
}

/** With sign-in through Identity, the owner's account here needs no password: nobody keeps the one setup made. */
async function forget(p: Product) {
  const e = entry(p);
  const owner = await asOwner(p);
  if (owner) {
    for (const t of (await owner<{ tokens: Array<{ id: string; name: string }> }>(`${AUTH}/tokens`)).tokens)
      if (t.name === "OpenAsy setup") await owner(`${AUTH}/tokens/${t.id}`, undefined, "DELETE");
    await owner(`${AUTH}/me/totp`, undefined, "DELETE");
    await owner(`${AUTH}/logout`, {});
    signedIn.delete(p);
  }
  state.products[p.service] = { ...(e.token && !owner && { token: e.token }), done: true };
  save();
}

// ---- The steps ----------------------------------------------------------------------------------------------------

/** Caddy's own CA must exist before the products start, and they may read its root certificate, never its keys. */
async function certificates() {
  const again = Object.keys(state.products).length > 0;
  await compose("up", "-d", "caddy");
  // It reads its Caddyfile when it starts, and a product added later has a name of its own in there.
  if (again) await compose("restart", "caddy");
  if (!internal) return;
  for (let i = 0; ; i++) {
    try {
      await compose("exec", "-T", "caddy", "test", "-f", "/data/caddy/pki/authorities/local/root.crt");
      break;
    } catch {
      if (i > 60) throw new Stop("Caddy made no certificate authority. Its log says why: docker compose logs caddy");
      await sleep(1000);
    }
  }
  const open = "cd /data/caddy/pki/authorities/local && chmod o+x /data/caddy/pki /data/caddy/pki/authorities . && chmod o+r root.crt";
  await compose("exec", "-T", "caddy", "sh", "-c", open);
  await compose("cp", "caddy:/data/caddy/pki/authorities/local/root.crt", "config/caddy-root.crt");
}

const ROLES = ["openasy-admins", "openasy-editors", "openasy-viewers"];

/** An application in Identity, made or, when it is there but its secret is not here, given a new secret. */
async function application(id: Call, name: string, body: Record<string, unknown>): Promise<{ id: string; secret: string }> {
  const { applications } = await id<{ applications: Array<{ id: string; name: string }> }>("/api/v1/applications");
  const known = applications.find((a) => a.name === name);
  if (known) return { id: known.id, secret: (await id<{ clientSecret: string }>(`/api/v1/applications/${known.id}/secret`, {})).clientSecret };
  const made = await id<{ application: { id: string }; clientSecret: string }>("/api/v1/applications", { name, everyone: true, ...body });
  return { id: made.application.id, secret: made.clientSecret };
}

async function throughIdentity(idp: Product) {
  const id = await admin(idp, 366);
  const { groups } = await id<{ groups: Array<{ id: string; name: string }> }>("/api/v1/groups");
  const { people } = await id<{ people: Array<{ id: string; email: string }> }>("/api/v1/people");
  const me = people.find((x) => x.email === state.owner!.toLowerCase());
  for (const name of ROLES) {
    if (groups.some((g) => g.name === name)) continue;
    const g = await id<{ id: string }>("/api/v1/groups", { name });
    if (name === "openasy-admins" && me) await id(`/api/v1/groups/${g.id}/members`, { userIds: [me.id] }, "PUT");
  }
  for (const p of products) {
    const own = (key: string) => ({ file: p.file, service: p.service, key });
    if (p === idp || readKey(own("OPENASY_OIDC_CLIENT_SECRET"))) continue;
    const app = await application(
      id,
      p.name,
      // A provider set in the environment has the id sso (@openasy/auth).
      p.template
        ? { template: p.template, url: p.url }
        : { template: "oidc", redirectUris: [`${p.url}/api/v1/auth/oidc/sso/callback`], postLogoutRedirectUris: [p.url] },
    );
    writeKey(own("OPENASY_OIDC_ISSUER"), idp.url);
    writeKey(own("OPENASY_OIDC_CLIENT_ID"), app.id);
    writeKey(own("OPENASY_OIDC_CLIENT_SECRET"), app.secret);
  }
  const key = (name: string) => `keys/${name}`;
  const empty = (name: string) => existsSync(key(name)) && !readFileSync(key(name), "utf8").trim();
  // Chat and Passwords read the company directory from Identity, with a token that may only read.
  if (empty("identity-token")) {
    const owner = await asOwner(idp);
    if (owner) {
      const t = await owner<{ token: string }>(`${AUTH}/tokens`, { name: "Company directory", role: "viewer", expiresInDays: 366 });
      writeFileSync(key("identity-token"), t.token);
    }
  }
  // Element signs people in through Identity, and so does Vaultwarden: each is an application of its own there.
  const SYNAPSE = "config/chat/synapse/homeserver.yaml";
  if (empty("synapse-oidc-secret") && existsSync(SYNAPSE)) {
    const settings = readFileSync(SYNAPSE, "utf8");
    const base = /^public_baseurl: (\S+?)\/?$/m.exec(settings)?.[1];
    const app = await application(id, "Element", { template: "oidc", redirectUris: [`${base}/_synapse/client/oidc/callback`] });
    writeFileSync(
      SYNAPSE,
      settings.replace(/^( +client_id: ).*$/m, (_, start: string) => start + app.id),
    );
    writeFileSync(key("synapse-oidc-secret"), app.secret);
  }
  if (empty("vaultwarden-sso-secret")) {
    const at = (k: string) => ({ file: "products/passwords.yaml", service: "vaultwarden", key: k });
    const app = await application(id, "Vaultwarden", { template: "oidc", redirectUris: [`${readKey(at("DOMAIN"))}/identity/connect/oidc-signin`] });
    writeKey(at("SSO_CLIENT_ID"), app.id);
    writeFileSync(key("vaultwarden-sso-secret"), app.secret);
  }
}

/** The one-time token each agent and VPN server enrols with. */
async function agents() {
  for (const [name, places] of Object.entries(targets)) {
    const service = /^([A-Z]+)_(?:TCP_)?ENROLL_TOKEN$/.exec(name)?.[1]?.toLowerCase();
    const p = service && products.find((x) => x.service === service);
    if (!p || places.some((t) => readKey(t))) continue;
    const call = await admin(p, 1);
    const tcp = name.includes("_TCP_");
    const made =
      p.service === "vpn"
        ? await call<{ enrollToken: string }>("/api/v1/servers", { id: tcp ? "main-tcp" : "main" })
        : await call<{ enrollToken: string }>("/api/v1/agents", { name: "main" });
    for (const t of places) writeKey(t, made.enrollToken);
  }
}

/** The first start of the servers that some products run on. */
async function servers() {
  if (has("synapse")) await compose("run", "--rm", "-T", "synapse", "generate-keys");
  if (has("stalwart") && has("mail")) {
    await compose("up", "-d", "stalwart", "mail");
    await ready(products.find((p) => p.service === "mail")!);
    const first = (service: string) => {
      const env = readFileSync("keys/stalwart.env", "utf8").trim();
      const own = internal ? ["-e", "STALWART_REQUEST_CERTIFICATE=false"] : [];
      return compose("exec", "-T", "-e", env, ...own, service, "/nodejs/bin/node", "server/stalwart-setup.ts");
    };
    // Stalwart takes a few seconds to answer, and asks for one restart: its setup is safe to repeat.
    for (let i = 0, restarted = false; ; i++) {
      try {
        await first("mail");
        break;
      } catch (err) {
        if ((err as { status?: number }).status === 2 && !restarted) {
          await compose("restart", "stalwart");
          restarted = true;
        }
        if (i >= 20) throw err;
        await sleep(3000);
      }
    }
    const calendar = products.find((p) => p.service === "calendar");
    if (calendar) {
      await compose("up", "-d", "calendar");
      await ready(calendar);
      await first("calendar");
    }
  }
  if (has("opencloud") && !readFileSync("keys/opencloud-token", "utf8").trim()) {
    await compose("up", "-d", "opencloud");
    for (let i = 0; ; i++) {
      try {
        const out = await compose("exec", "-T", "opencloud", "opencloud", "auth-app", "create", "--user-name=admin", "--expiration=8760h");
        // It prints the token as six words: "token: spotty campus ...".
        const token = /token:\s*(.+?)\s*$/m.exec(out)?.[1];
        if (!token) throw new Stop(`OpenCloud made no app token. Its log says why: docker compose logs opencloud`);
        writeFileSync("keys/opencloud-token", token);
        break;
      } catch (err) {
        if (i >= 40) throw err;
        await sleep(3000);
      }
    }
  }
  if (has("passwords") && !readFileSync("keys/vaultwarden-service-key", "utf8").trim()) waiting.add("passwords");
}

/** Keycloak's realm, in which the first products are already clients. */
async function realm() {
  const file = "config/openasy-realm.json";
  if (!has("keycloak") || existsSync(file)) return;
  const from = "https://raw.githubusercontent.com/openasy/auth/v0.4.0/examples/keycloak/openasy-realm.json";
  const res = await fetch(from);
  if (!res.ok) throw new Stop(`Could not fetch ${from}: ${res.status}`);
  writeFileSync(file, await res.text());
}

async function main() {
  state.owner = (await askOwner()).toLowerCase();
  save();
  say("Downloading the products. The first time takes a few minutes.");
  await compose("pull", "--ignore-buildable", ...services);
  await realm();
  if (has("caddy")) await certificates();

  if (identity) {
    await compose("up", "-d", "identity");
    await claim(identity);
    await throughIdentity(identity);
    done(identity.name);
  }
  await servers();
  const others = products.filter((p) => p !== identity && !waiting.has(p.service));
  if (others.length) await compose("up", "-d", ...others.map((p) => p.service));
  for (const p of others) await claim(p);
  await agents();
  await compose("up", "-d", ...[...services].filter((s) => !waiting.has(s)));
  for (const p of others) {
    await ready(p);
    if (identity) await forget(p);
    done(p.name);
  }

  const doors = identity ? [identity] : others;
  const links: Array<[Product, string]> = [];
  for (const p of doors) {
    const link = await ownerLink(p);
    if (link) links.push([p, link]);
  }
  say();
  if (links.length) {
    say(links.length === 1 ? "Ready. Open this link to choose your password:" : "Ready. Open each link to choose your password:");
    for (const [p, link] of links) say(`${links.length > 1 ? `  ${p.name}: ` : "  "}\x1b[36m${link}\x1b[0m`);
    say();
    say(`You sign in as ${state.owner}. The link works for a day; run setup again for a new one.`);
  } else {
    say("Ready.");
    for (const p of products) say(`  ${p.name.padEnd(20)} ${p.url}`);
  }
  if (internal) say("Your browser warns about the certificate until this computer trusts config/caddy-root.crt: README.md says how.");
  if (waiting.size) say("Passwords starts once Vaultwarden has your organization: README.md has the steps.");
}

try {
  await main();
} catch (err) {
  say();
  console.error(err instanceof Stop || err instanceof Refused ? err.message : err);
  console.error("\nNothing is lost: once that is solved, run the same command again.");
  process.exitCode = 1;
}
