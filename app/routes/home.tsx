import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, KeyRound, Scale, Server, ShieldCheck, WifiOff } from "lucide-react";
import { PRODUCT_IDS, PRODUCTS, cn, type ProductGroup } from "@openasy/ui";
import { GOALS } from "../data/goals";
import { MAC_APPS } from "../data/apps";
import { PRINCIPLES } from "../data/principles";
import { CLAIMS } from "../data/evidence";
import { statusFor } from "../data/status";
import { TRY_PRODUCTS, tryCommand } from "../data/try";
import { hasScreenshot, screenshot } from "../data/products";
import { ButtonLink, Section } from "../components/site";
import { GoalCard } from "../components/cards";
import { CopyButton } from "../components/setup";

const TITLE = "OpenAsy · Open-source tools to run and secure your infrastructure";
const DESCRIPTION =
  "Open-source tools for running and securing your infrastructure, built with a focus on reliability, maintainability and clear documentation. Start with what you need and run it on your own infrastructure.";

export function meta() {
  return [
    { title: TITLE },
    { name: "description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Open-source tools. Built with care. Run on your terms." },
    { property: "og:description", content: DESCRIPTION },
    { name: "twitter:card", content: "summary" },
  ];
}

export const GROUPS: Array<{ id: ProductGroup; name: string; text: string }> = [
  { id: "operations", name: "Operations", text: "Keep systems running and know why they are slow." },
  { id: "security", name: "Security", text: "Find weaknesses, detect attacks and respond." },
  { id: "workplace", name: "Workplace", text: "The tools a company works in every day, on its own servers." },
  { id: "people", name: "People", text: "Hire, look after and pay the people who work here." },
  { id: "service", name: "Service", text: "Answer customers wherever they ask." },
  { id: "growth", name: "Growth", text: "Know your customers, reach them with their consent, and sell." },
  { id: "finance", name: "Finance", text: "Bill, buy, sign and count what the company owns." },
  { id: "platform", name: "Platform", text: "Automate and ask questions across all of it." },
];

const PROMISES = [
  { icon: Scale, title: "Every feature free", text: "AGPL-3.0, no enterprise edition, no licence key." },
  { icon: WifiOff, title: "Runs air-gapped", text: "No telemetry, no CDN, nothing leaves your network." },
  { icon: Server, title: "One container each", text: "SQLite by default; back up one volume per product." },
  { icon: KeyRound, title: "One sign-in", text: "Identity, Keycloak or Entra ID, with MFA and passkeys." },
  { icon: ShieldCheck, title: "Signed releases", text: "Images signed with cosign, with an SBOM and SLSA provenance." },
];

