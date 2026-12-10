import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthProvider";
import { ApiError } from "../../shared/api/api-client";
import { CollectionToolbar } from "../../shared/collections/CollectionToolbar";
import { useCollectionViewPreference } from "../../shared/collections/useCollectionViewPreference";
import {
  getManagedEventsPage,
  managedEventsPickerKey,
  type ManagedEvent,
  type Organization,
} from "./organizer.api";
import {
  isoToLocalDateTime,
  localDateTimeToIso,
} from "./event-time.mjs";
import {
  formatMinorToNaira,
  minorToNairaInput,
  parseNairaToMinor,
} from "../../shared/money/naira.mjs";
import {
  adjustTicketTypeCapacity,
  changeTicketTypeStatus,
  createManagedTicketType,
  createTicketTypeVersion,
  getManagedTicketHolds,
  getManagedTicketTypes,
  updateTicketTypeSalesRules,
  type CreateTicketTypeInput,
  type CreateTicketTypeVersionInput,
  type ManagedTicketType,
  type TicketBenefit,
  type TicketCapacityAdjustmentInput,
  type TicketHoldStatus,
  type TicketSalesRulesInput,
  type TicketTypeStatus,
} from "./ticketing.api";
import "./ticketing-workspace.css";

type WorkspaceContext = { organization: Organization };
type EditorState =
  | { kind: "create" }
  | { kind: "version" | "sales" | "capacity"; ticketTypeId: string }
  | null;
type BenefitDraft = {
  code: string;
  name: string;
  quantity: string;
  validForMinutes: string;
};

const ticketTypesKey = (userId: string, organizationId: string, eventId: string) =>
  ["ticketing", "types", userId, organizationId, eventId] as const;
const ticketHoldsKey = (
  userId: string,
  organizationId: string,
  eventId: string,
  status: TicketHoldStatus | "ALL",
) => ["ticketing", "holds", userId, organizationId, eventId, status] as const;

function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : "The request could not be completed. Try again.";
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (part) => part.toUpperCase());
}

function eventDate(value: string | null, timezone: string) {
  if (!value) return "Not scheduled";
  try {
    return new Intl.DateTimeFormat("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone,
    }).format(new Date(value));
  } catch {
    return new Date(value).toLocaleString();
  }
}

function localValue(value: string | null, timezone: string) {
  if (!value) return "";
  try {
    return isoToLocalDateTime(value, timezone);
  } catch {
    return "";
  }
}

function isSellableManagementState(event: ManagedEvent) {
  return event.status === "PUBLISHED" || event.status === "SALES_PAUSED";
}

function isEditableEvent(event: ManagedEvent) {
  return isSellableManagementState(event) && event.moderationStatus === "CLEAR";
}

function canCreateTicketType(event: ManagedEvent) {
  return event.status === "PUBLISHED" && event.moderationStatus === "CLEAR";
}

function emptyBenefit(): BenefitDraft {
  return { code: "", name: "", quantity: "1", validForMinutes: "" };
}

function normalizeBenefits(benefits: BenefitDraft[]): TicketBenefit[] {
  const populated = benefits.filter(
    (benefit) =>
      benefit.code.trim() ||
      benefit.name.trim() ||
      benefit.validForMinutes.trim(),
  );
  if (populated.length > 30) {
    throw new RangeError("A ticket type can include at most 30 benefits.");
  }
  return populated.map((benefit) => {
    const quantity = Number(benefit.quantity);
    const validForMinutes = benefit.validForMinutes.trim()
      ? Number(benefit.validForMinutes)
      : undefined;
    if (!benefit.code.trim() || !benefit.name.trim()) {
      throw new RangeError("Complete both the benefit code and name.");
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      throw new RangeError("Benefit quantity must be between 1 and 1000.");
    }
    if (
      validForMinutes !== undefined &&
      (!Number.isInteger(validForMinutes) ||
        validForMinutes < 1 ||
        validForMinutes > 10080)
    ) {
      throw new RangeError("Benefit validity must be between 1 and 10080 minutes.");
    }
    return {
      code: benefit.code.trim(),
      name: benefit.name.trim(),
      quantity,
      ...(validForMinutes !== undefined ? { validForMinutes } : {}),
    };
  });
}

function benefitDrafts(benefits: TicketBenefit[]): BenefitDraft[] {
  return benefits.map((benefit) => ({
    code: benefit.code,
    name: benefit.name,
    quantity: String(benefit.quantity),
    validForMinutes: benefit.validForMinutes
      ? String(benefit.validForMinutes)
      : "",
  }));
}

function BenefitEditor({
  benefits,
  onChange,
}: {
  benefits: BenefitDraft[];
  onChange: (next: BenefitDraft[]) => void;
}) {
  function update(index: number, key: keyof BenefitDraft, value: string) {
    onChange(
      benefits.map((benefit, benefitIndex) =>
        benefitIndex === index ? { ...benefit, [key]: value } : benefit,
      ),
    );
  }

  return (
    <fieldset className="ticketing-benefits-editor">
      <legend>Included benefits <span>Optional</span></legend>
      {benefits.length === 0 && (
        <p className="ticketing-field-help">No benefits attached to this ticket type.</p>
      )}
      {benefits.map((benefit, index) => (
        <div className="ticketing-benefit-row" key={index}>
          <label>
            Benefit code
            <input
              value={benefit.code}
              onChange={(event) => update(index, "code", event.target.value)}
              maxLength={80}
              placeholder="drink-token"
            />
          </label>
          <label>
            Benefit name
            <input
              value={benefit.name}
              onChange={(event) => update(index, "name", event.target.value)}
              maxLength={160}
              placeholder="Welcome drink"
            />
          </label>
          <label>
            Quantity
            <input
              type="number"
              min={1}
              max={1000}
              value={benefit.quantity}
              onChange={(event) => update(index, "quantity", event.target.value)}
            />
          </label>
          <label>
            Valid for (minutes)
            <input
              type="number"
              min={1}
              max={10080}
              value={benefit.validForMinutes}
              onChange={(event) => update(index, "validForMinutes", event.target.value)}
              placeholder="Optional"
            />
          </label>
          <button
            className="ticketing-text-button"
            type="button"
            onClick={() => onChange(benefits.filter((_, itemIndex) => itemIndex !== index))}
          >
            Remove benefit
          </button>
        </div>
      ))}
      <button
        className="button-secondary ticketing-add-benefit"
        type="button"
        disabled={benefits.length >= 30}
        onClick={() => onChange([...benefits, emptyBenefit()])}
      >
        Add benefit
      </button>
    </fieldset>
  );
}

