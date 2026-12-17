# Sources, versions and adaptation boundary

The five vendor/*.mjs files are byte-for-byte copies of this course's coach-lab
contracts, fixtures, tools, scripted provider and Coach controller. They are
standalone copies so the learner ZIP does not depend on another folder.
source-provenance.json records their SHA-256 values and original paths.

Approved source: NiyiOke/open-shed-card-engine at commit
f20a5c15bfb2b1aa943f61f8b17bcbd27f185c40; rules merciless-baseline-v1;
guide open-shed-rules-guide-v1. Concise original teaching paraphrases come from
lib/game/rules-guide.ts and lib/game/projection.ts. No live source fetch occurs.

New code adds real local durable jobs, idempotency, reservations, retry/deadline
controls, structured logs and versioned presentation components. Local release
hashes identify releases/v1.mjs and releases/v2.mjs, not the whole application.
The provider is still an in-process scripted fixture reader. usage/provider cost
remain null; fictional local work units teach accounting, not API billing.

Health confirms SQLite responds, not that a remote service is healthy.
Loopback/Origin controls do not establish production identity or authorization.
SQLite transactions and tested second connections do not establish multi-host
queue correctness, filesystem power-loss safety or deployment migrations.
The 150 ms timer cannot interrupt hostile synchronous JavaScript; this is not
an OS sandbox. Local source owners can rewrite controls; no anti-tamper claim.

There is no model call, network provider, game command, credential, public bind,
cloud deployment, GitHub integration, recorded video or instructor sign-off.
