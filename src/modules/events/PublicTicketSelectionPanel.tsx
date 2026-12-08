import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { formatMinorToNaira } from "../../shared/money/naira.mjs";
import {
  calculateTicketSelectionTotal,
  selectableTicketMaximum,
} from "./ticket-selection.mjs";
import {
  clearPendingOrderAttempt,
  createOrderIntent,
  getCommerceCapabilities,
  orderAttemptStorageKey,
  readPendingOrderAttempt,
  savePendingOrderAttempt,
  type CommerceOrder,
  type CreateOrderIntentRequest,
  type PendingOrderAttempt,
} from "./commerce.api";
import {
  getPublicTicketTypes,
  type PublicTicketType,
} from "./public-ticketing.api";
import "./public-ticket-selection.css";

function eventDate(value: string | null, timezone: string) {
  if (!value) return null;
  try {
    return new Intl.DateTimeFormat("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(value));
  } catch {
    return null;
  }
}

function apiErrorCode(error: ApiError) {
  return error.code;
}

function accessError(error: unknown) {
  if (!(error instanceof ApiError)) return null;
  const code = apiErrorCode(error);
  if (error.status === 401 || code === "AUTHENTICATION_REQUIRED" || code === "UNAUTHENTICATED") {
    return "Sign in to view ticket options for this event.";
  }
  if (error.status === 403 || code === "EVENT_CHECKOUT_ACCESS_REQUIRED") {
    return "This event requires approved access. Sign in with an eligible account or contact the organizer.";
  }
  if (code === "EVENT_NOT_SELLABLE" || code === "EVENT_ADMISSION_CLOSED") {
    return "Ticket sales are not currently available for this event.";
  }
  return null;
}

function TicketOption({
  ticketType,
  timezone,
  quantity,
  disabled,
  onQuantityChange,
}: {
  ticketType: PublicTicketType;
  timezone: string;
  quantity: number;
  disabled: boolean;
  onQuantityChange: (quantity: number) => void;
}) {
  const maximum = selectableTicketMaximum(ticketType);
  const minimum = ticketType.minPerOrder;
  const canSelect = maximum >= minimum && maximum > 0;
  const salesEnd = eventDate(ticketType.salesEndsAt, timezone);

  return (
    <article className="public-ticket-card">
      <div className="public-ticket-card-top">
        <div>
          <span className="public-ticket-class">
            {ticketType.admissionClass || "ADMISSION"}
          </span>
          <h3>{ticketType.name}</h3>
        </div>
        <strong className="public-ticket-price">
          {formatMinorToNaira(ticketType.currentVersion.unitPriceMinor)}
        </strong>
      </div>
      {ticketType.description && (
        <p className="public-ticket-description">{ticketType.description}</p>
      )}
      <div className="public-ticket-meta">
        <span>{ticketType.availableQuantity.toLocaleString("en-NG")} available</span>
        <span>
          {minimum}–{ticketType.maxPerOrder} per order
        </span>
        {salesEnd && <span>Sales end {salesEnd}</span>}
      </div>
      {ticketType.currentVersion.benefits.length > 0 && (
        <div className="public-ticket-benefits">
          {ticketType.currentVersion.benefits.map((benefit) => (
            <span key={benefit.code}>
              {benefit.name} × {benefit.quantity}
            </span>
          ))}
        </div>
      )}
      <div className="public-ticket-select-row">
        <label>
          Select quantity
          <select
            aria-label={`Quantity for ${ticketType.name}`}
            value={quantity}
            disabled={!canSelect || disabled}
            onChange={(event) => onQuantityChange(Number(event.target.value))}
          >
            <option value={0}>Not selected</option>
            {canSelect &&
              Array.from(
                { length: maximum - minimum + 1 },
                (_, index) => minimum + index,
              ).map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
          </select>
        </label>
        {!canSelect && (
          <span className="public-ticket-unavailable">
            {ticketType.availableQuantity === 0
              ? "Sold out"
              : "Below minimum order"}
          </span>
        )}
      </div>
    </article>
  );
}

export function PublicTicketSelectionPanel({
  eventId,
  timezone,
}: {
  eventId: string;
  timezone: string;
}) {
  const auth = useAuth();
  const authenticated = auth.status === "authenticated";
  const accessToken = authenticated ? auth.accessToken : undefined;
  const identityKey = authenticated ? auth.user.id : "guest";
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [pendingAttempt, setPendingAttempt] = useState<PendingOrderAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderIntent, setOrderIntent] = useState<CommerceOrder | null>(null);
  const [orderError, setOrderError] = useState<unknown>(null);
  const attemptStorageKey = authenticated
    ? orderAttemptStorageKey(auth.user.id, eventId)
    : null;

  const catalogue = useQuery({
    queryKey: ["public-ticket-catalogue", eventId, identityKey],
    queryFn: () => getPublicTicketTypes(eventId, accessToken),
    enabled: auth.status !== "loading",
    staleTime: 20_000,
  });
  const capabilities = useQuery({
    queryKey: ["commerce-capabilities", identityKey],
    queryFn: () => getCommerceCapabilities(accessToken!),
    enabled: authenticated,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!attemptStorageKey) {
      setPendingAttempt(null);
      return;
    }
    const attempt = readPendingOrderAttempt(attemptStorageKey);
    setPendingAttempt(attempt);
    if (attempt) {
      setQuantities(
        Object.fromEntries(
          attempt.request.items.map((item) => [item.ticketTypeId, item.quantity]),
        ),
      );
    }
  }, [attemptStorageKey]);

  const ticketTypes = catalogue.data ?? [];
  const selected = ticketTypes
    .map((ticketType) => ({
      ticketType,
      quantity: Math.min(
        quantities[ticketType.id] ?? 0,
        selectableTicketMaximum(ticketType),
      ),
    }))
    .filter((item) => item.quantity > 0);
  const selectedCount = selected.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const totalMinor = calculateTicketSelectionTotal(
    selected.map((item) => ({
      unitPriceMinor: item.ticketType.currentVersion.unitPriceMinor,
      quantity: item.quantity,
    })),
  );
  const restrictedMessage = catalogue.isError
    ? accessError(catalogue.error)
    : null;
  const canCreateOrderIntent =
    capabilities.data?.orderIntents.enabled === true &&
    capabilities.data.orderIntents.domains.includes("TICKETING");

  async function submitOrderIntent() {
    if (!authenticated || !attemptStorageKey || !accessToken || submitting) return;
    setOrderError(null);
    setSubmitting(true);
    try {
      let attempt = pendingAttempt;
      if (!attempt) {
        const request: CreateOrderIntentRequest = {
          items: selected.map(({ ticketType, quantity }) => ({
            domain: "TICKETING",
            eventId,
            ticketTypeId: ticketType.id,
            quantity,
          })),
        };
        attempt = savePendingOrderAttempt(attemptStorageKey, request);
        setPendingAttempt(attempt);
      }
      const result = await createOrderIntent(
        accessToken,
        attempt.idempotencyKey,
        attempt.request,
      );
      clearPendingOrderAttempt(attemptStorageKey, attempt.idempotencyKey);
      setPendingAttempt(null);
      setOrderIntent(result.order);
      setQuantities({});
    } catch (error) {
      setOrderError(error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="public-ticket-selection"
      aria-labelledby="public-ticket-selection-title"
    >
      <div className="public-ticket-section-heading">
        <div>
          <p className="eyebrow">ADMISSION OPTIONS</p>
          <h2 id="public-ticket-selection-title">Choose your tickets.</h2>
          <p>
            Prices and availability come from the live ticket catalogue. Your
            selection here is only a preview.
          </p>
        </div>
      </div>

      {auth.status === "loading" && (
        <div className="public-ticket-state" role="status">
          Checking access…
        </div>
      )}
      {catalogue.isPending && auth.status !== "loading" && (
        <div className="public-ticket-state" role="status">
          Loading ticket options…
        </div>
      )}
      {catalogue.isError && restrictedMessage && (
        <div className="public-ticket-access-state">
          <p>{restrictedMessage}</p>
          {(catalogue.error instanceof ApiError &&
            (catalogue.error.status === 401 ||
              apiErrorCode(catalogue.error) === "AUTHENTICATION_REQUIRED" ||
              apiErrorCode(catalogue.error) === "UNAUTHENTICATED")) && (
            <Link to="/login">Sign in</Link>
          )}
        </div>
      )}
      {catalogue.isError && !restrictedMessage && (
        <div className="public-ticket-access-state">
          <p>Ticket options could not be loaded: {catalogue.error.message}</p>
          <button type="button" onClick={() => void catalogue.refetch()}>
            Retry
          </button>
        </div>
      )}
      {authenticated && pendingAttempt && canCreateOrderIntent && !catalogue.isSuccess && !orderIntent && (
        <div className="commerce-order-error">
          <p>An earlier order request has not received a confirmed response.</p>
          <span>Retry the stored request with its original idempotency key.</span>
          <button
            className="commerce-order-button"
            type="button"
            disabled={submitting}
            onClick={() => void submitOrderIntent()}
          >
            {submitting ? "Retrying…" : "Retry pending order request"}
          </button>
        </div>
      )}
      {catalogue.isSuccess && ticketTypes.length === 0 && (
        <div className="public-ticket-state">
          No ticket types are currently on sale.
        </div>
      )}
      {catalogue.isSuccess && ticketTypes.length > 0 && (
        <>
          <div className="public-ticket-grid">
            {ticketTypes.map((ticketType) => (
              <TicketOption
                key={ticketType.id}
                ticketType={ticketType}
                timezone={timezone}
                quantity={Math.min(
                  quantities[ticketType.id] ?? 0,
                  selectableTicketMaximum(ticketType),
                )}
                disabled={Boolean(pendingAttempt)}
                onQuantityChange={(quantity) =>
                  setQuantities((current) => ({
                    ...current,
                    [ticketType.id]: quantity,
                  }))
                }
              />
            ))}
          </div>
          <div className="public-ticket-selection-summary" aria-live="polite">
            <div>
              <span>Selection preview</span>
              <strong>
                {selectedCount} {selectedCount === 1 ? "ticket" : "tickets"}
              </strong>
            </div>
            <div>
              <span>Estimated total — not payable</span>
              <strong>{formatMinorToNaira(totalMinor)}</strong>
            </div>
          </div>

          {auth.status === "anonymous" && (
            <p className="commerce-order-note">
              <Link to="/login">Sign in</Link> to start an order.
            </p>
          )}
          {auth.status === "unavailable" && (
            <p className="commerce-order-note" role="status">
              Your session could not be verified. Retry sign-in before creating an order.
            </p>
          )}
          {authenticated && capabilities.isPending && (
            <p className="commerce-order-note" role="status">
              Checking whether order intents are enabled…
            </p>
          )}
          {authenticated && capabilities.isError && (
            <div className="commerce-order-error" role="alert">
              Commerce availability could not be checked. Retry before proceeding.
              <button type="button" onClick={() => void capabilities.refetch()}>
                Retry
              </button>
              {capabilities.error instanceof ApiError && capabilities.error.requestId && (
                <small>Request ID: {capabilities.error.requestId}</small>
              )}
            </div>
          )}
          {authenticated && capabilities.isSuccess && !canCreateOrderIntent && (
            <p className="commerce-order-note">
              Ticket order intents are not enabled for this release.
            </p>
          )}
          {pendingAttempt && (
            <p className="commerce-order-note" role="status">
              An order request is awaiting a confirmed response. Retry this exact selection; do not change quantities or start another attempt.
            </p>
          )}
          {orderIntent && (
            <div className="commerce-order-success" role="status">
              <strong>Order intent created: {orderIntent.reference}</strong>
              <span>
                Status: {orderIntent.status}. This does not reserve tickets, confirm admission or collect payment.
              </span>
              <Link to="/account/orders">Track this order</Link>
            </div>
          )}
          {orderError && (
            <div className="commerce-order-error" role="alert">
              <p>
                {orderError instanceof Error
                  ? orderError.message
                  : "The order request could not be completed."}
              </p>
              {orderError instanceof ApiError && orderError.code && (
                <small>Error code: {orderError.code}</small>
              )}
              {orderError instanceof ApiError && orderError.requestId && (
                <small>Request ID: {orderError.requestId}</small>
              )}
              <span>
                The request key and exact selection have been retained for a safe retry.
              </span>
            </div>
          )}
          {authenticated && canCreateOrderIntent && !orderIntent && (
            <button
              className="commerce-order-button"
              type="button"
              disabled={submitting || (!pendingAttempt && selectedCount === 0)}
              onClick={() => void submitOrderIntent()}
            >
              {submitting
                ? "Submitting…"
                : pendingAttempt
                  ? "Retry order request"
                  : "Create order intent"}
            </button>
          )}
          <p className="public-ticket-reservation-note">
            An order intent is a request, not a reservation or ticket. Follow its server-owned status in your order list. Reservation and fulfilment actions appear only when the backend releases those capabilities; payments remain separate.
          </p>
        </>
      )}
    </section>
  );
}
