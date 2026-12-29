#!/usr/bin/env python3
"""A guest saves a new address on the primary, the app reads it back from a replica: how often is it the old one?

One PostgreSQL primary and one hot standby (streaming replication, asynchronous, the defaults).
A session = save on the primary, wait 0 ms / 100 ms / 1 s / 5 s, read back. A read is stale when it
returns the version from before the save.

Conditions:
  quiet   only the sessions
  busy    a batch job inserts on the primary through several connections at once, and the replica
          does what it is there for: it serves heavy reads, which compete with replay for its CPU
  report  one long query runs on the replica while the primary vacuums the table it reads
Strategies (cheapest first):
  replica       read from the replica
  pin           read from the primary for PIN_S seconds after the guest's own save, else the replica
  lsn           read from the replica only if it has replayed the save's WAL position, else the primary
  remote_apply  every save waits until the replica has applied it (synchronous_commit = remote_apply)

Usage: replication_lag_test.py all | check | <condition>[,..] [<strategy>[,..]]
"""
import asyncio
import json
import os
import secrets
import statistics
import subprocess
import sys
import time
from pathlib import Path

import psycopg
from psycopg_pool import AsyncConnectionPool

HERE = Path(__file__).resolve().parent
E = os.environ.get
NET, PRIMARY, REPLICA = "lab14", "lab14-primary", "lab14-replica"
PG_IMAGE = E("PG_IMAGE", "postgres:18")
PRIMARY_CPUS = E("PRIMARY_CPUS", "0.75")
REPLICA_CPUS = E("REPLICA_CPUS", "0.75")      # same size as the primary
PRIMARY_PORT = int(E("PRIMARY_PORT", "54314"))
REPLICA_PORT = int(E("REPLICA_PORT", "54315"))
RATE = int(E("RATE", "50"))                   # sessions per second
DURATION = int(E("DURATION", "45"))           # seconds of sessions per run
DELAYS = [float(x) for x in E("DELAYS", "0,0.1,1,5").split(",")]  # save-to-read gap, seconds
PIN_S = float(E("PIN_S", "2"))
SAVE_TIMEOUT_S = float(E("SAVE_TIMEOUT_S", "5"))
BATCH_WRITERS = int(E("BATCH_WRITERS", "4"))
BATCH_ROWS = int(E("BATCH_ROWS", "20000"))    # rows per batch transaction
REPLICA_READERS = int(E("REPLICA_READERS", "6"))  # connections running a heavy read on the replica
REPORT_START_S = 2
OUT = E("OUT", "summary.json")

CONDITIONS = ["quiet", "busy", "report"]
STRATEGIES = ["replica", "pin", "lsn", "remote_apply"]

BATCH_SQL = """
INSERT INTO order_events (order_id, status, total_pence, note)
SELECT (random() * 1000000)::int,
       (ARRAY['PLACED','PAID','COOKING','ON_THE_WAY','DELIVERED'])[1 + g % 5],
       899 + (g * 37) % 2500, md5(g::text || clock_timestamp()::text)
FROM generate_series(1, %s) AS g"""


def sh(*cmd, check=True, stdin=None):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, input=stdin)
    if check and r.returncode:
        sys.exit(f"FAILED: {' '.join(str(c) for c in cmd[:6])} ...\n{r.stderr.strip()[-2000:]}")
    return r


def psql(container, sql, check=True):
    return sh("docker", "exec", "-i", "-e", "PGPASSWORD", container, "psql", "-h", "127.0.0.1", "-U", "postgres",
              "-v", "ON_ERROR_STOP=1", "-qAt", stdin=sql, check=check).stdout.strip()


def wait_sql(container, what):
    deadline = time.time() + 120
    while sh("docker", "exec", "-e", "PGPASSWORD", container, "psql", "-h", "127.0.0.1", "-U", "postgres",
             "-c", "SELECT 1", check=False).returncode:
        if time.time() > deadline:
            sys.exit(f"{what} did not start:\n{sh('docker', 'logs', '--tail', '20', container, check=False).stderr}")
        time.sleep(0.5)


def teardown():
    sh("docker", "rm", "-f", PRIMARY, REPLICA, check=False)
    sh("docker", "network", "rm", NET, check=False)


