import { afterEach, describe, expect, it, vi } from "vitest";
import { createTicket, deleteTicket, listTickets, updateTicket } from "./api";

function stubFetch(ok: boolean, status = 200, body: unknown = {}) {
  return vi.fn(async () => ({
    ok,
    status,
    json: async () => body,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("listTickets", () => {
  it("passes sort=priority through to the query string", async () => {
    const fetchMock = stubFetch(true, 200, []);
    vi.stubGlobal("fetch", fetchMock);

    await listTickets({ sort: "priority" });

    expect(fetchMock).toHaveBeenCalledWith("/api/tickets?sort=priority");
  });

  it("builds a query string from the given filters", async () => {
    const fetchMock = stubFetch(true, 200, []);
    vi.stubGlobal("fetch", fetchMock);

    await listTickets({ q: "login", status: "open", priority: "high", agent_id: 2 });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tickets?q=login&status=open&priority=high&agent_id=2",
    );
  });

  it("throws on a non-ok response", async () => {
    vi.stubGlobal("fetch", stubFetch(false, 500));

    await expect(listTickets()).rejects.toThrow("GET /tickets: 500");
  });
});

describe("updateTicket", () => {
  it("PUTs the body, including agent_id: null for unassigning", async () => {
    const fetchMock = stubFetch(true, 200, { id: 1, agent_id: null });
    vi.stubGlobal("fetch", fetchMock);

    await updateTicket(1, { agent_id: null });

    expect(fetchMock).toHaveBeenCalledWith("/api/tickets/1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: null }),
    });
  });

  it("throws when the server rejects an unknown agent_id", async () => {
    vi.stubGlobal("fetch", stubFetch(false, 404));

    await expect(updateTicket(1, { agent_id: 9999 })).rejects.toThrow("PUT /tickets/1: 404");
  });
});

describe("createTicket", () => {
  it("POSTs the body and returns the created ticket", async () => {
    const fetchMock = stubFetch(true, 201, { id: 7, subject: "Help needed" });
    vi.stubGlobal("fetch", fetchMock);

    const ticket = await createTicket({
      subject: "Help needed",
      customer_name: "Test User",
      customer_email: "test@example.com",
    });

    expect(ticket.id).toBe(7);
    expect(fetchMock).toHaveBeenCalledWith("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: "Help needed",
        customer_name: "Test User",
        customer_email: "test@example.com",
      }),
    });
  });
});

describe("deleteTicket", () => {
  it("treats a 204 as success", async () => {
    const fetchMock = stubFetch(false, 204);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteTicket(3)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/tickets/3", { method: "DELETE" });
  });

  it("throws on a non-204 error response", async () => {
    vi.stubGlobal("fetch", stubFetch(false, 500));

    await expect(deleteTicket(3)).rejects.toThrow("DELETE /tickets/3: 500");
  });
});
