/** Typed API client for the HelpDesk backend. */

const BASE = "/api";

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(`GET ${path}: ${r.status}`);
  return r.json();
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`POST ${path}: ${r.status}`);
  return r.json();
}

async function put<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`PUT ${path}: ${r.status}`);
  return r.json();
}

async function del(path: string): Promise<void> {
  const r = await fetch(`${BASE}${path}`, { method: "DELETE" });
  if (!r.ok && r.status !== 204) throw new Error(`DELETE ${path}: ${r.status}`);
}

// ─── Types ────────────────────────────────────────────────────────────────

export interface KbCategory {
  id: number;
  slug: string;
  name: string;
  position: number;
}

export interface KbArticle {
  id: number;
  category_id: number;
  slug: string;
  title: string;
  body: string;
  tags: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface Ticket {
  id: number;
  subject: string;
  customer_name: string;
  customer_email: string;
  status: string;
  priority: string;
  tags: string;
  agent_id: number | null;
  agent_name: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface TicketDetail extends Ticket {
  messages: Message[];
}

export interface Message {
  id: number;
  ticket_id: number;
  role: string;
  body: string;
  agent_id: number | null;
  agent_name: string | null;
  created_at: string;
}

export interface AiSuggestion {
  ticket_id: number;
  suggestion: string;
  sources: { article_id: number; title: string; slug: string }[];
}

export interface Dashboard {
  total_tickets: number;
  open_tickets: number;
  in_progress: number;
  resolved_today: number;
  avg_response_minutes: number | null;
  by_priority: Record<string, number>;
  by_status: Record<string, number>;
}

// ─── Endpoints ────────────────────────────────────────────────────────────

export const listCategories = () => get<KbCategory[]>("/kb/categories");
export const listArticles = (params?: { category_id?: number; q?: string }) => {
  const qs = new URLSearchParams();
  if (params?.category_id) qs.set("category_id", String(params.category_id));
  if (params?.q) qs.set("q", params.q);
  const q = qs.toString();
  return get<KbArticle[]>(`/kb/articles${q ? `?${q}` : ""}`);
};
export const getArticle = (slug: string) => get<KbArticle>(`/kb/articles/${slug}`);

export const listAgents = () => get<Agent[]>("/agents");

export const listTickets = (params?: {
  q?: string;
  status?: string;
  priority?: string;
  agent_id?: number;
  sort?: string;
}) => {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.status) qs.set("status", params.status);
  if (params?.priority) qs.set("priority", params.priority);
  if (params?.agent_id) qs.set("agent_id", String(params.agent_id));
  if (params?.sort) qs.set("sort", params.sort);
  const q = qs.toString();
  return get<Ticket[]>(`/tickets${q ? `?${q}` : ""}`);
};

export const getTicket = (id: number) => get<TicketDetail>(`/tickets/${id}`);
export const createTicket = (body: { subject: string; customer_name: string; customer_email: string; priority?: string; tags?: string }) => post<Ticket>("/tickets", body);
export const updateTicket = (id: number, body: Record<string, unknown>) => put<Ticket>(`/tickets/${id}`, body);
export const deleteTicket = (id: number) => del(`/tickets/${id}`);

export const listMessages = (ticketId: number) => get<Message[]>(`/messages?ticket_id=${ticketId}`);
export const createMessage = (ticketId: number, body: { role: string; body: string; agent_id?: number }) =>
  post<Message>(`/messages?ticket_id=${ticketId}`, body);

export const getSuggestion = (ticketId: number) => get<AiSuggestion>(`/ai/suggest/${ticketId}`);

export const getDashboard = () => get<Dashboard>("/dashboard");