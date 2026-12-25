import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, FolderDown, Laptop, Plus, RefreshCw, Search, Server, Upload, X } from "lucide-react";
import { Button, PRODUCTS, SegmentedControl, TextField, cn } from "@openasy/ui";
import { PageTitle, Section } from "../components/site";
import {
  CERTIFICATES,
  Choice,
  EXISTING,
  Files,
  Options,
  Command,
  PENDING,
  PLACEHOLDER,
  PROXIES,
  Part,
  SIGN_IN,
  Toggle,
  UPSTREAMS,
  UPSTREAM_HINT,
  downloadZip,
  type Picture,
  type Pictures,
} from "../components/setup";
import {
  DEFAULT_CHOICE,
  INSTALLABLE,
  LOCAL_PORT,
  FAVICON_MAX_BYTES,
  FAVICON_TYPES,
  LOGO_MAX_BYTES,
  LOGO_TYPES,
  buildInstall,
  cleanAccent,
  cleanOrganization,
  makeSecrets,
  PARTS,
  type Installable,
  type InstallChoice,
  type Provider,
  type Secrets,
} from "../data/install";
import { PURPOSES, type Purpose } from "../data/purposes";
import { GROUPS, PurposeIcons } from "./home";

export function meta() {
  return [
    { title: "Install · OpenAsy" },
    {
      name: "description",
      content:
        "Say what you want to do and where it will run. You get one folder in which the products already know each other, and one command that starts it.",
    },
  ];
}

type Place = "here" | "server";

const installable = (id: string): id is Installable => (INSTALLABLE as readonly string[]).includes(id);

/** What someone wants to do, as a card that adds the products for it. */
function PurposeCard({ purpose, picked, onToggle }: { purpose: Purpose; picked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onToggle}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border p-3 text-left",
        picked ? "border-accent bg-accent-soft/40 ring-1 ring-accent" : "border-line bg-surface hover:border-line-strong",
      )}
    >
      <PurposeIcons ids={purpose.products.slice(0, 1)} />
      <span className="min-w-0 grow">
        <span className="block font-semibold">{purpose.title}</span>
        <span className="block text-sm text-fg-muted">{purpose.products.map((id) => PRODUCTS[id].name).join(", ")}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
          picked ? "border-accent bg-accent text-surface" : "border-line-strong",
        )}
      >
        {picked && <Check className="size-3.5" />}
      </span>
    </button>
  );
}

