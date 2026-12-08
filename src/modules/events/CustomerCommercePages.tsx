import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { formatMinorToNaira } from "../../shared/money/naira.mjs";
import {
  acceptZeroValueOrder,
  getCommerceCapabilities,
  initiateOrderReservations,
  listCustomerOrders,
  type CommerceOrder,
} from "./commerce.api";
import {
  getCustomerTicketCredential,
  listCustomerTickets,
} from "./customer-ticketing.api";
import "./customer-commerce.css";

function orderStatusMessage(order: CommerceOrder) {
  switch (order.status) {
    case "CREATED":
      return "Your order request is recorded. Tickets are not held yet.";
    case "RESERVING":
      return "The system is checking and reserving ticket inventory.";
    case "RESERVED":
      return order.pricing.totalMinor === "0"
        ? "Your zero-value order is reserved and can be accepted for ticket issuance when fulfilment is enabled."
        : "Your ticket inventory is reserved. Payment is not available in this release.";
    case "FULFILMENT_PENDING":
      return "Your accepted order is waiting for ticket issuance.";
    case "CONFIRMED":
      return "Ticket issuance is complete. Open your ticket wallet to view admission details.";
    case "PARTIALLY_FULFILLED":
      return "Some tickets were issued, but this order is not fully complete. Contact support before retrying.";
    case "COMPENSATING":
      return "The system is resolving an incomplete reservation. Do not create a duplicate order.";
    case "FAILED":
      return "This order could not be completed.";
    case "CANCELLED":
      return "This order was cancelled.";
    case "EXPIRED":
      return "This order expired before completion.";
  }
}

function OrderCard({
  order,
  reservationsEnabled,
  fulfilmentEnabled,
  busy,
  onReserve,
  onAccept,
}: {
  order: CommerceOrder;
  reservationsEnabled: boolean;
  fulfilmentEnabled: boolean;
  busy: boolean;
  onReserve: () => void;
  onAccept: () => void;
}) {
  const total = order.pricing.totalMinor;
  const canReserve = order.status === "CREATED" && reservationsEnabled;
  const canAccept =
    order.status === "RESERVED" &&
    total === "0" &&
    fulfilmentEnabled;

  return (
    <article className="customer-commerce-card">
      <div className="customer-commerce-card-heading">
        <div>
          <span className="eyebrow">ORDER {order.reference}</span>
          <h2>{order.status.replaceAll("_", " ")}</h2>
        </div>
        <strong>{total === null ? "Pending total" : formatMinorToNaira(total)}</strong>
      </div>
      <p className="customer-commerce-message">{orderStatusMessage(order)}</p>
      <div className="customer-commerce-lines">
        {order.items.map((item) => (
          <div className="customer-commerce-line" key={item.id}>
            <span>{item.title}</span>
            <span>× {item.quantity}</span>
            <strong>{item.lineAmountMinor === null ? "Pending" : formatMinorToNaira(item.lineAmountMinor)}</strong>
          </div>
        ))}
      </div>
      {order.reservationGroups && order.reservationGroups.length > 0 && (
        <div className="customer-commerce-groups">
          {order.reservationGroups.map((group) => (
            <span key={group.id}>{group.sourceType.replaceAll("_", " ")} · {group.status.replaceAll("_", " ")}</span>
          ))}
        </div>
      )}
      {canReserve && (
        <button type="button" className="commerce-order-button" disabled={busy} onClick={onReserve}>
          {busy ? "Starting reservation…" : "Reserve tickets"}
        </button>
      )}
      {order.status === "CREATED" && !reservationsEnabled && (
        <p className="commerce-order-note">
          Reservations are not released by the server yet. No inventory is held.
        </p>
      )}
      {order.status === "RESERVED" && total !== "0" && (
        <p className="commerce-order-note">
          This order has a positive balance. Payment is deliberately unavailable; do not treat the reservation as a confirmed ticket.
        </p>
      )}
      {order.status === "RESERVED" && total === "0" && !fulfilmentEnabled && (
        <p className="commerce-order-note">
          Zero-value acceptance and ticket issuance are not released by the server yet.
        </p>
      )}
      {canAccept && (
        <button type="button" className="commerce-order-button" disabled={busy} onClick={onAccept}>
          {busy ? "Accepting order…" : "Accept zero-value order"}
        </button>
      )}
      {order.status === "CONFIRMED" && (
        <Link className="customer-commerce-link" to="/account/tickets">View issued tickets</Link>
      )}
      <small>Last updated {new Date(order.updatedAt).toLocaleString("en-NG")}</small>
    </article>
  );
}

