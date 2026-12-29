# 14 - How replication lag lies to your users

Article: (pending)

Two ways a read replica lies, counted, with what each fix costs:

- **The save that disappears.** A guest saves a new delivery address, the app reads it back, and the old address is on the screen. The save went to the PostgreSQL primary; the read went to a replica that had not replayed it yet.
- **The status that goes back.** A courier marks an order DELIVERED. The customer's app polls the status and shows DELIVERED, then ON_THE_WAY, then DELIVERED again, because each poll landed on a different replica.

One PostgreSQL 18 primary and two hot standbys, streaming replication with the defaults (asynchronous; `max_standby_streaming_delay` 30 s, `hot_standby_feedback` off), each limited to 0.5 CPU. Each read goes to one of the two replicas at random (fixed seed). 50 sessions a second for 45 s per run (2,250 sessions).

| Session | What happens | What is counted |
| --- | --- | --- |
| `save` | save on the primary, wait 0 ms, 100 ms, 1 s or 5 s, read back | **stale** reads: the version from before the save |
| `track` | one update to DELIVERED on the primary, then 5 polls, every 0.5 s | orders whose status went **backwards** between two polls |

| Condition | What else runs |
| --- | --- |
| `quiet` | nothing |
| `busy` | a batch job inserts on the primary through 4 connections (20,000 rows per transaction), and 3 connections per replica run a heavy read |
| `report` | one long query on replica 1 (one snapshot, started 2 s in) while the primary vacuums the tables it read |

| Strategy | Session | Where the read goes |
| --- | --- | --- |
| `replica` | save | a replica |
| `pin` | save | the primary for 2 s after the guest's own save, then a replica |
| `lsn` | save | the save returns the primary's WAL position; the replica answers only if it has replayed that far, else the primary |
| `remote_apply` | save | a replica, and every save waits until both replicas applied it (`synchronous_commit = remote_apply`, `synchronous_standby_names = 'FIRST 2 (*)'`) |
| `any_replica` | track | either replica, picked per poll |
| `sticky` | track | always the same replica for one order |
| `token` | track | the app keeps the WAL position of its last answer and reads only from a node at or past it: a replica, the other one, then the primary |

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python replication_lag_test.py all                  # 3 conditions x 7 strategies, about 18 minutes
.venv/bin/python replication_lag_test.py report replica,lsn   # one condition, two strategies
DURATION=10 .venv/bin/python replication_lag_test.py quiet,busy   # quick look
```

Needs Docker and Python 3.12+. The three databases run in containers with ports bound to 127.0.0.1 and a throwaway password generated per run, read from the environment by Docker and by libpq. The sessions run on the host.

## What is measured

- Stale reads, overall and by the gap between save and read.
- The share of these reads that landed on the primary (the cost of `pin` and `lsn`).
- How long a save takes (p50, p95) and how many saves got no answer in 5 s.
- How far behind each replica is: the primary stamps one row every 10 ms, and each replica's copy of it is read every 100 ms.
- For `track`: the share of orders that went backwards, and stale polls.
- In `report`: when the replica cancelled the long query.

The run fails if `lsn` or `remote_apply` ever serves a stale read, or if `sticky` or `token` ever goes backwards.

## Limits

- All three databases are on one machine, so there is no network delay between them; a replica in another zone starts further behind.
- Only reads that follow a write are counted (the guest's own save, or the courier's update within the last 2.2 s). In a real app most reads don't, and all of those can stay on a replica.
- `pin` and `token` keep their mark in the test's memory; a real app needs it in the session, a cookie or the client.
- The long query is a snapshot held with `pg_sleep`, standing in for a report that takes that long. Vacuum is run every second by the test in place of autovacuum.
- A save that times out under `remote_apply` is still committed on the primary; the client just never heard back.
- Not tested: managed replicas (Aurora and others), MySQL, a proxy that routes reads, `hot_standby_feedback = on`.

## Results

Pending the reference run (EC2 t3.medium, two runs that agree).
