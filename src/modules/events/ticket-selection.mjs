const minorUnitPattern = /^\d{1,18}$/;

export function selectableTicketMaximum(ticketType) {
  if (
    !Number.isInteger(ticketType.availableQuantity) ||
    !Number.isInteger(ticketType.maxPerOrder)
  ) {
    return 0;
  }
  return Math.max(
    0,
    Math.min(ticketType.availableQuantity, ticketType.maxPerOrder),
  );
}

export function calculateTicketSelectionTotal(lines) {
  return lines.reduce((total, line) => {
    if (!minorUnitPattern.test(line.unitPriceMinor)) {
      throw new RangeError("Ticket price snapshot is invalid.");
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 0) {
      throw new RangeError("Ticket quantity must be a non-negative integer.");
    }
    return total + BigInt(line.unitPriceMinor) * BigInt(line.quantity);
  }, 0n).toString();
}