export function CustomerOrdersPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : "";
  const customerId = auth.status === "authenticated" ? auth.user.id : "anonymous";
  const capabilities = useQuery({
    queryKey: ["commerce-capabilities", customerId],
    queryFn: () => getCommerceCapabilities(accessToken),
    enabled: Boolean(accessToken),
  });
  const orders = useInfiniteQuery({
    queryKey: ["customer-orders", customerId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listCustomerOrders(accessToken, { limit: 20, cursor: pageParam }),
    getNextPageParam: (page) => page.page.hasMore ? page.page.nextCursor ?? undefined : undefined,
    enabled: Boolean(accessToken),
    refetchInterval: (query) => {
      const active = query.state.data?.pages.some((page) =>
        page.orders.some((order) =>
          ["RESERVING", "FULFILMENT_PENDING", "COMPENSATING"].includes(order.status),
        ),
      );
      return active ? 3_000 : false;
    },
  });
  const action = useMutation({
    mutationFn: async (input: { orderId: string; action: "reserve" | "accept" }) =>
      input.action === "reserve"
        ? initiateOrderReservations(accessToken, input.orderId)
        : acceptZeroValueOrder(accessToken, input.orderId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["customer-orders", customerId] });
    },
  });

  if (auth.status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (auth.status !== "authenticated") return <Navigate to="/login" replace state={{ from: { pathname: "/account/orders" } }} />;

  const allOrders = orders.data?.pages.flatMap((page) => page.orders) ?? [];
  const capability = capabilities.data;

  return (
    <section className="customer-commerce-page">
      <header className="customer-commerce-heading">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>Your orders.</h1>
        <p>Track each order from request through reservation and ticket issuance. An order is not a ticket until the backend confirms fulfilment.</p>
        <nav aria-label="Account purchases">
          <Link to="/account/orders" aria-current="page">Orders</Link>
          <Link to="/account/tickets">Ticket wallet</Link>
        </nav>
      </header>

      {capabilities.isError && (
        <div className="commerce-order-error" role="alert">
          Commerce capabilities could not be checked. Order actions remain unavailable.
          <button type="button" onClick={() => void capabilities.refetch()}>Retry</button>
        </div>
      )}
      {orders.isPending && <p className="customer-commerce-state" role="status">Loading your orders…</p>}
      {orders.isError && (
        <div className="customer-commerce-state" role="alert">
          <p>{orders.error instanceof Error ? orders.error.message : "Your orders could not be loaded."}</p>
          <button type="button" onClick={() => void orders.refetch()}>Retry</button>
        </div>
      )}
      {orders.isSuccess && allOrders.length === 0 && (
        <div className="customer-commerce-state">
          <h2>No orders yet.</h2>
          <p>Choose tickets from an event page to create your first order request.</p>
          <Link to="/events">Explore events</Link>
        </div>
      )}
      {action.isError && (
        <div className="commerce-order-error" role="alert">
          <p>{action.error instanceof ApiError ? action.error.message : "The order action failed."}</p>
          {action.error instanceof ApiError && action.error.code && <small>Error code: {action.error.code}</small>}
          {action.error instanceof ApiError && action.error.requestId && <small>Request ID: {action.error.requestId}</small>}
        </div>
      )}
      <div className="customer-commerce-list">
        {allOrders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            reservationsEnabled={capability?.reservations.enabled === true}
            fulfilmentEnabled={capability?.fulfilment.enabled === true}
            busy={action.isPending && action.variables?.orderId === order.id}
            onReserve={() => action.mutate({ orderId: order.id, action: "reserve" })}
            onAccept={() => action.mutate({ orderId: order.id, action: "accept" })}
          />
        ))}
      </div>
      {orders.hasNextPage && (
        <button className="commerce-order-button" type="button" disabled={orders.isFetchingNextPage} onClick={() => void orders.fetchNextPage()}>
          {orders.isFetchingNextPage ? "Loading…" : "Load more orders"}
        </button>
      )}
    </section>
  );
}

