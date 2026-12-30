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
HOT_STANDBY_FEEDBACK=on .venv/bin/python replication_lag_test.py report replica,any_replica   # a replica setting changed
```

Needs Docker and Python 3.12+. The three databases run in containers with ports bound to 127.0.0.1 and a throwaway password generated per run, read from the environment by Docker and by libpq. The sessions run on the host.

## What is measured

- Stale reads, overall and by the gap between save and read.
- The share of these reads that landed on the primary (the cost of `pin` and `lsn`).
- How long a save takes (p50, p95) and how many saves got no answer in 5 s.
- How far behind each replica is: the primary stamps one row every 10 ms, and each replica's copy of it is read every 100 ms.
- For `track`: the share of orders that went backwards, and stale polls.
- In `report`: when the replica cancelled the long query, and how much the two updated tables grew on the primary during the run.

The run fails if `lsn` or `remote_apply` ever serves a stale read, or if `sticky` or `token` ever goes backwards.

## Limits

- All three databases are on one machine, so there is no network delay between them; a replica in another zone starts further behind.
- Only reads that follow a write are counted (the guest's own save, or the courier's update within the last 2.2 s). In a real app most reads don't, and all of those can stay on a replica.
- `pin` and `token` keep their mark in the test's memory; a real app needs it in the session, a cookie or the client.
- The long query is a snapshot held with `pg_sleep`, standing in for a report that takes that long. Vacuum is run every second by the test in place of autovacuum.
- A save that times out under `remote_apply` is still committed on the primary; the client just never heard back.
- The two replica settings that change the long-query conflict, `hot_standby_feedback` and `max_standby_streaming_delay`, can be set from the environment (`./run-on-vm.sh settings` runs both next to the defaults). Their reference run is pending.
- Not tested: managed replicas (Aurora and others), MySQL, a proxy that routes reads.

## Results (2026-12-30)

AWS EC2 t3.medium (unlimited credits on), eu-central-1, Intel Xeon Platinum 8259CL @ 2.50GHz, 2 vCPU, 3.7 GB, Ubuntu 26.04.1 LTS, Python 3.14.4, PostgreSQL 18.7 (`postgres:18`, image digest in the log). Raw log: [results-ec2-t3medium-2026-12-30.txt](results-ec2-t3medium-2026-12-30.txt); summaries: `summary-run1.json`, `summary-run2.json`. Every cell is run 1 / run 2; 2,250 sessions per cell. In both runs `lsn` and `remote_apply` served no stale read, and `sticky` and `token` never went backwards.

### The save that disappears (`save` sessions, read from a replica)

Stale reads by the gap between the save and the read:

| Condition | 0 ms | 100 ms | 1 s | 5 s | Replica lag, max |
| --- | --- | --- | --- | --- | --- |
| `quiet` | 79.2% / 88.1% | 0 | 0 | 0 | 0.07 s / 0.04 s |
| `busy` | 82.2% / 83.0% | 0 | 0 | 0 | 0.06 s / 0.06 s |
| `report` | 92.4% / 92.7% | 31.4% / 31.8% | 32.0% / 34.0% | 29.0% / 29.0% | 30.0 s / 30.0 s on replica 1; 0.04 s on replica 2 |

A read sent right after the save loses the race with replay about 4 times in 5, with nothing else running; the two quiet runs differ by 9 points, so that cell is quoted as a range. 100 ms later it never loses, quiet or busy: the batch job and the heavy reads did not push either replica more than 0.2 s behind in any run. One long query on replica 1 did: replay on it stopped until the replica cancelled the query 30.1 s after it started (both runs), and for that time about every read that landed on replica 1 was stale, whatever the gap.

What each fix costs, in `report` (and in `quiet` for the price when nothing is wrong):

| Strategy | Stale reads, `report` | Reads on the primary, `quiet` / `report` | Save p50, `quiet` | Saves with no answer in 5 s, `report` |
| --- | --- | --- | --- | --- |
| `replica` | 46.2% / 46.9% | 0 / 0 | 2.2 / 2.1 ms | 0 |
| `pin` (2 s) | 6.6% / 6.6%; at 5 s: 26.5% / 26.5% | 75% / 75% (by design: 3 of the 4 gaps are under 2 s) | 2.1 / 2.2 ms | 0 |
| `lsn` | 0 | 14.1% / 13.5% and 41.7% / 41.9% | 2.6 / 2.6 ms | 0 |
| `remote_apply` | 0 | 0 / 0 | 3.6 / 3.6 ms | 1,253 / 1,253 of 2,250 |

`pin` moves every read inside its window to the primary and is wrong as soon as the lag is longer than the window. `lsn` sends a read to the primary only when the replica is really behind: about 1 read in 7 when quiet (those at 0 ms) and 2 in 5 while a replica is stopped; the extra query for the position adds about 0.5 ms to a save. `remote_apply` adds about 1.4 ms to a save when quiet, and while one replica is stopped more than half of the saves get no answer in 5 s (they are committed on the primary; the client never hears).

### The status that goes back (`track` sessions, 5 polls from 0.2 s to 2.2 s after the update)

| Strategy | Orders that went backwards, `quiet` / `busy` | Orders that went backwards, `report` | Stale polls, `report` |
| --- | --- | --- | --- |
| `any_replica` | 0 / 0 | 51.5% / 51.2% | 32.2% / 32.3% |
| `sticky` | 0 / 0 | 0 | 32.1% / 32.1% |
| `token` | 0 / 0 | 0 | 12.5% / 12.5% |

With both replicas milliseconds behind, a poll 0.2 s after the update never saw the old status, so nothing went backwards. With one replica stopped, half of the orders showed DELIVERED and then ON_THE_WAY again. `sticky` removes the backwards step and keeps the stale polls (the orders pinned to the stopped replica stay on the old status until it catches up). `token` removes the backwards step and most of the stale polls, and in these runs never needed the primary, because the other replica was always at or past the position.

Timings (ms) are from this server; the percentages depend on the lag and on where reads land, not on its speed. Save p95 moved between runs (3.0 to 12.9 ms across the cells without a stopped save), so only p50 is quoted.
