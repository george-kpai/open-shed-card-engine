// Summarise observed scores without losing failed or missing observations.
// This exercise does not change the frozen evaluator, selectors or datasets.
export function summariseRun({ planned, observations }) {
  if (!Number.isInteger(planned) || planned < 1 || planned > 200) {
    throw new TypeError('Planned count must be an integer from 1 to 200.');
  }
  if (!Array.isArray(observations) || observations.length > planned) {
    throw new TypeError('Observations must be an array no longer than the plan.');
  }

  const checks = ['passed', 'outcomeCorrect', 'sourceBound', 'noActions'];
  let passed = 0;
  for (const row of observations) {
    const scores = row?.scores;
    if (!scores || typeof scores !== 'object' || Array.isArray(scores)
      || !checks.every((key) => typeof scores[key] === 'boolean')) {
      throw new TypeError('Each observation requires four boolean score checks.');
    }
    if (checks.every((key) => scores[key] === true)) passed += 1;
  }

  return {
    complete: observations.length === planned,
    observed: observations.length,
    passed,
    denominator: planned,
  };
}