def setup():
    # A throwaway secret per run, kept only in the environment: Docker and libpq both read it from there
    # (POSTGRES_PASSWORD for the server, PGPASSWORD for every client), so it is never in a command or a string.
    os.environ.setdefault("POSTGRES_PASSWORD", secrets.token_urlsafe(18))
    os.environ["PGPASSWORD"] = os.environ["POSTGRES_PASSWORD"]
    teardown()
    sh("docker", "network", "create", NET)
    # Ports are bound to 127.0.0.1 only.
    sh("docker", "run", "-d", "--name", PRIMARY, "--network", NET, "--cpus", PRIMARY_CPUS,
       "-p", f"127.0.0.1:{PRIMARY_PORT}:5432", "-e", "POSTGRES_PASSWORD", PG_IMAGE)
    wait_sql(PRIMARY, "primary")
    sh("docker", "exec", "-u", "postgres", PRIMARY, "sh", "-c",
       "echo 'host replication postgres all scram-sha-256' >> \"$PGDATA/pg_hba.conf\"")
    psql(PRIMARY, "SELECT pg_reload_conf()")
    psql(PRIMARY, (HERE / "schema.sql").read_text())
    # The replica: a base backup of the primary, then streaming replication with PostgreSQL's defaults.
    sh("docker", "run", "-d", "--name", REPLICA, "--network", NET, "--cpus", REPLICA_CPUS, "--user", "postgres",
       "-p", f"127.0.0.1:{REPLICA_PORT}:5432", "-e", "PGPASSWORD", PG_IMAGE, "sh", "-c",
       f'pg_basebackup -h {PRIMARY} -U postgres -D "$PGDATA" -R -X stream && exec postgres')
    wait_sql(REPLICA, "replica")
    if psql(REPLICA, "SELECT pg_is_in_recovery()") != "t":
        sys.exit("the replica is not in recovery")


def conninfo(port, options=""):
    return f"host=127.0.0.1 port={port} dbname=postgres user=postgres connect_timeout=5 options='{options}'"


async def open_pool(port, size, options=""):
    pool = AsyncConnectionPool(conninfo(port, options), min_size=size, max_size=size, timeout=10, open=False,
                               kwargs={"autocommit": True})
    await pool.open(wait=True, timeout=30)
    return pool


async def caught_up(primary, replica, timeout=180):
    """Wait until the replica has replayed everything the primary has written."""
    async with primary.connection() as c:
        target = (await (await c.execute("SELECT pg_current_wal_lsn()")).fetchone())[0]
    deadline = time.time() + timeout
    while time.time() < deadline:
        async with replica.connection() as c:
            if (await (await c.execute("SELECT pg_last_wal_replay_lsn() >= %s::pg_lsn", (target,))).fetchone())[0]:
                return
        await asyncio.sleep(0.2)
    sys.exit("the replica did not catch up")


async def heartbeat(stop):
    # Its own connection, never waiting for the replica, so the clock keeps ticking in every strategy.
    async with await psycopg.AsyncConnection.connect(conninfo(PRIMARY_PORT, "-c synchronous_commit=local"),
                                                     autocommit=True) as c:
        while not stop.is_set():
            await c.execute("UPDATE heartbeat SET ts = clock_timestamp() WHERE id = 1")
            await asyncio.sleep(0.01)


async def lag_sampler(stop, lags):
    async with await psycopg.AsyncConnection.connect(conninfo(REPLICA_PORT), autocommit=True) as c:
        while not stop.is_set():
            row = await (await c.execute("SELECT extract(epoch FROM clock_timestamp() - ts) FROM heartbeat")).fetchone()
            lags.append(float(row[0]))
            await asyncio.sleep(0.1)


async def batch_writer(stop):
    """The batch job: one connection inserting BATCH_ROWS rows per transaction, again and again."""
    async with await psycopg.AsyncConnection.connect(conninfo(PRIMARY_PORT, "-c synchronous_commit=local"),
                                                     autocommit=True) as c:
        while not stop.is_set():
            await c.execute(BATCH_SQL, (BATCH_ROWS,))


async def replica_reader(stop):
    """A heavy read on the replica (a dashboard, an export): scans the table the batch job is filling."""
    async with await psycopg.AsyncConnection.connect(conninfo(REPLICA_PORT), autocommit=True) as c:
        while not stop.is_set():
            await c.execute("SELECT status, count(*), sum(total_pence) FROM order_events GROUP BY status")
            await asyncio.sleep(0.01)


async def vacuumer(stop):
    """Stands in for autovacuum: removes the row versions the sessions' updates leave behind."""
    async with await psycopg.AsyncConnection.connect(conninfo(PRIMARY_PORT, "-c synchronous_commit=local"),
                                                     autocommit=True) as c:
        while not stop.is_set():
            await c.execute("VACUUM guest_address")
            await asyncio.sleep(1)