export function CustomerTicketsPage() {
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : "";
  const customerId = auth.status === "authenticated" ? auth.user.id : "anonymous";
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [credentialError, setCredentialError] = useState("");
  const [loadingTicketId, setLoadingTicketId] = useState<string | null>(null);
  const tickets = useInfiniteQuery({
    queryKey: ["customer-tickets", customerId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listCustomerTickets(accessToken, { limit: 25, cursor: pageParam }),
    getNextPageParam: (page) => page.pageInfo.hasMore ? page.pageInfo.nextCursor ?? undefined : undefined,
    enabled: Boolean(accessToken),
  });

  if (auth.status === "loading") return <p className="state-message">Restoring your session…</p>;
  if (auth.status !== "authenticated") return <Navigate to="/login" replace state={{ from: { pathname: "/account/tickets" } }} />;

  const items = tickets.data?.pages.flatMap((page) => page.items) ?? [];

  async function revealCredential(ticketId: string) {
    setLoadingTicketId(ticketId);
    setCredentialError("");
    try {
      const ticket = await getCustomerTicketCredential(accessToken, ticketId);
      setCredentials((current) => ({ ...current, [ticketId]: ticket.credential }));
    } catch (error) {
      setCredentialError(error instanceof ApiError ? error.message : "The admission credential could not be retrieved.");
    } finally {
      setLoadingTicketId(null);
    }
  }

  async function copyCredential(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setCredentialError("Clipboard access is unavailable. Select and copy the credential manually.");
    }
  }

  return (
    <section className="customer-commerce-page">
      <header className="customer-commerce-heading">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>Ticket wallet.</h1>
        <p>Only issued active tickets appear here. Admission credentials are retrieved on demand and kept in memory in this page.</p>
        <nav aria-label="Account purchases">
          <Link to="/account/orders">Orders</Link>
          <Link to="/account/tickets" aria-current="page">Ticket wallet</Link>
        </nav>
      </header>
      {credentialError && <div className="commerce-order-error" role="alert">{credentialError}</div>}
      {tickets.isPending && <p className="customer-commerce-state" role="status">Loading your tickets…</p>}
      {tickets.isError && (
        <div className="customer-commerce-state" role="alert">
          <p>{tickets.error instanceof Error ? tickets.error.message : "Your tickets could not be loaded."}</p>
          <button type="button" onClick={() => void tickets.refetch()}>Retry</button>
        </div>
      )}
      {tickets.isSuccess && items.length === 0 && (
        <div className="customer-commerce-state">
          <h2>Your wallet is empty.</h2>
          <p>Tickets will appear here after an order has been successfully fulfilled.</p>
          <Link to="/events">Explore events</Link>
        </div>
      )}
      <div className="customer-ticket-list">
        {items.map((ticket) => (
          <article className="customer-ticket-card" key={ticket.id}>
            <div className="customer-ticket-heading">
              <div>
                <span className="eyebrow">{ticket.publicReference}</span>
                <h2>{ticket.eventTitle}</h2>
                <p>{ticket.ticketName}{ticket.admissionClass ? ` · ${ticket.admissionClass}` : ""}</p>
              </div>
              <span className={ticket.status === "ACTIVE" ? "customer-ticket-status is-active" : "customer-ticket-status"}>{ticket.status}</span>
            </div>
            <dl>
              <div><dt>Event date</dt><dd>{ticket.eventStartsAt ? new Date(ticket.eventStartsAt).toLocaleString("en-NG") : "To be announced"}</dd></div>
              <div><dt>Issued</dt><dd>{new Date(ticket.issuedAt).toLocaleString("en-NG")}</dd></div>
            </dl>
            {ticket.status === "ACTIVE" && !credentials[ticket.id] && (
              <button className="commerce-order-button" type="button" disabled={loadingTicketId === ticket.id} onClick={() => void revealCredential(ticket.id)}>
                {loadingTicketId === ticket.id ? "Retrieving…" : "Reveal admission credential"}
              </button>
            )}
            {credentials[ticket.id] && (
              <div className="customer-ticket-credential">
                <label htmlFor={`credential-${ticket.id}`}>Admission credential</label>
                <textarea id={`credential-${ticket.id}`} readOnly value={credentials[ticket.id]} rows={3} />
                <div>
                  <button type="button" onClick={() => void copyCredential(credentials[ticket.id])}>Copy credential</button>
                  <button type="button" onClick={() => setCredentials((current) => {
                    const next = { ...current };
                    delete next[ticket.id];
                    return next;
                  })}>Hide credential</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      {tickets.hasNextPage && (
        <button className="commerce-order-button" type="button" disabled={tickets.isFetchingNextPage} onClick={() => void tickets.fetchNextPage()}>
          {tickets.isFetchingNextPage ? "Loading…" : "Load more tickets"}
        </button>
      )}
    </section>
  );
}