function TicketTypeCreateForm({
  event,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  event: ManagedEvent;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (input: CreateTicketTypeInput) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [admissionClass, setAdmissionClass] = useState("");
  const [price, setPrice] = useState("");
  const [capacity, setCapacity] = useState("100");
  const [minPerOrder, setMinPerOrder] = useState("1");
  const [maxPerOrder, setMaxPerOrder] = useState("10");
  const [salesStartsAt, setSalesStartsAt] = useState("");
  const [salesEndsAt, setSalesEndsAt] = useState("");
  const [transferable, setTransferable] = useState(false);
  const [benefits, setBenefits] = useState<BenefitDraft[]>([]);
  const [formError, setFormError] = useState("");

  function submit(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    try {
      const priceMinor = parseNairaToMinor(price);
      const minimum = Number(minPerOrder);
      const maximum = Number(maxPerOrder);
      if (!Number.isInteger(minimum) || !Number.isInteger(maximum) || maximum < minimum) {
        throw new RangeError("Maximum per order must be greater than or equal to minimum per order.");
      }
      const start = salesStartsAt
        ? localDateTimeToIso(salesStartsAt, event.timezone)
        : undefined;
      const end = salesEndsAt
        ? localDateTimeToIso(salesEndsAt, event.timezone)
        : undefined;
      if (start && end && Date.parse(end) <= Date.parse(start)) {
        throw new RangeError("Sales end must be after sales start.");
      }
      const input: CreateTicketTypeInput = {
        name: name.trim(),
        priceMinor,
        currency: "NGN",
        benefits: normalizeBenefits(benefits),
        capacity: Number(capacity),
        minPerOrder: Number(minPerOrder),
        maxPerOrder: Number(maxPerOrder),
        transferable,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(admissionClass.trim()
          ? { admissionClass: admissionClass.trim() }
          : {}),
        ...(start ? { salesStartsAt: start } : {}),
        ...(end ? { salesEndsAt: end } : {}),
      };
      setFormError("");
      onSubmit(input);
    } catch (submitError) {
      setFormError(errorMessage(submitError));
    }
  }

  return (
    <form className="ticketing-editor-form" onSubmit={submit}>
      <div className="ticketing-editor-heading">
        <div>
          <p className="eyebrow">NEW TICKET TYPE</p>
          <h3>Create a ticket type</h3>
          <p>Prices are entered in Naira and stored as exact minor units.</p>
        </div>
      </div>
      <div className="ticketing-form-grid">
        <label>
          Ticket name
          <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} placeholder="General Admission" />
        </label>
        <label>
          Admission class
          <input value={admissionClass} onChange={(event) => setAdmissionClass(event.target.value)} maxLength={120} placeholder="General, VIP, Balcony…" />
        </label>
        <label className="ticketing-field-wide">
          Description
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} placeholder="What does this ticket include?" />
        </label>
        <label>
          Price (NGN)
          <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required placeholder="2500.00" />
        </label>
        <label>
          Total capacity
          <input type="number" min={1} max={1000000} value={capacity} onChange={(event) => setCapacity(event.target.value)} required />
        </label>
        <label>
          Minimum per order
          <input type="number" min={1} max={100} value={minPerOrder} onChange={(event) => setMinPerOrder(event.target.value)} required />
        </label>
        <label>
          Maximum per order
          <input type="number" min={1} max={100} value={maxPerOrder} onChange={(event) => setMaxPerOrder(event.target.value)} required />
        </label>
        <label>
          Sales start ({event.timezone})
          <input type="datetime-local" value={salesStartsAt} onChange={(event) => setSalesStartsAt(event.target.value)} />
        </label>
        <label>
          Sales end ({event.timezone})
          <input type="datetime-local" value={salesEndsAt} onChange={(event) => setSalesEndsAt(event.target.value)} />
        </label>
      </div>
      <label className="ticketing-checkbox">
        <input type="checkbox" checked={transferable} onChange={(event) => setTransferable(event.target.checked)} />
        <span>Allow this ticket type to be transferable</span>
      </label>
      <BenefitEditor benefits={benefits} onChange={setBenefits} />
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="ticketing-form-actions">
        <button type="submit" disabled={pending || !name.trim() || !price.trim() || !capacity.trim()}>{pending ? "Creating…" : "Create ticket type"}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function TicketVersionForm({
  ticketType,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  ticketType: ManagedTicketType;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (input: CreateTicketTypeVersionInput) => void;
}) {
  const current = ticketType.currentVersion;
  const [name, setName] = useState(current?.name ?? ticketType.name);
  const [description, setDescription] = useState(current?.description ?? "");
  const [admissionClass, setAdmissionClass] = useState(current?.admissionClass ?? "");
  const [price, setPrice] = useState(current ? minorToNairaInput(current.unitPriceMinor) : "");
  const [transferable, setTransferable] = useState(current?.transferable ?? false);
  const [benefits, setBenefits] = useState<BenefitDraft[]>(
    benefitDrafts(current?.benefits ?? []),
  );
  const [formError, setFormError] = useState("");

  function submit(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    if (!current) {
      setFormError("The current ticket version is unavailable. Reload the catalogue.");
      return;
    }
    try {
      const input: CreateTicketTypeVersionInput = {
        expectedCurrentVersion: current.version,
        name: name.trim(),
        description: description.trim() || null,
        admissionClass: admissionClass.trim() || null,
        priceMinor: parseNairaToMinor(price),
        currency: "NGN",
        benefits: normalizeBenefits(benefits),
        transferable,
      };
      setFormError("");
      onSubmit(input);
    } catch (submitError) {
      setFormError(errorMessage(submitError));
    }
  }

  return (
    <form className="ticketing-editor-form" onSubmit={submit}>
      <div className="ticketing-editor-heading">
        <div>
          <p className="eyebrow">IMMUTABLE VERSION UPDATE</p>
          <h3>Create version {current ? current.version + 1 : "—"}</h3>
          <p>Version {current?.version ?? "—"} remains unchanged. Existing holds keep their original price and benefit snapshot.</p>
        </div>
      </div>
      <div className="ticketing-form-grid">
        <label>
          Ticket name
          <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} />
        </label>
        <label>
          Admission class
          <input value={admissionClass} onChange={(event) => setAdmissionClass(event.target.value)} maxLength={120} />
        </label>
        <label className="ticketing-field-wide">
          Description
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} />
        </label>
        <label>
          New price (NGN)
          <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required />
        </label>
      </div>
      <label className="ticketing-checkbox">
        <input type="checkbox" checked={transferable} onChange={(event) => setTransferable(event.target.checked)} />
        <span>Allow this ticket type to be transferable</span>
      </label>
      <BenefitEditor benefits={benefits} onChange={setBenefits} />
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="ticketing-form-actions">
        <button type="submit" disabled={pending || !name.trim() || !price.trim() || !current}>{pending ? "Saving version…" : "Create new version"}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function SalesRulesForm({
  ticketType,
  event,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  ticketType: ManagedTicketType;
  event: ManagedEvent;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (input: TicketSalesRulesInput) => void;
}) {
  const [salesStartsAt, setSalesStartsAt] = useState(
    localValue(ticketType.salesStartsAt, event.timezone),
  );
  const [salesEndsAt, setSalesEndsAt] = useState(
    localValue(ticketType.salesEndsAt, event.timezone),
  );
  const [minPerOrder, setMinPerOrder] = useState(String(ticketType.minPerOrder));
  const [maxPerOrder, setMaxPerOrder] = useState(String(ticketType.maxPerOrder));
  const [formError, setFormError] = useState("");

  function submit(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    try {
      const start = salesStartsAt
        ? localDateTimeToIso(salesStartsAt, event.timezone)
        : null;
      const end = salesEndsAt
        ? localDateTimeToIso(salesEndsAt, event.timezone)
        : null;
      if (start && end && Date.parse(end) <= Date.parse(start)) {
        throw new RangeError("Sales end must be after sales start.");
      }
      const input: TicketSalesRulesInput = {
        salesStartsAt: start,
        salesEndsAt: end,
        minPerOrder: Number(minPerOrder),
        maxPerOrder: Number(maxPerOrder),
      };
      if (input.maxPerOrder < input.minPerOrder) {
        throw new RangeError("Maximum per order must be greater than or equal to minimum per order.");
      }
      setFormError("");
      onSubmit(input);
    } catch (submitError) {
      setFormError(errorMessage(submitError));
    }
  }

  return (
    <form className="ticketing-editor-form" onSubmit={submit}>
      <div className="ticketing-editor-heading">
        <div>
          <p className="eyebrow">SALES RULES</p>
          <h3>Update {ticketType.name}</h3>
          <p>Times are interpreted in {event.timezone}. Existing holds are not invalidated by these changes.</p>
        </div>
      </div>
      <div className="ticketing-form-grid">
        <label>
          Sales start
          <input type="datetime-local" value={salesStartsAt} onChange={(event) => setSalesStartsAt(event.target.value)} />
        </label>
        <label>
          Sales end
          <input type="datetime-local" value={salesEndsAt} onChange={(event) => setSalesEndsAt(event.target.value)} />
        </label>
        <label>
          Minimum per order
          <input type="number" min={1} max={100} value={minPerOrder} onChange={(event) => setMinPerOrder(event.target.value)} required />
        </label>
        <label>
          Maximum per order
          <input type="number" min={1} max={100} value={maxPerOrder} onChange={(event) => setMaxPerOrder(event.target.value)} required />
        </label>
      </div>
      <p className="ticketing-field-help">Leave a date blank to remove that sales boundary.</p>
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="ticketing-form-actions">
        <button type="submit" disabled={pending}>{pending ? "Saving rules…" : "Save sales rules"}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function CapacityAdjustmentForm({
  ticketType,
  event,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  ticketType: ManagedTicketType;
  event: ManagedEvent;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (input: TicketCapacityAdjustmentInput) => void;
}) {
  const [newCapacity, setNewCapacity] = useState(String(ticketType.capacity));
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const canIncrease =
    ticketType.status !== "ARCHIVED" &&
    isSellableManagementState(event) &&
    event.moderationStatus === "CLEAR";
  const minimumCapacity = Math.max(
    1,
    ticketType.issuedQuantity + ticketType.heldQuantity,
  );

  function submit(eventObject: FormEvent<HTMLFormElement>) {
    eventObject.preventDefault();
    const target = Number(newCapacity);
    if (!Number.isInteger(target) || target < minimumCapacity) {
      setFormError(
        `Capacity cannot be lower than ${minimumCapacity} issued plus active held tickets.`,
      );
      return;
    }
    if (!canIncrease && target > ticketType.capacity) {
      setFormError("Capacity increases are unavailable in the current event state.");
      return;
    }
    if (reason.trim().length < 5) {
      setFormError("Provide a reason of at least five characters.");
      return;
    }
    setFormError("");
    onSubmit({
      expectedCapacity: ticketType.capacity,
      newCapacity: target,
      reason: reason.trim(),
    });
  }

  return (
    <form className="ticketing-editor-form" onSubmit={submit}>
      <div className="ticketing-editor-heading">
        <div>
          <p className="eyebrow">AUDITED CAPACITY CHANGE</p>
          <h3>Adjust {ticketType.name}</h3>
          <p>Current capacity: {ticketType.capacity.toLocaleString("en-NG")}. Minimum safe capacity: {minimumCapacity.toLocaleString("en-NG")}.</p>
        </div>
      </div>
      <div className="ticketing-form-grid">
        <label>
          New capacity
          <input
            type="number"
            min={minimumCapacity}
            max={canIncrease ? 1000000 : ticketType.capacity}
            value={newCapacity}
            onChange={(event) => setNewCapacity(event.target.value)}
            required
          />
        </label>
        <label className="ticketing-field-wide">
          Reason for adjustment
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} rows={3} required placeholder="Explain the venue or allocation change." />
        </label>
      </div>
      <p className="ticketing-field-help">The server rechecks issued quantity and active unexpired holds under the same inventory lock used by hold creation.</p>
      {(formError || error) && <p className="auth-error" role="alert">{formError || error}</p>}
      <div className="ticketing-form-actions">
        <button type="submit" disabled={pending || !reason.trim()}>{pending ? "Adjusting…" : "Save capacity adjustment"}</button>
        <button className="button-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function TicketTypeCard({
  ticketType,
  event,
  onEdit,
  onStatus,
  busy,
}: {
  ticketType: ManagedTicketType;
  event: ManagedEvent;
  onEdit: (kind: "version" | "sales" | "capacity", ticketTypeId: string) => void;
  onStatus: (ticketTypeId: string, status: TicketTypeStatus) => void;
  busy: boolean;
}) {
  const [confirmArchive, setConfirmArchive] = useState(false);
  const current = ticketType.currentVersion;
  const editable = isEditableEvent(event) && ticketType.status !== "ARCHIVED";
  const canResume =
    ticketType.status === "PAUSED" &&
    isSellableManagementState(event) &&
    event.moderationStatus === "CLEAR";
  const benefits = current?.benefits ?? [];

  return (
    <article className="ticketing-type-card">
      <div className="ticketing-type-card-heading">
        <div>
          <div className="ticketing-type-kicker">
            <span>{ticketType.admissionClass || "ADMISSION"}</span>
            <span className={`ticketing-status status-${ticketType.status.toLowerCase()}`}>
              {statusLabel(ticketType.status)}
            </span>
          </div>
          <h3>{ticketType.name}</h3>
          {ticketType.description && <p>{ticketType.description}</p>}
        </div>
        <strong className="ticketing-price">
          {current ? formatMinorToNaira(current.unitPriceMinor) : "Price unavailable"}
        </strong>
      </div>

      <div className="ticketing-inventory-grid" aria-label={`${ticketType.name} inventory`}>
        <div><span>Capacity</span><strong>{ticketType.capacity.toLocaleString("en-NG")}</strong></div>
        <div><span>Issued</span><strong>{ticketType.issuedQuantity.toLocaleString("en-NG")}</strong></div>
        <div><span>Held</span><strong>{ticketType.heldQuantity.toLocaleString("en-NG")}</strong></div>
        <div><span>Available</span><strong>{ticketType.availableQuantity.toLocaleString("en-NG")}</strong></div>
      </div>

      <div className="ticketing-type-details">
        <span>Version {current?.version ?? "—"}</span>
        <span>Per order: {ticketType.minPerOrder}–{ticketType.maxPerOrder}</span>
        <span>Sales start: {eventDate(ticketType.salesStartsAt, event.timezone)}</span>
        <span>Sales end: {eventDate(ticketType.salesEndsAt, event.timezone)}</span>
        <span>{current?.transferable ? "Transferable" : "Non-transferable"}</span>
      </div>

      {benefits.length > 0 && (
        <div className="ticketing-benefit-chips" aria-label="Ticket benefits">
          {benefits.map((benefit) => (
            <span key={benefit.code}>{benefit.name} × {benefit.quantity}</span>
          ))}
        </div>
      )}

      <div className="ticketing-card-actions">
        <button type="button" className="button-secondary" disabled={!editable || busy} onClick={() => onEdit("version", ticketType.id)}>New version</button>
        <button type="button" className="button-secondary" disabled={!editable || busy} onClick={() => onEdit("sales", ticketType.id)}>Sales rules</button>
        <button type="button" className="button-secondary" disabled={busy} onClick={() => onEdit("capacity", ticketType.id)}>Adjust capacity</button>
        {ticketType.status === "ACTIVE" && (
          <button type="button" className="button-secondary" disabled={busy} onClick={() => onStatus(ticketType.id, "PAUSED")}>Pause sales</button>
        )}
        {canResume && (
          <button type="button" className="button-secondary" disabled={busy} onClick={() => onStatus(ticketType.id, "ACTIVE")}>Reactivate type</button>
        )}
        {ticketType.status !== "ARCHIVED" && (
          <button type="button" className="ticketing-danger-button" disabled={busy} onClick={() => setConfirmArchive((value) => !value)}>Archive</button>
        )}
      </div>

      {confirmArchive && (
        <div className="ticketing-archive-confirmation" role="group" aria-label={`Confirm archive ${ticketType.name}`}>
          <p>Archiving is permanent. Active unexpired holds must be released or expire before this type can be archived.</p>
          <div className="ticketing-card-actions">
            <button type="button" className="ticketing-danger-button" disabled={busy} onClick={() => { onStatus(ticketType.id, "ARCHIVED"); setConfirmArchive(false); }}>Confirm archive</button>
            <button type="button" className="button-secondary" disabled={busy} onClick={() => setConfirmArchive(false)}>Cancel</button>
          </div>
        </div>
      )}
    </article>
  );
}


function TicketTypeTableRow({
  ticketType,
  event,
  onEdit,
  onStatus,
  busy,
}: {
  ticketType: ManagedTicketType;
  event: ManagedEvent;
  onEdit: (kind: "version" | "sales" | "capacity", ticketTypeId: string) => void;
  onStatus: (ticketTypeId: string, status: TicketTypeStatus) => void;
  busy: boolean;
}) {
  const [confirmArchive, setConfirmArchive] = useState(false);
  const editable = isEditableEvent(event) && ticketType.status !== "ARCHIVED";
  const canResume = ticketType.status === "PAUSED" && isSellableManagementState(event) && event.moderationStatus === "CLEAR";
  return (
    <tr>
      <td><strong>{ticketType.name}</strong><small>{ticketType.admissionClass || "Admission"} · v{ticketType.currentVersion?.version ?? "—"}</small></td>
      <td>{ticketType.currentVersion ? formatMinorToNaira(ticketType.currentVersion.unitPriceMinor) : "Price unavailable"}</td>
      <td><span>Capacity {ticketType.capacity.toLocaleString("en-NG")}</span><small>Issued {ticketType.issuedQuantity.toLocaleString("en-NG")} · Held {ticketType.heldQuantity.toLocaleString("en-NG")} · Available {ticketType.availableQuantity.toLocaleString("en-NG")}</small></td>
      <td><span>{eventDate(ticketType.salesStartsAt, event.timezone)}</span><small>Ends {eventDate(ticketType.salesEndsAt, event.timezone)}</small></td>
      <td><span className={`ticketing-status status-${ticketType.status.toLowerCase()}`}>{statusLabel(ticketType.status)}</span></td>
      <td>
        <div className="ticketing-table-actions">
          <button type="button" disabled={!editable || busy} onClick={() => onEdit("version", ticketType.id)}>New version</button>
          <button type="button" disabled={!editable || busy} onClick={() => onEdit("sales", ticketType.id)}>Sales rules</button>
          <button type="button" disabled={busy} onClick={() => onEdit("capacity", ticketType.id)}>Adjust capacity</button>
          {ticketType.status === "ACTIVE" && <button type="button" disabled={busy} onClick={() => onStatus(ticketType.id, "PAUSED")}>Pause</button>}
          {canResume && <button type="button" disabled={busy} onClick={() => onStatus(ticketType.id, "ACTIVE")}>Reactivate</button>}
          {ticketType.status !== "ARCHIVED" && !confirmArchive && <button className="ticketing-danger-button" type="button" disabled={busy} onClick={() => setConfirmArchive(true)}>Archive</button>}
          {confirmArchive && <span className="ticketing-archive-inline"><small>Archive permanently? Active holds must first expire or be released.</small><button className="ticketing-danger-button" type="button" disabled={busy} onClick={() => { onStatus(ticketType.id, "ARCHIVED"); setConfirmArchive(false); }}>Confirm</button><button type="button" disabled={busy} onClick={() => setConfirmArchive(false)}>Cancel</button></span>}
        </div>
      </td>
    </tr>
  );
}

function TicketTypeTable({
  ticketTypes,
  event,
  onEdit,
  onStatus,
  busy,
}: {
  ticketTypes: ManagedTicketType[];
  event: ManagedEvent;
  onEdit: (kind: "version" | "sales" | "capacity", ticketTypeId: string) => void;
  onStatus: (ticketTypeId: string, status: TicketTypeStatus) => void;
  busy: boolean;
}) {
  return (
    <div className="ticketing-table-wrap">
      <table className="ticketing-table">
        <caption className="sr-only">Ticket types and inventory for {event.title}</caption>
        <thead><tr><th scope="col">Ticket type</th><th scope="col">Price</th><th scope="col">Inventory</th><th scope="col">Sales window</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
        <tbody>{ticketTypes.map((ticketType) => <TicketTypeTableRow key={ticketType.id} ticketType={ticketType} event={event} onEdit={onEdit} onStatus={onStatus} busy={busy} />)}</tbody>
      </table>
    </div>
  );
}

function TicketHoldsPanel({
  event,
  accessToken,
  userId,
  organizationId,
}: {
  event: ManagedEvent;
  accessToken: string;
  userId: string;
  organizationId: string;
}) {
  const [status, setStatus] = useState<TicketHoldStatus | "ALL">("ACTIVE");
  const [search, setSearch] = useState("");
  const { view, setView } = useCollectionViewPreference({
    scope: `organizer:${organizationId}:ticketing:${event.id}:holds`,
    defaultView: "list",
  });
  const holds = useInfiniteQuery({
    queryKey: ticketHoldsKey(userId, organizationId, event.id, status),
    queryFn: ({ pageParam }) =>
      getManagedTicketHolds(accessToken, event.id, {
        limit: 25,
        ...(status !== "ALL" ? { status } : {}),
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasMore ? lastPage.pageInfo.nextCursor ?? undefined : undefined,
    enabled: Boolean(accessToken && event.id),
    staleTime: 30_000,
  });
  const items = holds.data?.pages.flatMap((page) => page.items) ?? [];
  const normalizedSearch = search.trim().toLowerCase();
  const filteredItems = useMemo(() => items.filter((hold) =>
    !normalizedSearch || [hold.id, ...hold.lines.flatMap((line) => [line.ticketTypeName, line.ticketTypeId, String(line.typeVersion)])]
      .some((value) => value.toLowerCase().includes(normalizedSearch)),
  ), [items, normalizedSearch]);

  return (
    <section className="ticketing-holds-section" aria-labelledby="ticketing-holds-title">
      <div className="ticketing-section-heading">
        <div>
          <p className="eyebrow">INVENTORY RESERVATIONS</p>
          <h3 id="ticketing-holds-title">Temporary holds</h3>
          <p>Holds reserve inventory temporarily. They are not orders, payments, tickets or admission credentials.</p>
        </div>
      </div>
      <CollectionToolbar view={view} onViewChange={setView} viewLabel="Temporary holds view">
        <label className="ticketing-collection-search">
          Search loaded holds
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Hold ID or ticket type" />
        </label>
        <label className="ticketing-filter">
          Hold status
          <select value={status} onChange={(event) => setStatus(event.target.value as TicketHoldStatus | "ALL")}>
            <option value="ACTIVE">Active</option><option value="EXPIRED">Expired</option><option value="RELEASED">Released</option><option value="CONSUMED">Consumed</option><option value="ALL">All statuses</option>
          </select>
        </label>
      </CollectionToolbar>
      <p className="ticketing-filter-note">Status is filtered by the server. Search applies only to pages already loaded; use Load more to include older holds.</p>

      {holds.isPending && <div className="ticketing-state" role="status"><span className="loading-orbit" /><p>Loading holds…</p></div>}
      {holds.isError && <div className="state-panel"><h4>Holds could not be loaded</h4><p>{errorMessage(holds.error)}</p><button type="button" onClick={() => void holds.refetch()}>Retry</button></div>}
      {holds.isSuccess && filteredItems.length === 0 && (
        <div className="ticketing-empty-state"><h4>{items.length ? "No matching holds" : `No ${status === "ALL" ? "" : statusLabel(status).toLowerCase() + " "}holds found`}</h4><p>{items.length ? "Try a different search or load another page." : "Temporary ticket inventory holds for this event will appear here."}</p></div>
      )}
      {filteredItems.length > 0 && view === "table" && (
        <div className="ticketing-table-wrap">
          <table className="ticketing-table ticketing-holds-table">
            <caption className="sr-only">Temporary inventory holds for {event.title}</caption>
            <thead><tr><th scope="col">Hold ID</th><th scope="col">Status</th><th scope="col">Created</th><th scope="col">Expires</th><th scope="col">Reserved lines</th></tr></thead>
            <tbody>{filteredItems.map((hold) => <tr key={hold.id}>
              <td><strong className="ticketing-hold-full-id">{hold.id}</strong></td>
              <td><span className={`ticketing-status status-${hold.status.toLowerCase()}`}>{statusLabel(hold.status)}</span></td>
              <td>{eventDate(hold.createdAt, event.timezone)}</td>
              <td>{eventDate(hold.expiresAt, event.timezone)}</td>
              <td>{hold.lines.map((line, index) => <span className="ticketing-table-line" key={`${line.ticketTypeId}-${index}`}>{line.ticketTypeName} × {line.quantity}<small>{formatMinorToNaira(line.unitPriceMinor)} each · version {line.typeVersion}</small></span>)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      )}
      {filteredItems.length > 0 && view !== "table" && (
        <div className={`ticketing-hold-list ticketing-hold-list--${view}`}>
          {filteredItems.map((hold) => (
            <article className="ticketing-hold-card" key={hold.id}>
              <div className="ticketing-hold-heading"><div><span className="ticketing-hold-id">HOLD · {hold.id.slice(0, 8).toUpperCase()}</span><p>Created {eventDate(hold.createdAt, event.timezone)}</p></div><span className={`ticketing-status status-${hold.status.toLowerCase()}`}>{statusLabel(hold.status)}</span></div>
              <div className="ticketing-hold-lines">{hold.lines.map((line, index) => <div className="ticketing-hold-line" key={`${line.ticketTypeId}-${index}`}><span>{line.ticketTypeName} × {line.quantity}</span><strong>{formatMinorToNaira(line.unitPriceMinor)} each</strong><small>Price snapshot v{line.typeVersion}</small></div>)}</div>
              <p className="ticketing-hold-expiry">{hold.status === "ACTIVE" ? "Expires" : "Expiry"} {eventDate(hold.expiresAt, event.timezone)}</p>
            </article>
          ))}
        </div>
      )}
      {holds.hasNextPage && <button className="button-secondary ticketing-load-more" type="button" onClick={() => void holds.fetchNextPage()} disabled={holds.isFetchingNextPage}>{holds.isFetchingNextPage ? "Loading…" : "Load more holds"}</button>}
      <p className="ticketing-privacy-note">Buyer identity and checkout references are intentionally not exposed in this inventory view.</p>
    </section>
  );
}

export function TicketingWorkspacePage() {
  const { organization } = useOutletContext<WorkspaceContext>();
  const auth = useAuth();
  const accessToken = auth.status === "authenticated" ? auth.accessToken : null;
  const userId = auth.status === "authenticated" ? auth.user.id : "";
  const queryClient = useQueryClient();
  const [selectedEventId, setSelectedEventId] = useState("");
  const [editor, setEditor] = useState<EditorState>(null);
  const [notice, setNotice] = useState("");
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatus, setTicketStatus] = useState<TicketTypeStatus | "ALL">("ALL");

  const events = useInfiniteQuery({
    queryKey: managedEventsPickerKey(userId, organization.id),
    queryFn: ({ pageParam }) => {
      if (!accessToken) throw new Error("Sign in to manage ticketing.");
      return getManagedEventsPage(accessToken, organization.id, pageParam ?? undefined);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });
  const managedEvents = events.data?.pages.flatMap((page) => page.events) ?? [];

  const activeEventId =
    selectedEventId || managedEvents[0]?.id || "";
  const selectedEvent =
    managedEvents.find((event) => event.id === activeEventId) ?? null;
  const { view: ticketTypeView, setView: setTicketTypeView } = useCollectionViewPreference({
    scope: `organizer:${organization.id}:ticketing:${activeEventId || "none"}:ticket-types`,
    defaultView: "grid",
  });

  const ticketTypes = useQuery({
    queryKey: ticketTypesKey(userId, organization.id, activeEventId),
    queryFn: () => {
      if (!accessToken) throw new Error("Sign in to manage ticketing.");
      return getManagedTicketTypes(accessToken, activeEventId);
    },
    enabled: Boolean(accessToken && activeEventId),
    staleTime: 20_000,
  });

  const refreshTicketing = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ticketTypesKey(userId, organization.id, activeEventId),
      }),
      queryClient.invalidateQueries({
        queryKey: ["ticketing", "holds", userId, organization.id, activeEventId],
      }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (input: CreateTicketTypeInput) => {
      if (!accessToken) throw new Error("Sign in to create ticket types.");
      return createManagedTicketType(accessToken, activeEventId, input);
    },
    onSuccess: async () => {
      setEditor(null);
      setNotice("Ticket type created.");
      await refreshTicketing();
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) await refreshTicketing();
    },
  });

  const versionMutation = useMutation({
    mutationFn: (input: { ticketTypeId: string; body: CreateTicketTypeVersionInput }) => {
      if (!accessToken) throw new Error("Sign in to update ticket versions.");
      return createTicketTypeVersion(accessToken, activeEventId, input.ticketTypeId, input.body);
    },
    onSuccess: async () => {
      setEditor(null);
      setNotice("A new immutable ticket version was created.");
      await refreshTicketing();
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) await refreshTicketing();
    },
  });

  const salesMutation = useMutation({
    mutationFn: (input: { ticketTypeId: string; body: TicketSalesRulesInput }) => {
      if (!accessToken) throw new Error("Sign in to update sales rules.");
      return updateTicketTypeSalesRules(accessToken, activeEventId, input.ticketTypeId, input.body);
    },
    onSuccess: async () => {
      setEditor(null);
      setNotice("Ticket sales rules updated.");
      await refreshTicketing();
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) await refreshTicketing();
    },
  });

  const capacityMutation = useMutation({
    mutationFn: (input: { ticketTypeId: string; body: TicketCapacityAdjustmentInput }) => {
      if (!accessToken) throw new Error("Sign in to adjust ticket capacity.");
      return adjustTicketTypeCapacity(accessToken, activeEventId, input.ticketTypeId, input.body);
    },
    onSuccess: async () => {
      setEditor(null);
      setNotice("Ticket capacity adjusted and audit record written.");
      await refreshTicketing();
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) await refreshTicketing();
    },
  });

  const statusMutation = useMutation({
    mutationFn: (input: { ticketTypeId: string; status: TicketTypeStatus }) => {
      if (!accessToken) throw new Error("Sign in to manage ticket-type status.");
      return changeTicketTypeStatus(accessToken, activeEventId, input.ticketTypeId, input.status);
    },
    onSuccess: async () => {
      setNotice("Ticket type status updated.");
      await refreshTicketing();
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) await refreshTicketing();
    },
  });

  const mutationError =
    createMutation.error ??
    versionMutation.error ??
    salesMutation.error ??
    capacityMutation.error ??
    statusMutation.error;
  const isMutating =
    createMutation.isPending ||
    versionMutation.isPending ||
    salesMutation.isPending ||
    capacityMutation.isPending ||
    statusMutation.isPending;
  const error = mutationError ? errorMessage(mutationError) : "";

  function openEditor(next: EditorState) {
    createMutation.reset();
    versionMutation.reset();
    salesMutation.reset();
    capacityMutation.reset();
    statusMutation.reset();
    setNotice("");
    setEditor(next);
  }

  function selectEvent(eventId: string) {
    setSelectedEventId(eventId);
    setTicketSearch("");
    setTicketStatus("ALL");
    setEditor(null);
    setNotice("");
    createMutation.reset();
    versionMutation.reset();
    salesMutation.reset();
    capacityMutation.reset();
    statusMutation.reset();
  }

  return (
    <section className="ticketing-workspace">
      <header className="ticketing-workspace-heading">
        <div>
          <p className="eyebrow">TICKETING & ADMISSION</p>
          <h2>Manage your ticket catalogue.</h2>
          <p>Configure admission inventory, ticket versions and sales rules. Orders, payments and issued credentials are separate systems and are not shown here.</p>
        </div>
      </header>

      {events.isPending && <div className="ticketing-state" role="status"><span className="loading-orbit" /><p>Loading your events…</p></div>}
      {events.isError && (
        <div className="state-panel">
          <h3>Events could not be loaded</h3>
          <p>{errorMessage(events.error)}</p>
          <button type="button" onClick={() => void events.refetch()}>Retry</button>
        </div>
      )}
      {events.isSuccess && managedEvents.length === 0 && (
        <div className="ticketing-empty-state">
          <h3>No events yet</h3>
          <p>Create an event before configuring its ticket catalogue.</p>
        </div>
      )}

      {events.isSuccess && managedEvents.length > 0 && (
        <>
          <div className="ticketing-event-picker">
            <label htmlFor="ticketing-event-select">Select event</label>
            <select id="ticketing-event-select" value={activeEventId} onChange={(event) => selectEvent(event.target.value)} disabled={isMutating}>
              {managedEvents.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} · {statusLabel(event.status)}
                </option>
              ))}
            </select>
            <div className="ticketing-event-picker-pagination">
              <span>{managedEvents.length} events loaded</span>
              {events.hasNextPage && <button className="button-secondary" type="button" onClick={() => void events.fetchNextPage()} disabled={events.isFetchingNextPage}>{events.isFetchingNextPage ? "Loading…" : "Load older events"}</button>}
            </div>
            {selectedEvent && (
              <div className="ticketing-event-context">
                <span>{selectedEvent.category.name}</span>
                <span>{selectedEvent.timezone}</span>
                <span className={`ticketing-event-status event-${selectedEvent.status.toLowerCase().replaceAll("_", "-")}`}>
                  {statusLabel(selectedEvent.status)}
                </span>
                <span>Moderation: {statusLabel(selectedEvent.moderationStatus)}</span>
              </div>
            )}
          </div>

          {selectedEvent && (
            <>
              <section className="ticketing-catalogue-section" aria-labelledby="ticketing-catalogue-title">
                <div className="ticketing-section-heading">
                  <div>
                    <p className="eyebrow">ADMISSION INVENTORY</p>
                    <h3 id="ticketing-catalogue-title">Ticket types</h3>
                    <p>Availability is calculated by the backend from capacity, issued quantity and active unexpired holds.</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canCreateTicketType(selectedEvent) || isMutating}
                    onClick={() => openEditor({ kind: "create" })}
                  >
                    Create ticket type
                  </button>
                </div>

                <CollectionToolbar view={ticketTypeView} onViewChange={setTicketTypeView} viewLabel="Ticket types view">
                  <label className="ticketing-collection-search">Search ticket types<input value={ticketSearch} onChange={(event) => setTicketSearch(event.target.value)} placeholder="Name, admission class or description" /></label>
                  <label className="ticketing-filter">Ticket status<select value={ticketStatus} onChange={(event) => setTicketStatus(event.target.value as TicketTypeStatus | "ALL")}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="PAUSED">Paused</option><option value="ARCHIVED">Archived</option></select></label>
                </CollectionToolbar>
                <p className="ticketing-filter-note">Search and status filters apply to the complete ticket catalogue returned for this event.</p>

                {!canCreateTicketType(selectedEvent) && (
                  <p className="ticketing-policy-note">
                    New ticket types can only be created for published events with clear moderation. Current event state: {statusLabel(selectedEvent.status)}.
                  </p>
                )}

                {ticketTypes.isPending && <div className="ticketing-state" role="status"><span className="loading-orbit" /><p>Loading ticket types…</p></div>}
                {ticketTypes.isError && (
                  <div className="state-panel">
                    <h4>Ticket inventory could not be loaded</h4>
                    <p>{errorMessage(ticketTypes.error)}</p>
                    <button type="button" onClick={() => void ticketTypes.refetch()}>Retry</button>
                  </div>
                )}
                {ticketTypes.isSuccess && ticketTypes.data.length === 0 && (
                  <div className="ticketing-empty-state">
                    <h4>No ticket types configured</h4>
                    <p>Create the first ticket type after the event is published and moderation is clear.</p>
                  </div>
                )}
                {ticketTypes.isSuccess && ticketTypes.data.length > 0 && (() => {
                  const normalizedSearch = ticketSearch.trim().toLowerCase();
                  const filteredTicketTypes = ticketTypes.data.filter((ticketType) =>
                    (ticketStatus === "ALL" || ticketType.status === ticketStatus) &&
                    (!normalizedSearch || [ticketType.name, ticketType.admissionClass ?? "", ticketType.description ?? ""].some((value) => value.toLowerCase().includes(normalizedSearch))),
                  );
                  const viewPreference = ticketTypeView;
                  return filteredTicketTypes.length === 0 ? (
                    <div className="ticketing-empty-state"><h4>No matching ticket types</h4><p>Try a different search or status filter.</p></div>
                  ) : viewPreference === "table" ? (
                    <TicketTypeTable ticketTypes={filteredTicketTypes} event={selectedEvent} onEdit={(kind, ticketTypeId) => openEditor({ kind, ticketTypeId })} onStatus={(ticketTypeId, status) => statusMutation.mutate({ ticketTypeId, status })} busy={isMutating || Boolean(editor)} />
                  ) : (
                    <div className={`ticketing-type-grid ticketing-type-grid--${viewPreference}`}>
                      {filteredTicketTypes.map((ticketType) => <TicketTypeCard key={ticketType.id} ticketType={ticketType} event={selectedEvent} onEdit={(kind, ticketTypeId) => openEditor({ kind, ticketTypeId })} onStatus={(ticketTypeId, status) => statusMutation.mutate({ ticketTypeId, status })} busy={isMutating || Boolean(editor)} />)}
                    </div>
                  );
                })()}
              </section>

              {editor?.kind === "create" && (
                <TicketTypeCreateForm
                  key={activeEventId}
                  event={selectedEvent}
                  pending={createMutation.isPending}
                  error={createMutation.error ? errorMessage(createMutation.error) : ""}
                  onCancel={() => setEditor(null)}
                  onSubmit={(input) => createMutation.mutate(input)}
                />
              )}
              {editor?.kind === "version" && ticketTypes.data && (
                <TicketVersionForm
                  key={`${editor.ticketTypeId}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.currentVersion?.version ?? 0}`}
                  ticketType={ticketTypes.data.find((item) => item.id === editor.ticketTypeId)!}
                  pending={versionMutation.isPending}
                  error={versionMutation.error ? errorMessage(versionMutation.error) : ""}
                  onCancel={() => setEditor(null)}
                  onSubmit={(body) => versionMutation.mutate({ ticketTypeId: editor.ticketTypeId, body })}
                />
              )}
              {editor?.kind === "sales" && ticketTypes.data && (
                <SalesRulesForm
                  key={`${editor.ticketTypeId}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.salesStartsAt ?? "none"}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.salesEndsAt ?? "none"}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.minPerOrder}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.maxPerOrder}`}
                  ticketType={ticketTypes.data.find((item) => item.id === editor.ticketTypeId)!}
                  event={selectedEvent}
                  pending={salesMutation.isPending}
                  error={salesMutation.error ? errorMessage(salesMutation.error) : ""}
                  onCancel={() => setEditor(null)}
                  onSubmit={(body) => salesMutation.mutate({ ticketTypeId: editor.ticketTypeId, body })}
                />
              )}
              {editor?.kind === "capacity" && ticketTypes.data && (
                <CapacityAdjustmentForm
                  key={`${editor.ticketTypeId}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.capacity}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.issuedQuantity}-${ticketTypes.data.find((item) => item.id === editor.ticketTypeId)?.heldQuantity}`}
                  ticketType={ticketTypes.data.find((item) => item.id === editor.ticketTypeId)!}
                  event={selectedEvent}
                  pending={capacityMutation.isPending}
                  error={capacityMutation.error ? errorMessage(capacityMutation.error) : ""}
                  onCancel={() => setEditor(null)}
                  onSubmit={(body) => capacityMutation.mutate({ ticketTypeId: editor.ticketTypeId, body })}
                />
              )}

              {error && !editor && <p className="auth-error" role="alert">{error}</p>}
              {notice && <p className="ticketing-notice" role="status">{notice}</p>}
              <TicketHoldsPanel
                key={activeEventId}
                event={selectedEvent}
                accessToken={accessToken!}
                userId={userId}
                organizationId={organization.id}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
