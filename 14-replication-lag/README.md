# 14 - How replication lag lies to your users

Article: (pending)

A guest saves a new delivery address, the app reads it back, and the old address is on the screen. The save went to the PostgreSQL primary; the read went to a replica that had not replayed it yet. This lab counts how often that happens, what makes it worse, and what each fix costs.

One PostgreSQL 18 primary and one hot standby, streaming replication with the defaults (asynchronous; `max_standby_streaming_delay` 30 s, `hot_standby_feedback` off), both limited to 0.75 CPU. A session saves on the primary, waits 0 ms, 100 ms, 1 s or 5 s, and reads back. A read is **stale** when it returns the version from before the save. 50 sessions a second for 45 s per run (2,250 sessions).

| Condition | What else runs |
| --- | --- |
| `quiet` | nothing |
| `busy` | a batch job inserts on the primary through 4 connections (20,000 rows per transaction), and 6 connections run a heavy read on the replica |
| `report` | one long query on the replica (one snapshot, started 2 s in) while the primary vacuums the table it read |

| Strategy | Where the read goes |
| --- | --- |
| `replica` | always the replica |
| `pin` | the primary for 2 s after the guest's own save, then the replica |
| `lsn` | the save returns the primary's WAL position; the replica answers only if it has replayed that far, else the primary |
| `remote_apply` | the replica, and every save waits until the replica applied it (`synchronous_commit = remote_apply`) |

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python replication_lag_test.py all                  # 3 conditions x 4 strategies, about 12 minutes
.venv/bin/python replication_lag_test.py report replica,lsn   # one condition, two strategies
DURATION=10 .venv/bin/python replication_lag_test.py quiet,busy   # quick look
```

Needs Docker and Python 3.12+. Both databases run in containers with ports bound to 127.0.0.1 and a throwaway password generated per run, read from the environment by Docker and by libpq. The sessions run on the host.

## What is measured

- Stale reads, overall and by the gap between save and read.
- The share of these reads that landed on the primary (the cost of `pin` and `lsn`).
- How long a save takes (p50, p95) and how many saves got no answer in 5 s.
- How far behind the replica is: the primary stamps one row every 10 ms, and the replica's copy of it is read every 100 ms.
- In `report`: when the replica cancelled the long query.

The run fails if `lsn` or `remote_apply` ever serves a stale read.

## Limits

- Both databases are on one machine, so there is no network delay between them; a replica in another zone starts further behind.
- Only reads that follow the guest's own save are counted. In a real app most reads don't, and all of those can stay on the replica.
- `pin` keeps its "saved just now" mark in the app's memory; a real app needs it in the session or a cookie.
- The long query is a snapshot held with `pg_sleep`, standing in for a report that takes that long. Vacuum is run every second by the test in place of autovacuum.
- A save that times out under `remote_apply` is still committed on the primary; the client just never heard back.
- Not tested: managed replicas (Aurora and others), MySQL, a proxy that routes reads, `hot_standby_feedback = on`, more than one replica.

## Results

Pending the reference run (EC2 t3.medium, two runs that agree).