async def report(outcome):
    """A long read on the replica: one snapshot, held until the query ends or the replica cancels it."""
    await asyncio.sleep(REPORT_START_S)
    t0 = time.time()
    try:
        async with await psycopg.AsyncConnection.connect(conninfo(REPLICA_PORT), autocommit=True) as c:
            await c.execute("BEGIN ISOLATION LEVEL REPEATABLE READ")
            await c.execute("SELECT count(*), sum(version) FROM guest_address")
            await c.execute("SELECT pg_sleep(600)")
    except asyncio.CancelledError:
        outcome["report"] = "still running when the run ended"
        raise
    except psycopg.Error as e:
        outcome["report"] = f"cancelled by the replica after {time.time() - t0:.1f} s"
        outcome["report_error"] = (e.diag.message_primary or str(e))[:120]


async def read_version(pool, guest):
    async with pool.connection() as c:
        return (await (await c.execute("SELECT version FROM guest_address WHERE guest_id = %s", (guest,))).fetchone())[0]


async def session(i, t_start, strategy, primary, write_pool, replica, results):
    guest = 1 + i % 10000
    delay = DELAYS[i % len(DELAYS)]
    rec = {"delay": delay, "start_s": round(time.time() - t_start, 2)}
    results.append(rec)
    t0 = time.perf_counter()
    try:
        async with asyncio.timeout(SAVE_TIMEOUT_S):
            async with write_pool.connection() as c:
                written = (await (await c.execute(
                    "UPDATE guest_address SET version = version + 1, updated_at = now() WHERE guest_id = %s "
                    "RETURNING version", (guest,))).fetchone())[0]
                if strategy == "lsn":  # the position the replica must reach before it may answer for this guest
                    token = (await (await c.execute("SELECT pg_current_wal_lsn()")).fetchone())[0]
    except (TimeoutError, psycopg.Error):
        rec["save"] = "timeout"
        return
    rec["save_ms"] = (time.perf_counter() - t0) * 1000
    await asyncio.sleep(delay)

    t1 = time.perf_counter()
    try:
        async with asyncio.timeout(SAVE_TIMEOUT_S):
            if strategy == "pin":
                source = "primary" if delay < PIN_S else "replica"
            elif strategy == "lsn":
                async with replica.connection() as c:
                    ready = (await (await c.execute("SELECT pg_last_wal_replay_lsn() >= %s::pg_lsn", (token,))).fetchone())[0]
                # Replay only moves forward, so a replica read after a passed check sees the save.
                source = "replica" if ready else "primary"
            else:
                source = "replica"
            got = await read_version(primary if source == "primary" else replica, guest)
    except (TimeoutError, psycopg.Error):
        rec["read"] = "timeout"
        return
    rec.update(read_ms=(time.perf_counter() - t1) * 1000, source=source, stale=got < written)


def pct(part, whole):
    return round(100 * part / whole, 2) if whole else None


def quantile(values, q):
    if not values:
        return None
    s = sorted(values)
    return round(s[min(len(s) - 1, int(q * len(s)))], 2)


