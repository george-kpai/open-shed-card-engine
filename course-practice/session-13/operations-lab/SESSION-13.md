# Session 13 — prepare and operate bounded local work

## 45-minute lesson

0–10: trace browser → loopback server → SQLite queue → scripted Coach; mark that no credential, real game or external provider crosses the boundary. 10–20: inspect reservations, idempotency and the distinction between a failure and an unknown outcome. 20–30: demonstrate one outage and safe fallback. 30–40: inspect health and redacted event fields. 40–45: learner explains one proposed cloud control that this lab does not implement.

## 60–90-minute supervised practical

1. **0–15: setup and baseline.** Follow README through setup/tests/rehearse. Save actual output and evidence directory. A command reporting success is local scripted evidence only.
2. **15–30: durable jobs.** Start the page. Keep fault none and submit one players question. Note the key and six reserved units. Click Run one due attempt within 30 seconds. Expect succeeded, a source-cited rule and three spent/zero reserved units. Submit again with exactly the same key and fields: duplicate:true, one job and no new spend. Change fault but keep key: IDEMPOTENCY_CONFLICT. Restore fields.
3. Stop with Ctrl+C, restart and refresh. The job, release and ledger must remain. Record the actual job ID and before/after values, not a screenshot from another learner.
4. **30–45: fault and limits.** Choose a new key and transient_once. Submit/run: retry. Wait at least 200 ms, run once more: succeeded after two attempts and six units. A repeated run should claim no job. Inspect events without raw input/exception text. Use another fresh learner copy for repeated fault/budget experiments so the fixed cap is not weakened.
5. Run `node --test "test/*.test.mjs"` and locate the actual outage, timeout, expired lease, deadline, rate, queue and budget assertions. These tests use temporary synthetic databases; they are not your page's observed results. A timeout test uses a real local timer, while deadline/recovery tests inject a deterministic clock. No external provider cancellation/billing guarantee is proved.
6. **45–65: one focused repair.** Run `node --test practice/redaction.test.mjs`. Starter: four tests, one pass/three fail. Ask your assistant to read this guide and the three practice/redaction files, explain the failures, change only practice/redaction.mjs to keep event and an optional nonnegative integer attempt, and rerun unchanged tests. Do not copy trainer material, install, commit, push or publish. Expected repaired: four pass. Core runtime remains on its separate stricter allowlist.
7. **65–90: incident runbook and explanation.** Complete EVIDENCE.md. Include exact local architecture, stop condition, owner, health check, duplicate-key rule, unknown-outcome handling, retention plan and a real failed/recovered observation. Explain why restarting does not reset the budget and why invented workspace labels are not tenant security.

If the page fails, preserve the terminal message and try the CLI tests; do not claim a browser pass. Do not put genuine credentials, email addresses, customer inputs or player data into the database. A cloud rollout needs a separately approved design and deployment; this activity does not authorize one.
