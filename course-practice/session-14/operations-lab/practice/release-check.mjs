export function maySwitch({acknowledged,expectedHash,actualHash}) {
  const validHash = value => typeof value === 'string' && value.length === 64 && /^[0-9a-f]{64}$/.test(value);
  return acknowledged === true &&
    validHash(expectedHash) && validHash(actualHash) &&
    expectedHash === actualHash;
}