/** Every released product, found by name or by what it does. */
function ProductFinder({ has, onToggle }: { has: (id: Installable) => boolean; onToggle: (id: Installable, on: boolean) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = INSTALLABLE.filter((id) => !q || `${PRODUCTS[id].name} ${PRODUCTS[id].summary}`.toLowerCase().includes(q));
  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 focus-within:ring-2 focus-within:ring-accent">
        <Search aria-hidden className="size-4 shrink-0 text-fg-muted" />
        <input
          type="search"
          aria-label="Find a product"
          placeholder={`Find one of ${INSTALLABLE.length} products`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 grow bg-transparent text-base text-fg outline-none sm:text-sm"
        />
      </label>
      <div className="max-h-96 overflow-y-auto rounded-lg border border-line" tabIndex={0} role="group" aria-label="Products">
        {GROUPS.map((g) => {
          const ids = found.filter((id) => PRODUCTS[id].group === g.id);
          if (!ids.length) return null;
          return (
            <div key={g.id}>
              <p className="sticky top-0 m-0 border-b border-line bg-subtle px-3 py-1.5 text-xs font-semibold text-fg-muted">{g.name}</p>
              {ids.map((id) => (
                <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-subtle px-3 py-1.5 hover:bg-subtle">
                  <input
                    type="checkbox"
                    checked={has(id)}
                    onChange={(e) => onToggle(id, e.target.checked)}
                    className="size-4 shrink-0 accent-[var(--oa-accent)]"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{PRODUCTS[id].name}</span>
                    <span className="block truncate text-xs text-fg-muted">{PRODUCTS[id].summary}</span>
                  </span>
                </label>
              ))}
            </div>
          );
        })}
        {!found.length && <p className="m-0 p-4 text-sm text-fg-muted">No released product matches “{query}”.</p>}
      </div>
    </div>
  );
}

/** Picks one picture for the brand; it stays in this browser until it goes into the zip. */
function PicturePicker({
  label,
  base,
  types,
  max,
  kinds,
  hint,
  value,
  onChange,
}: {
  label: string;
  base: string;
  types: Record<string, string>;
  max: number;
  kinds: string;
  hint: string;
  value: Picture | null;
  onChange: (p: Picture | null) => void;
}) {
  const [error, setError] = useState("");
  const pick = async (f: File | undefined) => {
    setError("");
    if (!f) return;
    const ext = types[f.type];
    if (!ext) return setError(`Pick ${kinds}.`);
    if (f.size > max) return setError(`Pick a file of ${max / 1024} KB or less.`);
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (value) URL.revokeObjectURL(value.url);
    onChange({ name: `${base}.${ext}`, type: f.type, bytes, url: URL.createObjectURL(new Blob([bytes], { type: f.type })) });
  };
  const remove = () => {
    if (value) URL.revokeObjectURL(value.url);
    onChange(null);
  };
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-12 min-w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-subtle px-2">
          {value ? (
            <img src={value.url} alt={`Your ${label.toLowerCase()}`} className="h-8 w-auto max-w-40 object-contain" />
          ) : (
            <span className="text-2xs text-fg-subtle">None</span>
          )}
        </span>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-accent hover:border-line-strong">
          <Upload aria-hidden className="size-4" />
          {value ? "Pick another" : "Pick a file"}
          <input
            type="file"
            accept={Object.keys(types).join(",")}
            aria-label={`${label}: pick a file`}
            className="sr-only"
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {value && (
          <Button icon={<X />} onClick={remove} aria-label={`Remove the ${label.toLowerCase()}`}>
            Remove
          </Button>
        )}
      </div>
      <span className={cn("text-xs", error ? "text-danger" : "text-fg-muted")} role={error ? "alert" : undefined}>
        {error || `${hint} It stays in this browser until it goes into the zip.`}
      </span>
    </div>
  );
}

/** Who signs in on the reader's own computer; no mail is ever sent to it. */
const LOCAL_OWNER = "owner@openasy.localhost";