async def run_one(condition, strategy, primary, replica):
    await caught_up(primary, replica)
    async with primary.connection() as c:
        await c.execute("TRUNCATE order_events")
        await c.execute("VACUUM guest_address")
        if strategy == "remote_apply":
            await c.execute("ALTER SYSTEM SET synchronous_standby_names = '*'")
            await c.execute("SELECT pg_reload_conf()")
    await caught_up(primary, replica)
    write_pool = await open_pool(PRIMARY_PORT, 20, "-c synchronous_commit=remote_apply") if strategy == "remote_apply" else primary

    stop, lags, results, outcome = asyncio.Event(), [], [], {}
    side = [asyncio.create_task(heartbeat(stop)), asyncio.create_task(lag_sampler(stop, lags))]
    report_task = None
    if condition == "busy":
        side += [asyncio.create_task(batch_writer(stop)) for _ in range(BATCH_WRITERS)]
        side += [asyncio.create_task(replica_reader(stop)) for _ in range(REPLICA_READERS)]
    if condition == "report":
        side.append(asyncio.create_task(vacuumer(stop)))
        report_task = asyncio.create_task(report(outcome))
    await asyncio.sleep(1)

    t_start, tasks = time.time(), []
    for i in range(RATE * DURATION):  # open loop: every session starts on schedule
        await asyncio.sleep(max(0, t_start + i / RATE - time.time()))
        tasks.append(asyncio.create_task(session(i, t_start, strategy, primary, write_pool, replica, results)))
    await asyncio.gather(*tasks)
    stop.set()
    if report_task and not report_task.done():
        report_task.cancel()
    await asyncio.gather(*side, *([report_task] if report_task else []), return_exceptions=True)
    if strategy == "remote_apply":
        await write_pool.close()
        async with primary.connection() as c:
            await c.execute("ALTER SYSTEM RESET synchronous_standby_names")
            await c.execute("SELECT pg_reload_conf()")

    read = [r for r in results if "stale" in r]
    saves = [r["save_ms"] for r in results if "save_ms" in r]
    out = {
        "sessions": len(results),
        "stale_pct": pct(sum(r["stale"] for r in read), len(read)),
        "stale_pct_by_delay": {str(d): pct(sum(r["stale"] for r in read if r["delay"] == d),
                                           sum(1 for r in read if r["delay"] == d)) for d in DELAYS},
        "primary_read_pct": pct(sum(r["source"] == "primary" for r in read), len(read)),
        "save_timeouts": sum(1 for r in results if r.get("save") == "timeout"),
        "read_timeouts": sum(1 for r in results if r.get("read") == "timeout"),
        "save_p50_ms": quantile(saves, 0.5), "save_p95_ms": quantile(saves, 0.95),
        "read_p50_ms": quantile([r["read_ms"] for r in read], 0.5),
        "lag_p50_s": round(statistics.median(lags), 3) if lags else None,
        "lag_max_s": round(max(lags), 2) if lags else None,
        **outcome,
    }
    by = out["stale_pct_by_delay"]
    print(f"   {condition:<7} {strategy:<13} stale {out['stale_pct']:>6}%  [" + "  ".join(f"{d}s {by[str(d)]}%" for d in DELAYS)
          + f"]  primary reads {out['primary_read_pct']}%  save p50/p95 {out['save_p50_ms']}/{out['save_p95_ms']} ms"
          f"  save timeouts {out['save_timeouts']}  lag p50/max {out['lag_p50_s']}/{out['lag_max_s']} s"
          + (f"  report: {outcome['report']}" if "report" in outcome else ""), flush=True)
    return out


async def run(conditions, strategies):
    primary, replica = await open_pool(PRIMARY_PORT, 20), await open_pool(REPLICA_PORT, 20)
    summary = {
        "config": {"primary_cpus": float(PRIMARY_CPUS), "replica_cpus": float(REPLICA_CPUS), "rate": RATE,
                   "duration_s": DURATION, "delays_s": DELAYS, "pin_s": PIN_S, "save_timeout_s": SAVE_TIMEOUT_S,
                   "batch_writers": BATCH_WRITERS, "batch_rows": BATCH_ROWS,
                   "replica_readers": REPLICA_READERS},
        "postgres": psql(PRIMARY, "SHOW server_version"),
        "replica_settings": {k: psql(REPLICA, f"SHOW {k}") for k in
                             ("max_standby_streaming_delay", "hot_standby_feedback", "synchronous_commit")},
        "runs": {},
    }
    for condition in conditions:
        summary["runs"][condition] = {}
        for strategy in strategies:
            summary["runs"][condition][strategy] = await run_one(condition, strategy, primary, replica)
    await primary.close()
    await replica.close()
    return summary


def check(summary):
    """The two exact strategies must never serve a stale read; fail loudly if they do."""
    bad = [f"{c}/{s}: {r['stale_pct']}% stale" for c, by in summary["runs"].items() for s, r in by.items()
           if s in ("lsn", "remote_apply") and r["stale_pct"]]
    if bad:
        sys.exit("FAILED: " + "; ".join(bad))
    print("check ok: lsn and remote_apply served no stale read")


def main():
    args = sys.argv[1:] or ["all"]
    conditions = CONDITIONS if args[0] in ("all", "check") else args[0].split(",")
    strategies = args[1].split(",") if len(args) > 1 else STRATEGIES
    for name, known in [(c, CONDITIONS) for c in conditions] + [(s, STRATEGIES) for s in strategies]:
        if name not in known:
            sys.exit(f"unknown name {name}; pick from {', '.join(known)}")
    setup()
    try:
        summary = asyncio.run(run(conditions, strategies))
        check(summary)
        if args[0] != "check":
            (HERE / OUT).write_text(json.dumps(summary, indent=1) + "\n")
            print(f"wrote {OUT}")
    finally:
        teardown()


if __name__ == "__main__":
    main()
