/** First story of each product in the @openasy/ui Storybook, keyed by product name. */
export const STORYBOOK = "https://openasy.com/ui/";

const FIRST_STORY: Record<string, string> = {
  Access: "requests",
  Alerts: "rules",
  Assistant: "ask",
  "Attack Simulation": "coverage",
  "Attack Surface": "assets",
  Audience: "people",
  Audit: "project",
  Automation: "playbooks",
  Awareness: "campaigns",
  Backups: "jobs",
  Calendar: "week",
  Certificates: "inventory",
  Chat: "channel",
  Compliance: "overview",
  Consent: "people",
  Campaigns: "calendar",
  Cost: "overview",
  CRM: "pipeline",
  DAST: "scans",
  Database: "overview",
  Deception: "canaries",
  Endpoints: "devices",
  Errors: "issues",
  Files: "space-view",
  Forms: "forms",
  Helpdesk: "queue",
  HR: "home",
  Invoices: "invoices",
  Expenses: "my-claims",
  Time: "my-week",
  Payroll: "pay-runs",
  Identity: "overview",
  Incidents: "detail",
  Infrastructure: "overview",
  "Knowledge Base": "articles",
  "Live Chat": "chats",
  Logs: "explorer",
  Malware: "detections",
  Meet: "meeting",
  Messages: "campaigns",
  Metrics: "dashboards",
  "Network IDS": "alerts",
  Passwords: "vaults",
  Posture: "overview",
  Profiling: "profiles",
  Risk: "register",
  Runtime: "detections",
  SAST: "pull-requests",
  Secrets: "findings",
  SIEM: "signals",
  "Supply Chain": "images",
  "Threat Intel": "indicators",
  Traces: "services",
  Uptime: "checks",
  VPN: "overview",
  Vulnerabilities: "findings",
  WAF: "traffic",
  Wiki: "page",
};

const slug = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

/** Whether the product's screens are in Storybook; a product built without designing them first has none. */
export const hasDesign = (name: string) => name in FIRST_STORY;

/** Storybook URL of a product's screens, by its display name: its first story, or the one named. */
export function storyUrl(name: string, story?: string): string {
  const first = story ?? FIRST_STORY[name];
  return first ? `${STORYBOOK}?path=/story/products-${slug(name)}--${first}` : STORYBOOK;
}
