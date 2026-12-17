export function maySwitch({acknowledged,expectedHash,actualHash}) {
  // Intentional learner bug: a confirmation does not prove matching content.
  return acknowledged===true;
}
