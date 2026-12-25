// What people come to do, each with the fewest released products that do it: the first question on /install and the
// cards on the home page. The first group's entries are the goals in goals.ts, which have a guide of their own.
import { GOALS } from "./goals";
import type { Installable } from "./install";

/** The product groups that are for running a company; the others run and secure its systems. */
export const COMPANY_GROUPS: readonly string[] = ["workplace", "people", "service", "growth", "finance"];

export interface Purpose {
  id: string;
  title: string;
  /** How a person would say it. */
  ask: string;
  products: Installable[];
}

const COMPANY: Purpose[] = [
  { id: "customers", title: "Keep track of customers", ask: "Who are we talking to, and what did we promise?", products: ["crm", "helpdesk"] },
  {
    id: "invoicing",
    title: "Send invoices, pay expenses",
    ask: "Bill customers and pay people back without spreadsheets.",
    products: ["invoices", "expenses"],
  },
  { id: "people", title: "Manage people, hours and pay", ask: "Who works here, who is away, and what do we pay them?", products: ["hr", "time", "payroll"] },
  { id: "stock", title: "Buy and keep stock", ask: "What did we order, what arrived, and what is running out?", products: ["purchasing", "inventory"] },
  { id: "email", title: "Run your own email", ask: "Company mail and calendars on our own server.", products: ["mail", "calendar"] },
  { id: "together", title: "Chat and meet", ask: "Messages and video calls that stay with us.", products: ["chat", "meet"] },
  { id: "knowledge", title: "Share files and know-how", ask: "One place for files, handbooks and shared passwords.", products: ["files", "wiki", "passwords"] },
  {
    id: "website",
    title: "Understand your website",
    ask: "Who visits, with their consent, and what do they ask for?",
    products: ["analytics", "consent", "forms"],
  },
];

export const PURPOSES: Array<{ id: "company" | "systems"; title: string; items: Purpose[] }> = [
  { id: "company", title: "Run your company", items: COMPANY },
  {
    id: "systems",
    title: "Run and secure your systems",
    items: GOALS.map((g) => ({ id: g.id, title: g.title, ask: g.ask, products: g.required as Installable[] })),
  },
];