export default function InstallPage() {
  const [place, setPlace] = useState<Place>("here");
  const [choice, setChoice] = useState<InstallChoice>({ ...DEFAULT_CHOICE, products: [], domain: "" });
  const [finding, setFinding] = useState(false);
  const [secrets, setSecrets] = useState<Secrets>(PLACEHOLDER);
  // The pictures stay in this page: they go into the zip and nowhere else.
  const [logo, setLogo] = useState<Picture | null>(null);
  const [favicon, setFavicon] = useState<Picture | null>(null);
  const set = (patch: Partial<InstallChoice>) => setChoice((c) => ({ ...c, ...patch }));
  const fresh = () => setSecrets(makeSecrets((b) => crypto.getRandomValues(b)));

  useEffect(() => {
    // Made here, after the page loads: secrets never come from the server or the prerendered HTML.
    fresh();
    // A link from a product, a goal or the home page picks its products: /install?products=vpn,identity
    const asked = new URLSearchParams(location.search).get("products")?.split(",").filter(installable);
    if (asked?.length) setChoice((c) => ({ ...c, products: asked }));
  }, []);

  const picked = choice.products;
  const has = (id: Installable) => picked.includes(id);
  // Several products share one sign-in, and some sign in only through it: Identity then comes along by itself.
  const viaIdentity = choice.signIn === "identity" && !has("identity") && (picked.length > 1 || picked.some((id) => PARTS[id].needsIdentity));
  const products: Installable[] = viaIdentity ? ["identity", ...picked] : picked;
  const local = place === "here";
  const domain = local ? "localhost" : choice.domain || "example.com";
  const ownPeople = products.includes("identity") ? "identity" : "own";
  const signIn = local || choice.signIn === "identity" ? ownPeople : choice.signIn;
  const out = buildInstall(
    { ...choice, products, domain, signIn, local, owner: local ? LOCAL_OWNER : choice.owner, ...(local && { prometheus: false, upstream: "none" as const }) },
    secrets,
  );
  const ready = secrets.kek !== PENDING && picked.length > 0 && (place === "here" || !!choice.domain.trim());
  const toggle = (id: Installable, on: boolean) => set({ products: on ? [...new Set([...picked, id])] : picked.filter((p) => p !== id) });
  const isPicked = (p: Purpose) => p.products.every(has);
  const togglePurpose = (p: Purpose) => {
    if (!isPicked(p)) return set({ products: [...new Set([...picked, ...p.products])] });
    // A product another picked purpose needs stays.
    const kept = PURPOSES.flatMap((g) => g.items)
      .filter((x) => x.id !== p.id && isPicked(x))
      .flatMap((x) => x.products);
    set({ products: picked.filter((id) => !p.products.includes(id) || kept.includes(id)) });
  };
  const brandSummary = [cleanOrganization(choice.organization), choice.logo && "logo", choice.favicon && "tab icon", cleanAccent(choice.accent) && "color"]
    .filter(Boolean)
    .join(", ");
  const pictures: Pictures = Object.fromEntries([logo, favicon].filter((p) => p !== null).map((p) => [`brand/${p.name}`, p]));
  const first = products.includes("identity") ? "id" : products[0] ? PARTS[products[0]].sub : "id";
  const opens = local ? `https://${first}.localhost:${LOCAL_PORT}` : `https://${first}.${domain}`;

  return (
    <Section className="py-12" labelledBy="title">
      <PageTitle title="Install">Say what you want to do and where. You get one folder and one command that starts it.</PageTitle>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Part n={1} title="What do you want to do?" hint="Pick one or more. You can add products later.">
            {PURPOSES.map((g) => (
              <div key={g.id} role="group" aria-label={g.title} className={cn(g.id === "company" && "tone-company")}>
                <p className="mt-1 mb-2 flex items-center gap-2 text-sm font-semibold">
                  <span aria-hidden className="h-4 w-1 rounded-full bg-tone" />
                  {g.title}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.items.map((p) => (
                    <PurposeCard key={p.id} purpose={p} picked={isPicked(p)} onToggle={() => togglePurpose(p)} />
                  ))}
                </div>
              </div>
            ))}
            {finding ? (
              <ProductFinder has={has} onToggle={toggle} />
            ) : (
              <Button icon={<Plus />} className="self-start" onClick={() => setFinding(true)}>
                Choose products one by one
              </Button>
            )}
          </Part>

          <Part n={2} title="Where will it run?">
            <div role="radiogroup" aria-label="Where it runs" className="grid gap-3 sm:grid-cols-2">
              <Choice
                name="place"
                checked={place === "here"}
                onChange={() => setPlace("here")}
                title={
                  <>
                    <Laptop aria-hidden className="size-4" /> On this computer
                  </>
                }
                text="To try it. Only Docker is needed, and only you can open it."
              />
              <Choice
                name="place"
                checked={place === "server"}
                onChange={() => setPlace("server")}
                title={
                  <>
                    <Server aria-hidden className="size-4" /> On my server
                  </>
                }
                text="For your team, at your own domain with HTTPS."
              />
            </div>
            {place === "server" && (
              <>
                <TextField
                  label="Your domain"
                  mono
                  value={choice.domain}
                  onChange={(e) => set({ domain: e.target.value })}
                  placeholder="example.com"
                  hint={
                    choice.domain && out.addresses.length
                      ? `You will open ${out.addresses.slice(0, 3).join(", ")}${out.addresses.length > 3 ? ` and ${out.addresses.length - 3} more` : ""}`
                      : "Each product gets a name under it, such as crm.example.com."
                  }
                  spellCheck={false}
                  autoComplete="off"
                />
                <TextField
                  label="Your email"
                  type="email"
                  value={choice.owner ?? ""}
                  onChange={(e) => set({ owner: e.target.value })}
                  placeholder="you@example.com"
                  hint="You sign in with it as the owner. It goes into the folder and nowhere else; setup asks for it when it is empty."
                  autoComplete="email"
                />
                <p className="mt-2 mb-0 text-sm font-semibold text-fg-muted">Already set for you. Change only what you need.</p>
                <Options title="Sign-in" summary={SIGN_IN.find((o) => o.value === choice.signIn)!.title}>
                  <div className="flex flex-col gap-3">
                    <div role="radiogroup" aria-label="Sign-in" className="grid gap-3 sm:grid-cols-2">
                      {SIGN_IN.map((o) => (
                        <Choice
                          key={o.value}
                          name="sign-in"
                          checked={choice.signIn === o.value}
                          onChange={() =>
                            set(
                              o.value === "identity"
                                ? { signIn: o.value, products: has("identity") ? choice.products : [...choice.products, "identity"] }
                                : { signIn: o.value },
                            )
                          }
                          title={o.title}
                          text={o.text}
                          badge={o.badge}
                        />
                      ))}
                    </div>
                    {choice.signIn === "identity" && (
                      <div className="flex flex-col gap-2 rounded-lg bg-subtle p-4">
                        <SegmentedControl
                          label="Where Identity's people come from"
                          className="max-w-full flex-wrap"
                          value={choice.upstream}
                          onChange={(upstream) => set({ upstream })}
                          options={UPSTREAMS}
                        />
                        <span className="text-xs text-fg-muted">{UPSTREAM_HINT[choice.upstream]}</span>
                      </div>
                    )}
                    {choice.signIn === "provider" && (
                      <div className="flex flex-col gap-2 rounded-lg bg-subtle p-4">
                        <SegmentedControl<Provider>
                          label="Your provider"
                          className="max-w-full flex-wrap"
                          value={choice.provider}
                          onChange={(provider) => set({ provider })}
                          options={UPSTREAMS.slice(2) as Array<{ value: Provider; label: string }>}
                        />
                        <span className="text-xs text-fg-muted">
                          The <Link to="/sign-in">sign-in guide</Link> shows what to register at {UPSTREAMS.find((u) => u.value === choice.provider)!.label}.
                        </span>
                      </div>
                    )}
                    {choice.signIn === "existing" && (
                      <div className="flex flex-col gap-3 rounded-lg bg-subtle p-4">
                        <SegmentedControl label="Which one" value={choice.existing} onChange={(existing) => set({ existing })} options={EXISTING} />
                        <TextField
                          label={choice.existing === "keycloak" ? "Its realm's address" : "Its address"}
                          mono
                          value={choice.issuer}
                          onChange={(e) => set({ issuer: e.target.value })}
                          placeholder={choice.existing === "keycloak" ? "https://auth.example.com/realms/openasy" : "https://id.example.com"}
                          hint="The issuer: the address people sign in at, as the products will reach it."
                          spellCheck={false}
                          autoComplete="off"
                        />
                      </div>
                    )}
                  </div>
                </Options>
                <Options
                  title="HTTPS"
                  summary={
                    choice.proxy === "caddy"
                      ? `Caddy, ${CERTIFICATES.find((c) => c.value === choice.certificates)!.title}`
                      : PROXIES.find((p) => p.value === choice.proxy)!.title
                  }
                >
                  <div className="flex flex-col gap-3">
                    <div role="radiogroup" aria-label="HTTPS" className="grid gap-3 sm:grid-cols-2">
                      {PROXIES.map((o) => (
                        <Choice
                          key={o.value}
                          name="proxy"
                          checked={choice.proxy === o.value}
                          onChange={() => set({ proxy: o.value })}
                          title={o.title}
                          text={o.text}
                        />
                      ))}
                    </div>
                    {choice.proxy === "caddy" && (
                      <div role="radiogroup" aria-label="Certificates" className="grid gap-3 sm:grid-cols-2">
                        {CERTIFICATES.map((o) => (
                          <Choice
                            key={o.value}
                            name="certificates"
                            checked={choice.certificates === o.value}
                            onChange={() => set({ certificates: o.value })}
                            title={o.title}
                            text={o.text}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </Options>
                <Options title="Your brand" summary={brandSummary || "OpenAsy's own"}>
                  <div className="flex flex-col gap-4">
                    <p className="m-0 text-sm text-fg-muted">
                      Every product loads it from openasy.env, a file every product shares, so you see and change it in one place.
                    </p>
                    <TextField
                      label="Organization"
                      value={choice.organization}
                      onChange={(e) => set({ organization: e.target.value })}
                      hint="Under each product's name, such as your company. Empty leaves the line out."
                      maxLength={64}
                      autoComplete="organization"
                    />
                    <PicturePicker
                      label="Logo"
                      base="logo"
                      types={LOGO_TYPES}
                      max={LOGO_MAX_BYTES}
                      kinds="an SVG, PNG or WebP file"
                      hint="In its own shape: SVG, PNG or WebP, up to 512 KB. Shown at a fixed height in place of the OpenAsy mark."
                      value={logo}
                      onChange={(p) => {
                        setLogo(p);
                        set({ logo: p?.name ?? null });
                      }}
                    />
                    <PicturePicker
                      label="Tab icon"
                      base="favicon"
                      types={FAVICON_TYPES}
                      max={FAVICON_MAX_BYTES}
                      kinds="an SVG, PNG or ICO file"
                      hint="The browser tab's icon: a square SVG, PNG or ICO, up to 128 KB. Without one, each product keeps its own."
                      value={favicon}
                      onChange={(p) => {
                        setFavicon(p);
                        set({ favicon: p?.name ?? null });
                      }}
                    />
                    <div className="flex flex-wrap items-end gap-3">
                      <TextField
                        label="Color"
                        mono
                        value={choice.accent}
                        onChange={(e) => set({ accent: e.target.value })}
                        placeholder="#0a66c2"
                        hint={choice.accent && !cleanAccent(choice.accent) ? "A color as #rrggbb." : "Buttons and links. Empty keeps OpenAsy's blue."}
                        className="w-40"
                        spellCheck={false}
                        autoComplete="off"
                      />
                      <input
                        type="color"
                        aria-label="Pick a color"
                        value={cleanAccent(choice.accent) || "#2f5bd3"}
                        onChange={(e) => set({ accent: e.target.value })}
                        className="mb-6 h-10 w-12 cursor-pointer rounded-md border border-line bg-surface p-1"
                      />
                    </div>
                  </div>
                </Options>
                {has("vpn") && (
                  <Options title="VPN" summary={choice.vpnTcp ? "UDP 1194 and TCP" : "UDP 1194"}>
                    <Toggle
                      checked={choice.vpnTcp}
                      onChange={(vpnTcp) => set({ vpnTcp })}
                      title="Also on TCP"
                      text="A second vpn-server on TCP 443, for networks that allow only HTTPS. It is slower than UDP."
                    />
                  </Options>
                )}
                {has("vulnerabilities") && (
                  <Options title="Vulnerabilities" summary={choice.vulnsHost ? "Scans this host too" : "Only other hosts"}>
                    <Toggle
                      checked={choice.vulnsHost}
                      onChange={(vulnsHost) => set({ vulnsHost })}
                      title="Scan this host"
                      text="Adds vulns-agent here. Other hosts and clusters get their own agent later."
                    />
                  </Options>
                )}
                <Options title="Metrics" summary={choice.prometheus ? "Prometheus" : "None"}>
                  <Toggle
                    checked={choice.prometheus}
                    onChange={(prometheus) => set({ prometheus })}
                    title="Prometheus for metrics"
                    text="Scrapes /metrics of every product you picked, until OpenAsy Metrics ships."
                  />
                </Options>
              </>
            )}
          </Part>

          <Part n={3} title="Start it">
            {!picked.length ? (
              <p className="m-0 text-fg-muted">Pick something to do first.</p>
            ) : (
              <ol aria-label="Steps to start" className="m-0 flex list-none flex-col gap-6 p-0">
                {place === "server" && (
                  <li>
                    <p className="m-0 font-semibold">Point your domain at the server</p>
                    <p className="mt-0.5 mb-0 text-fg-muted">
                      Add a DNS record for <code className="font-mono text-sm">*.{domain}</code> with the server's IP address. The server needs Docker
                      {out.ports?.length ? ", with these ports open:" : "."}
                    </p>
                    {!!out.ports?.length && (
                      <ul className="mt-1.5 mb-0 pl-5 text-fg-muted">
                        {out.ports.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                )}
                <li>
                  <p className="m-0 font-semibold">Download the folder and unzip it{place === "server" ? " on the server" : ""}</p>
                  <p className="mt-0.5 mb-3 text-fg-muted">Its keys are made in this browser and never sent.</p>
                  <Button variant="primary" icon={<FolderDown />} onClick={() => downloadZip(out, "openasy", pictures)} disabled={!ready}>
                    Download openasy.zip
                  </Button>
                  {place === "server" && !choice.domain.trim() && <p className="mt-2 mb-0 text-sm text-warning-text">Enter your domain first.</p>}
                </li>
                <li>
                  <p className="m-0 font-semibold">Run one command in it</p>
                  <Command code="docker compose run --rm setup" />
                  <div className="mt-2 overflow-x-auto rounded-lg bg-[#0f1724] p-4 font-mono text-[13px] leading-6 text-[#e8eef7]">
                    <p className="m-0 text-[#93a2bd]">What you will see</p>
                    {products.slice(0, 5).map((id) => (
                      <p key={id} className="m-0">
                        <span className="text-[#4cc38a]">✓</span> {PRODUCTS[id].name}
                      </p>
                    ))}
                    {products.length > 5 && <p className="m-0 text-[#93a2bd]">and {products.length - 5} more</p>}
                    <p className="mt-2 mb-0">Ready. Open this link to choose your password:</p>
                    <p className="m-0 text-[#7aa7ff]">{opens}/?link=…</p>
                  </div>
                </li>
                <li>
                  <p className="m-0 font-semibold">Open the link it prints</p>
                  <p className="mt-0.5 mb-0 text-fg-muted">
                    You choose your password there: you are the owner
                    {local ? (
                      <>
                        , and sign in as <code className="font-mono text-sm">{LOCAL_OWNER}</code>
                      </>
                    ) : null}
                    .{products.length > 1 && products.includes("identity") ? " The other products then sign you in by themselves." : ""} There is no default
                    password.
                  </p>
                  {(local || (choice.proxy === "caddy" && choice.certificates === "internal")) && (
                    <p className="mt-1.5 mb-0 text-fg-muted">
                      Your browser warns about the certificate the first time, because this install makes its own. README.md in the folder says how to trust it.
                    </p>
                  )}
                  {has("passwords") && (
                    <p className="mt-1.5 mb-0 text-fg-muted">
                      Passwords needs a few more steps, since only you may hold your vaults' keys: README.md has them.
                    </p>
                  )}
                </li>
              </ol>
            )}
          </Part>
        </div>

        <aside aria-label="Your setup" className="hidden flex-col gap-4 rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-20 lg:flex">
          <h2 className="m-0 text-lg font-semibold">Your setup</h2>
          {picked.length ? (
            <ul aria-label="Picked products" className="m-0 flex list-none flex-col gap-1 p-0">
              {products.map((id) => {
                const Icon = PRODUCTS[id].icon;
                const added = id === "identity" && viaIdentity;
                return (
                  <li key={id} className="flex min-h-8 items-center gap-2 text-sm">
                    <Icon aria-hidden className="size-4 shrink-0 text-accent-text" />
                    <span className="grow font-medium">
                      {PRODUCTS[id].name}
                      {added && <span className="block text-xs font-normal text-fg-muted">Added, so you sign in once</span>}
                    </span>
                    {!added && (
                      <button
                        type="button"
                        aria-label={`Remove ${PRODUCTS[id].name}`}
                        onClick={() => toggle(id, false)}
                        className="grid size-7 place-items-center rounded text-fg-muted hover:bg-subtle hover:text-fg"
                      >
                        <X aria-hidden className="size-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 text-sm text-fg-muted">Nothing picked yet.</p>
          )}
          <p className="m-0 border-t border-line pt-3 text-sm text-fg-muted">
            {place === "here" ? "On this computer" : choice.domain ? `On your server, ${domain}` : "On your server"}
          </p>
          <Button variant="primary" icon={<FolderDown />} onClick={() => downloadZip(out, "openasy", pictures)} disabled={!ready}>
            Download openasy.zip
          </Button>
        </aside>
      </div>

      {picked.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer font-semibold">See every file in the folder</summary>
          <div className="mt-4 flex flex-col gap-3">
            <button type="button" onClick={fresh} className="inline-flex items-center gap-1.5 self-start text-sm text-fg-muted hover:text-fg">
              <RefreshCw aria-hidden className="size-3.5" />
              Make new secrets
            </button>
            <Files out={out} folder="openasy" pictures={pictures} />
          </div>
        </details>
      )}
      <p className="mt-6 mb-0 text-sm text-fg-muted">
        Looking for something else?{" "}
        <Link to="/products" className="underline">
          See every product
        </Link>
        , also the ones being built.
      </p>
    </Section>
  );
}