/** Pick a product: the command that starts it on this computer, next to the screen it opens. */
function TryIt() {
  const [open, setOpen] = useState(0);
  const pick = TRY_PRODUCTS[open]!;
  const name = PRODUCTS[pick.id].name;
  const command = tryCommand(pick.id);
  return (
    <div id="try" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-raised">
      <div role="tablist" aria-label="Product to try" className="flex gap-1 overflow-x-auto border-b border-line bg-subtle p-2">
        {TRY_PRODUCTS.map((p, i) => {
          const Icon = PRODUCTS[p.id].icon;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`try-tab-${p.id}`}
              aria-selected={i === open}
              aria-controls="try-panel"
              onClick={() => setOpen(i)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm transition-colors sm:min-h-9",
                i === open ? "bg-surface font-semibold text-fg shadow-raised" : "text-fg-muted hover:text-fg",
              )}
            >
              <Icon aria-hidden className="size-4" />
              {PRODUCTS[p.id].name}
            </button>
          );
        })}
      </div>
      <div id="try-panel" role="tabpanel" aria-labelledby={`try-tab-${pick.id}`} className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-7">
          <p className="m-0 text-base text-fg-muted">{pick.caption}</p>
          <ol aria-label={`Try ${name}`} className="m-0 flex list-none flex-col gap-5 p-0">
            <li className="flex min-w-0 flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">1. Run it with Docker</span>
                <CopyButton text={command} label="Copy the command" />
              </div>
              <pre
                tabIndex={0}
                aria-label={`Command that starts ${name}`}
                className="m-0 overflow-x-auto rounded-lg border border-line bg-canvas p-3 font-mono text-xs leading-relaxed text-fg"
              >
                <code>{command}</code>
              </pre>
            </li>
            <li className="flex flex-col gap-1">
              <span className="font-semibold">2. Open the link it prints</span>
              <span className="text-sm text-fg-muted">It creates your account. There is no default password.</span>
            </li>
          </ol>
          <p className="m-0 text-sm text-fg-muted">Ctrl+C stops {name} and deletes its data. It starts empty and is reachable from this computer only.</p>
          <Link to={`/products/${pick.id}`} className="mt-auto inline-flex min-h-11 items-center gap-1.5 font-semibold no-underline hover:underline sm:min-h-0">
            Keep it: install {name} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <div className="order-first min-w-0 border-b border-line bg-subtle lg:order-none lg:border-b-0 lg:border-l">
          {(["light", "dark"] as const).map((theme) => (
            <img
              key={theme}
              src={screenshot(pick.id, pick.page, theme)}
              alt={`${name}, with sample data`}
              width={1440}
              height={900}
              fetchPriority={open === 0 && theme === "light" ? "high" : undefined}
              loading={theme === "dark" ? "lazy" : undefined}
              className={cn("h-auto w-full lg:h-full lg:object-cover lg:object-left-top", theme === "light" ? "block dark:hidden" : "hidden dark:block")}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Section className="pt-14 pb-14 sm:pt-20" labelledBy="hero">
        <div className="max-w-3xl">
          <h1 id="hero" className="m-0 text-4xl leading-[1.08] font-semibold tracking-tight sm:text-6xl">
            Open-source tools. Built with care. Run on your terms.
          </h1>
          <p className="mt-5 mb-0 max-w-2xl text-lg leading-relaxed text-fg-muted">
            Tools for running and securing your infrastructure, on your own servers. Start with one: each is a single container.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href="#try"
              style={{ color: "var(--oa-accent-contrast)" }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-5 font-semibold no-underline hover:bg-accent-hover"
            >
              Try one now
            </a>
            <Link
              to="/install"
              className="inline-flex h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-5 font-medium text-fg no-underline hover:bg-subtle"
            >
              Install for your team
            </Link>
          </div>
        </div>
        <div className="mt-12">
          <TryIt />
        </div>
      </Section>

      <Section className="pt-10" labelledBy="goals">
        <h2 id="goals" className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">
          What do you need to do?
        </h2>
        <p className="mt-3 max-w-2xl text-base text-fg-muted">Each guide names the fewest products that do the job, and installs them step by step.</p>
        <ul className="mt-8 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {GOALS.map((g) => (
            <GoalCard key={g.id} goal={g} />
          ))}
        </ul>
      </Section>

      <Section className="pt-24" labelledBy="catalog">
        <h2 id="catalog" className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">
          All {PRODUCT_IDS.length} products
        </h2>
        <p className="mt-3 max-w-2xl text-base text-fg-muted">
          Each runs on its own, with its own data and API. Linked, they share sign-in, hosts, people and alerts.
        </p>
        {/* Columns rather than a grid, so short groups fill the space under long ones. */}
        <div className="mt-8 columns-1 gap-8 sm:columns-2 lg:columns-4">
          {GROUPS.map((g) => {
            const ids = PRODUCT_IDS.filter((id) => PRODUCTS[id].group === g.id);
            return (
              <div key={g.id} className="mb-8 break-inside-avoid">
                <h3 className="m-0 text-base font-semibold">
                  {g.name} <span className="font-normal text-fg-subtle">{ids.length}</span>
                </h3>
                <ul aria-label={`All ${g.name} products`} className="mt-3 mb-0 flex list-none flex-col gap-1.5 p-0">
                  {ids.map((id) => (
                    <li key={id}>
                      <Link to={`/products/${id}`} className="text-fg no-underline hover:text-accent-text hover:underline">
                        {PRODUCTS[id].name}
                      </Link>
                      {statusFor(id).status !== "Preview" && <span className="ml-2 text-xs text-fg-subtle">{statusFor(id).status}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <div className="mt-2 border-t border-line pt-6">
          <h3 className="m-0 text-base font-semibold">
            Mac apps <span className="font-normal text-fg-subtle">{MAC_APPS.length}</span>
          </h3>
          <p className="mt-1 mb-0 text-sm text-fg-muted">Native apps that run on your Mac, with no server or account.</p>
          <ul aria-label="All Mac apps" className="mt-3 mb-0 flex list-none flex-wrap gap-x-6 gap-y-1.5 p-0">
            {MAC_APPS.map((a) => (
              <li key={a.id}>
                <Link to={`/apps/${a.id}`} className="text-fg no-underline hover:text-accent-text hover:underline">
                  {a.name}
                </Link>
                {a.status !== "Preview" && <span className="ml-2 text-xs text-fg-subtle">{a.status}</span>}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <div className="mt-24 border-y border-line bg-surface">
        <Section className="py-20" labelledBy="promises">
          <h2 id="promises" className="m-0 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Free means complete. We sell help, never features.
          </h2>
          <ul aria-label="What every product promises" className="mt-10 mb-0 grid list-none gap-x-8 gap-y-7 p-0 sm:grid-cols-2 lg:grid-cols-5">
            {PROMISES.map((x) => (
              <li key={x.title} className="flex flex-col gap-1.5">
                <x.icon aria-hidden className="mb-1 size-5 text-accent-text" />
                <span className="font-semibold">{x.title}</span>
                <span className="text-sm text-fg-muted">{x.text}</span>
              </li>
            ))}
          </ul>
          <ul
            aria-label="Check it yourself"
            className="mt-10 mb-0 flex list-none flex-col gap-x-8 gap-y-2 border-t border-line p-0 pt-6 sm:flex-row sm:flex-wrap"
          >
            <li>
              <Link to="/principles">All {PRINCIPLES.length} design decisions, and how far each is built</Link>
            </li>
            <li>
              <Link to="/evidence">All {CLAIMS.length} claims and their sources</Link>
            </li>
            <li>
              <Link to="/principles#how-we-build">How we build, with Claude Code, and what is not in place yet</Link>
            </li>
          </ul>
        </Section>
      </div>

      <Section className="py-20" labelledBy="start">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 id="start" className="m-0 text-3xl font-semibold tracking-tight">
              Ready to run it for your team?
            </h2>
            <p className="mt-3 mb-0 text-base text-fg-muted">
              Pick the products, and get one folder in which they already know each other. If you want a hand, the engineers who build OpenAsy offer support.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/install" variant="primary" size="lg">
              Build your install
            </ButtonLink>
            <ButtonLink to="/support" size="lg">
              See support plans
            </ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}

/** Whether each screen next to a command is still on disk under the name it is listed with; the test keeps the list honest. */
export const tryScreensExist = () => TRY_PRODUCTS.every((p) => hasScreenshot(p.id, p.page));
