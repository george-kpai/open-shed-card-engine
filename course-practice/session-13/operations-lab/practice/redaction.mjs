export function redactEvent(entry) {
  const redacted = {event: entry.event};
  if (Number.isInteger(entry.attempt) && entry.attempt >= 0) {
    redacted.attempt = entry.attempt;
  }
  return redacted;
}
