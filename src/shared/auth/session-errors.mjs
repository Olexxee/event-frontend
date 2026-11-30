export function isInvalidSessionError(error) {
  return typeof error === "object" && error !== null && "status" in error && error.status === 401;
}
