export function redactEvent(entry) {
  // Intentional learner bug. Core runtime uses its separate working allowlist.
  return {...entry};
}
