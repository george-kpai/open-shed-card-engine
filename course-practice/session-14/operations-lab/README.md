# Open Shed — Sessions 13 and 14 operations lab

A real **loopback-only HTTP app with durable local SQLite state**, using the existing Coach's **scripted fixture provider**. This is local staging, not cloud staging. It makes no model/provider call, spends no money and cannot connect to a game, publish, merge or deploy anything. Videos are deferred.

## Start here

Extract the complete learner ZIP into a new practice folder. On Windows use **Extract All**; do not work inside the ZIP. Open the folder containing this README in your editor and terminal. Ask the trainer to prepare Node **22.14.0**. Do not install packages. Run each command separately:

```text
node --version
node scripts/check-setup.mjs
node --test "test/*.test.mjs"
node scripts/rehearse.mjs
node server.mjs
```

Expected: v22.14.0; setup reports ready:true; the core suite passes; the rehearsal prints actual checked steps and a new evidence directory; the server stays running. Node prints an **experimental SQLite warning** in this pinned release; it is not a test failure. Open **http://127.0.0.1:8799** manually. Leave the terminal open and use a second terminal for tests. Ctrl+C stops the server; restarting preserves the same data. If occupied, use `node server.mjs 8800` and the exact printed URL. Do not expose the port or open the HTML as a file.

The CLI rehearsal creates a separate fresh database and evidence.json below **.lab-state/rehearsal-…** each time. The interface uses **.lab-state/operations.sqlite**. They are intentionally separate: CLI success does not prove that you clicked the page. Never delete a classroom database to conceal a failure. To start another clean exercise, extract another fresh learner copy; retain your original evidence privately.

## What the controls really do

| Control | Enforced local behaviour |
| --- | --- |
| Durable state | SQLite WAL and FULL synchronous commits; jobs, attempt counters, reservations, release selection and append-only events survive restart. |
| Idempotency | Same workspace/key/payload returns the same job. Changed payload with the same key is rejected. Keys remain with retained job rows. |
| Limits | Four outstanding jobs; one active worker; three accepted jobs per synthetic workspace per minute; 100 total job records and 500 events per database. |
| Retry/deadline | At most two scripted attempts; 200 ms retry delay; 30-second total deadline; 150 ms real local per-attempt timer; manual worker step, no background retry loop. |
| Reservations | Reserve six fictional work units before admission; charge three per started attempt, including failures; return unused reservation on terminal completion. Total spent plus reserved cannot exceed 24. This is **not money, tokens, provider billing or the course's GBP10 balance**. |
| Crash recovery | A persisted running job whose one-second lease expired becomes an unknown-outcome failure, keeps its spent units, releases unused reservation and is not silently rerun. |
| Health/logs | SQLite quick_check and queue/budget/release readings; fixed structured event fields, no raw prompts/errors/headers or personal inputs. |
| Release/rollback | Hash-checked v1/v2 response components. New jobs pin the selected component; existing queued/completed jobs stay pinned. Rollback changes the active component without rewriting jobs. |

Two synthetic workspace tags are **not authentication**. Any process acting as the local operator can use this loopback app. No sensitive data belongs here. Protecting a multi-user production service requires real identities, tenant authorization, transport security, persistent backups and separately verified provider controls.

## Follow the lessons

- [Session 13](SESSION-13.md): boundaries, outage, limits, redaction and runbook.
- [Session 14](SESSION-14.md): inspect component digests, local release, fault, rollback and evidence.
- [Evidence template](EVIDENCE.md): record actual commands, original results and your explanation.
- [Sources and limitations](SOURCES.md): copied Coach code, pinned rule source and what remains unproved.

Two deliberately failing learner exercises are separate from the passing runtime. Change only `practice/redaction.mjs` or `practice/release-check.mjs`, never tests or core controls. Trainer answers and packaging tools are not in the learner ZIP.

## Boundaries and retention

Only named synthetic question/view/fault fixtures are accepted. There is no arbitrary prompt, provider URL, secret field, shell execution, upload, external JavaScript or public network binding. The HTTP app exposes three static files and explicit local JSON operations, not filesystem browsing.

There is no automated deletion policy or encryption at rest. Keep .lab-state private and agree an evidence-retention date with your trainer. Do not include it in Git or archives. Stop the app before moving an entire state directory; do not copy only a live .sqlite file while WAL writes may exist. This exercise does not certify crash/power-loss durability of your filesystem, a backup restore, multi-host concurrency, malicious-code isolation or schema migration rollback.

The 45-minute lesson and 60–90-minute supervised lab plans are teaching allocations, not measured beginner timings. Browser interaction, Windows, accessibility and learner/trainer Hub journeys require separate observed rehearsals. Local scripted results do not satisfy the full Session 14 requirement for an accepted PR, genuine CI and maintainer-controlled shared staging.
