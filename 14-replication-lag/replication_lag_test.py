#!/usr/bin/env python3
"""Two ways a read replica lies, counted, and what each fix costs.

One PostgreSQL primary and two hot standbys (streaming replication, asynchronous, the defaults).
Each read goes to one of the replicas at random, as behind a load balancer.

Two kinds of session:
  save   a guest saves a new address on the primary and reads it back after 0 ms / 100 ms / 1 s / 5 s.
         Stale = the read returns the address from before the save.
  track  a courier marks an order DELIVERED on the primary; the customer's app polls the status
         5 times, every 0.5 s. Backwards = a poll shows ON_THE_WAY after an earlier poll showed DELIVERED.

Conditions:
  quiet   only the sessions
  busy    a batch job inserts on the primary through several connections at once, and the replicas
          do what they are there for: they serve heavy reads, which compete with replay for CPU
  report  one long query runs on replica 1 while the primary vacuums the tables it read

Strategies for save (cheapest first):
  replica       read from a replica
  pin           read from the primary for PIN_S seconds after the guest's own save, else a replica
  lsn           read from the replica only if it has replayed the save's WAL position, else the primary
  remote_apply  every save waits until every replica has applied it (synchronous_commit = remote_apply)
Strategies for track:
  any_replica   each poll goes to either replica
  sticky        every poll of one order goes to the same replica
  token         the app remembers the WAL position of its last answer and reads only from a node at
                or past it: a replica, then the other one, then the primary

Usage: replication_lag_test.py all | check | <condition>[,..] [<strategy>[,..]]
"""
import asyncio
import json
import os
import random
import re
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
NET, PRIMARY = "lab14", "lab14-primary"
REPLICAS = ["lab14-replica-1", "lab14-replica-2"]
PG_IMAGE = E("PG_IMAGE", "postgres:18")
PG_CPUS = E("PG_CPUS", "0.5")                 # per database; primary and replicas are the same size
PRIMARY_PORT = int(E("PRIMARY_PORT", "54314"))
REPLICA_PORTS = [PRIMARY_PORT + 1 + i for i in range(len(REPLICAS))]
RATE = int(E("RATE", "50"))                   # sessions per second
DURATION = int(E("DURATION", "45"))           # seconds of sessions per run
DELAYS = [float(x) for x in E("DELAYS", "0,0.1,1,5").split(",")]  # save: gap between save and read, seconds
POLLS = [float(x) for x in E("POLLS", "0.2,0.7,1.2,1.7,2.2").split(",")]  # track: poll times after the update
PIN_S = float(E("PIN_S", "2"))
TIMEOUT_S = float(E("TIMEOUT_S", "5"))        # a save or a read with no answer in this time is counted and dropped
BATCH_WRITERS = int(E("BATCH_WRITERS", "4"))
BATCH_ROWS = int(E("BATCH_ROWS", "20000"))    # rows per batch transaction
REPLICA_READERS = int(E("REPLICA_READERS", "3"))  # connections per replica running a heavy read
REPORT_START_S = 2
# The two replica settings that decide what happens when a long query meets replay. Defaults are PostgreSQL's.
FEEDBACK = E("HOT_STANDBY_FEEDBACK", "off")
STANDBY_DELAY = E("MAX_STANDBY_STREAMING_DELAY", "30s")
if FEEDBACK not in ("on", "off") or not re.fullmatch(r"\d+(ms|s|min)", STANDBY_DELAY):
    sys.exit("HOT_STANDBY_FEEDBACK is on or off; MAX_STANDBY_STREAMING_DELAY is a number with ms, s or min")
OUT = E("OUT", "summary.json")

CONDITIONS = ["quiet", "busy", "report"]
STRATEGIES = {"replica": "save", "pin": "save", "lsn": "save", "remote_apply": "save",
              "any_replica": "track", "sticky": "track", "token": "track"}

BATCH_SQL = """
INSERT INTO order_events (order_id, status, total_pence, note)
SELECT (random() * 1000000)::int,
       (ARRAY['PLACED','PAID','COOKING','ON_THE_WAY','DELIVERED'])[1 + g % 5],
       899 + (g * 37) % 2500, md5(g::text || clock_timestamp()::text)
FROM generate_series(1, %s) AS g"""
rng = random.Random(14)  # which replica a read lands on; fixed seed, so two runs make the same choices


def sh(*cmd, check=True, stdin=None):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, input=stdin)
    if check and r.returncode:
        sys.exit(f"FAILED: {' '.join(str(c) for c in cmd[:6])} ...\n{r.stderr.strip()[-2000:]}")
    return r


def psql(container, sql, check=True):
    return sh("docker", "exec", "-i", "-e", "PGPASSWORD", container, "psql", "-h", "127.0.0.1", "-U", "postgres",
              "-v", "ON_ERROR_STOP=1", "-qAt", stdin=sql, check=check).stdout.strip()


def wait_sql(container):
    deadline = time.time() + 120
    while sh("docker", "exec", "-e", "PGPASSWORD", container, "psql", "-h", "127.0.0.1", "-U", "postgres",
             "-c", "SELECT 1", check=False).returncode:
        if time.time() > deadline:
            sys.exit(f"{container} did not start:\n{sh('docker', 'logs', '--tail', '20', container, check=False).stderr}")
        time.sleep(0.5)


def teardown():
    sh("docker", "rm", "-f", PRIMARY, *REPLICAS, check=False)
    sh("docker", "network", "rm", NET, check=False)


def setup():
    # A throwaway secret per run, kept only in the environment: Docker and libpq both read it from there
    # (POSTGRES_PASSWORD for the server, PGPASSWORD for every client), so it is never in a command or a string.
    os.environ.setdefault("POSTGRES_PASSWORD", secrets.token_urlsafe(18))
    os.environ["PGPASSWORD"] = os.environ["POSTGRES_PASSWORD"]
    teardown()
    sh("docker", "network", "create", NET)
    # Ports are bound to 127.0.0.1 only.
    sh("docker", "run", "-d", "--name", PRIMARY, "--network", NET, "--cpus", PG_CPUS,
       "-p", f"127.0.0.1:{PRIMARY_PORT}:5432", "-e", "POSTGRES_PASSWORD", PG_IMAGE)
    wait_sql(PRIMARY)
    sh("docker", "exec", "-u", "postgres", PRIMARY, "sh", "-c",
       "echo 'host replication postgres all scram-sha-256' >> \"$PGDATA/pg_hba.conf\"")
    psql(PRIMARY, "SELECT pg_reload_conf()")
    psql(PRIMARY, (HERE / "schema.sql").read_text())
    # Each replica: a base backup of the primary, then streaming replication with PostgreSQL's defaults.
    for name, port in zip(REPLICAS, REPLICA_PORTS):
        sh("docker", "run", "-d", "--name", name, "--network", NET, "--cpus", PG_CPUS, "--user", "postgres",
           "-p", f"127.0.0.1:{port}:5432", "-e", "PGPASSWORD", PG_IMAGE, "sh", "-c",
           f'pg_basebackup -h {PRIMARY} -U postgres -D "$PGDATA" -R -X stream && exec postgres '
           f'-c hot_standby_feedback={FEEDBACK} -c max_standby_streaming_delay={STANDBY_DELAY}')
    for name in REPLICAS:
        wait_sql(name)
        if psql(name, "SELECT pg_is_in_recovery()") != "t":
            sys.exit(f"{name} is not in recovery")


def conninfo(port, options=""):
    return f"host=127.0.0.1 port={port} dbname=postgres user=postgres connect_timeout=5 options='{options}'"


async def open_pool(port, size, options=""):
    pool = AsyncConnectionPool(conninfo(port, options), min_size=size, max_size=size, timeout=10, open=False,
                               kwargs={"autocommit": True})
    await pool.open(wait=True, timeout=30)
    return pool


async def one(pool, sql, args=()):
    async with pool.connection() as c:
        return (await (await c.execute(sql, args)).fetchone())[0]


def lsn_int(lsn):
    hi, lo = lsn.split("/")
    return (int(hi, 16) << 32) + int(lo, 16)


async def caught_up(primary, replicas, timeout=180):
    """Wait until every replica has replayed everything the primary has written."""
    target = await one(primary, "SELECT pg_current_wal_lsn()")
    deadline = time.time() + timeout
    for r in replicas:
        while not await one(r, "SELECT pg_last_wal_replay_lsn() >= %s::pg_lsn", (target,)):
            if time.time() > deadline:
                sys.exit("a replica did not catch up")
            await asyncio.sleep(0.2)


async def side_conn(port):
    # Side jobs never wait for a replica, so they behave the same under every strategy.
    return await psycopg.AsyncConnection.connect(conninfo(port, "-c synchronous_commit=local"), autocommit=True)


async def heartbeat(stop):
    async with await side_conn(PRIMARY_PORT) as c:
        while not stop.is_set():
            await c.execute("UPDATE heartbeat SET ts = clock_timestamp() WHERE id = 1")
            await asyncio.sleep(0.01)


async def lag_sampler(stop, port, lags):
    async with await psycopg.AsyncConnection.connect(conninfo(port), autocommit=True) as c:
        while not stop.is_set():
            row = await (await c.execute("SELECT extract(epoch FROM clock_timestamp() - ts) FROM heartbeat")).fetchone()
            lags.append(float(row[0]))
            await asyncio.sleep(0.1)


async def batch_writer(stop):
    """The batch job: one connection inserting BATCH_ROWS rows per transaction, again and again."""
    async with await side_conn(PRIMARY_PORT) as c:
        while not stop.is_set():
            await c.execute(BATCH_SQL, (BATCH_ROWS,))


async def replica_reader(stop, port):
    """A heavy read on a replica (a dashboard, an export): scans the table the batch job is filling."""
    async with await psycopg.AsyncConnection.connect(conninfo(port), autocommit=True) as c:
        while not stop.is_set():
            await c.execute("SELECT status, count(*), sum(total_pence) FROM order_events GROUP BY status")
            await asyncio.sleep(0.01)


async def vacuumer(stop):
    """Stands in for autovacuum: removes the row versions the sessions' updates leave behind."""
    async with await side_conn(PRIMARY_PORT) as c:
        while not stop.is_set():
            await c.execute("VACUUM guest_address, order_tracking")
            await asyncio.sleep(1)


async def report(outcome):
    """A long read on replica 1: one snapshot, held until the query ends or the replica cancels it."""
    await asyncio.sleep(REPORT_START_S)
    t0 = time.time()
    try:
        async with await psycopg.AsyncConnection.connect(conninfo(REPLICA_PORTS[0]), autocommit=True) as c:
            await c.execute("BEGIN ISOLATION LEVEL REPEATABLE READ")
            await c.execute("SELECT (SELECT sum(version) FROM guest_address), (SELECT sum(version) FROM order_tracking)")
            await c.execute("SELECT pg_sleep(600)")
    except asyncio.CancelledError:
        outcome["report"] = "still running when the run ended"
        raise
    except psycopg.Error as e:
        outcome["report"] = f"cancelled by the replica after {time.time() - t0:.1f} s"
        outcome["report_error"] = (e.diag.message_primary or str(e))[:120]


async def save_session(i, strategy, primary, write_pool, replicas, results):
    guest = 1 + i % 10000
    delay = DELAYS[i % len(DELAYS)]
    rec = {"delay": delay}
    results.append(rec)
    t0 = time.perf_counter()
    try:
        async with asyncio.timeout(TIMEOUT_S):
            async with write_pool.connection() as c:
                written = (await (await c.execute(
                    "UPDATE guest_address SET version = version + 1, updated_at = now() WHERE guest_id = %s "
                    "RETURNING version", (guest,))).fetchone())[0]
                if strategy == "lsn":  # the position a replica must reach before it may answer for this guest
                    token = (await (await c.execute("SELECT pg_current_wal_lsn()")).fetchone())[0]
    except (TimeoutError, psycopg.Error):
        rec["save"] = "timeout"
        return
    rec["save_ms"] = (time.perf_counter() - t0) * 1000
    await asyncio.sleep(delay)

    pool = rng.choice(replicas)
    try:
        async with asyncio.timeout(TIMEOUT_S):
            if strategy == "pin" and delay < PIN_S:
                pool = primary
            elif strategy == "lsn":
                # Replay only moves forward, so a replica read after a passed check sees the save.
                if not await one(pool, "SELECT pg_last_wal_replay_lsn() >= %s::pg_lsn", (token,)):
                    pool = primary
            got = await one(pool, "SELECT version FROM guest_address WHERE guest_id = %s", (guest,))
    except (TimeoutError, psycopg.Error):
        rec["read"] = "timeout"
        return
    rec["reads"] = [{"primary": pool is primary, "stale": got < written}]


async def track_session(i, strategy, primary, replicas, results):
    order = 1 + i % 10000
    rec = {"reads": []}
    results.append(rec)
    t0 = time.perf_counter()
    try:
        async with asyncio.timeout(TIMEOUT_S):
            await one(primary, "UPDATE order_tracking SET status = 'DELIVERED', version = version + 1, "
                               "updated_at = now() WHERE order_id = %s RETURNING version", (order,))
    except (TimeoutError, psycopg.Error):
        rec["save"] = "timeout"
        return
    rec["save_ms"] = (time.perf_counter() - t0) * 1000
    t_saved, token, seen = time.perf_counter(), 0, []
    for at in POLLS:
        await asyncio.sleep(max(0, t_saved + at - time.perf_counter()))
        n = rng.randrange(len(replicas))
        try:
            async with asyncio.timeout(TIMEOUT_S):
                if strategy == "sticky":
                    pool = replicas[order % len(replicas)]
                elif strategy == "token":
                    # The position is read before the row, so the row is at least as new as the position.
                    for pool in (replicas[n % len(replicas)], replicas[(n + 1) % len(replicas)], primary):
                        fn = "pg_current_wal_lsn" if pool is primary else "pg_last_wal_replay_lsn"
                        at_lsn = lsn_int(await one(pool, f"SELECT {fn}()"))
                        if at_lsn >= token:
                            break
                    token = at_lsn
                else:
                    pool = replicas[n % len(replicas)]
                status = await one(pool, "SELECT status FROM order_tracking WHERE order_id = %s", (order,))
        except (TimeoutError, psycopg.Error):
            rec["read"] = "timeout"
            return
        seen.append(status)
        rec["reads"].append({"primary": pool is primary, "stale": status != "DELIVERED"})
    rec["backwards"] = any(a == "DELIVERED" and b != "DELIVERED" for a, b in zip(seen, seen[1:]))


def pct(part, whole):
    return round(100 * part / whole, 2) if whole else None


def quantile(values, q):
    if not values:
        return None
    s = sorted(values)
    return round(s[min(len(s) - 1, int(q * len(s)))], 2)


async def run_one(condition, strategy, primary, replicas):
    kind = STRATEGIES[strategy]
    await caught_up(primary, replicas)
    async with primary.connection() as c:
        await c.execute("TRUNCATE order_events")
        await c.execute("UPDATE order_tracking SET status = 'ON_THE_WAY', version = 0 WHERE status <> 'ON_THE_WAY'")
        await c.execute("VACUUM guest_address, order_tracking")
        if strategy == "remote_apply":  # every replica that serves reads must confirm, or one of them can still lie
            await c.execute(f"ALTER SYSTEM SET synchronous_standby_names = 'FIRST {len(replicas)} (*)'")
            await c.execute("SELECT pg_reload_conf()")
    await caught_up(primary, replicas)
    write_pool = await open_pool(PRIMARY_PORT, 20, "-c synchronous_commit=remote_apply") if strategy == "remote_apply" else primary

    stop, results, outcome = asyncio.Event(), [], {}
    lags = [[] for _ in replicas]
    side = [asyncio.create_task(heartbeat(stop))]
    side += [asyncio.create_task(lag_sampler(stop, port, lags[k])) for k, port in enumerate(REPLICA_PORTS)]
    report_task = None
    if condition == "busy":
        side += [asyncio.create_task(batch_writer(stop)) for _ in range(BATCH_WRITERS)]
        side += [asyncio.create_task(replica_reader(stop, port)) for port in REPLICA_PORTS for _ in range(REPLICA_READERS)]
    if condition == "report":
        side.append(asyncio.create_task(vacuumer(stop)))
        report_task = asyncio.create_task(report(outcome))
    await asyncio.sleep(1)
    size_sql = "SELECT pg_table_size('guest_address') + pg_table_size('order_tracking')"
    size_before = await one(primary, size_sql)
    for x in lags:  # samples from before the heartbeat started ticking
        x.clear()

    t_start, tasks = time.time(), []
    for i in range(RATE * DURATION):  # open loop: every session starts on schedule
        await asyncio.sleep(max(0, t_start + i / RATE - time.time()))
        coro = (save_session(i, strategy, primary, write_pool, replicas, results) if kind == "save"
                else track_session(i, strategy, primary, replicas, results))
        tasks.append(asyncio.create_task(coro))
    await asyncio.gather(*tasks)
    # Before the side jobs stop: what the updated tables weigh on the primary once the sessions are done.
    grown_kb = round((await one(primary, size_sql) - size_before) / 1024)
    stop.set()
    if report_task and not report_task.done():
        report_task.cancel()
    await asyncio.gather(*side, *([report_task] if report_task else []), return_exceptions=True)
    if strategy == "remote_apply":
        await write_pool.close()
        async with primary.connection() as c:
            await c.execute("ALTER SYSTEM RESET synchronous_standby_names")
            await c.execute("SELECT pg_reload_conf()")

    reads = [r for rec in results for r in rec.get("reads", [])]
    saves = [r["save_ms"] for r in results if "save_ms" in r]
    out = {
        "kind": kind, "sessions": len(results), "reads": len(reads),
        "stale_read_pct": pct(sum(r["stale"] for r in reads), len(reads)),
        "primary_read_pct": pct(sum(r["primary"] for r in reads), len(reads)),
        "save_timeouts": sum(1 for r in results if r.get("save") == "timeout"),
        "read_timeouts": sum(1 for r in results if r.get("read") == "timeout"),
        "save_p50_ms": quantile(saves, 0.5), "save_p95_ms": quantile(saves, 0.95),
        "lag_p50_s": [round(statistics.median(x), 3) for x in lags],
        "lag_max_s": [round(max(x), 2) for x in lags],
        "primary_tables_grew_kb": grown_kb,
        **outcome,
    }
    if kind == "save":
        done = [r for r in results if "reads" in r]
        out["stale_pct_by_delay"] = {str(d): pct(sum(r["reads"][0]["stale"] for r in done if r["delay"] == d),
                                                 sum(1 for r in done if r["delay"] == d)) for d in DELAYS}
        detail = "[" + "  ".join(f"{d}s {out['stale_pct_by_delay'][str(d)]}%" for d in DELAYS) + "]"
    else:
        done = [r for r in results if "backwards" in r]
        out["backwards_session_pct"] = pct(sum(r["backwards"] for r in done), len(done))
        detail = f"went backwards {out['backwards_session_pct']}% of orders"
    print(f"   {condition:<7} {strategy:<13} stale reads {out['stale_read_pct']:>6}%  {detail}  primary reads {out['primary_read_pct']}%"
          f"  save p50/p95 {out['save_p50_ms']}/{out['save_p95_ms']} ms  save timeouts {out['save_timeouts']}"
          f"  lag max {out['lag_max_s']} s  tables +{grown_kb} kB" + (f"  report: {outcome['report']}" if "report" in outcome else ""), flush=True)
    return out


async def run(conditions, strategies):
    primary = await open_pool(PRIMARY_PORT, 20)
    replicas = [await open_pool(port, 20) for port in REPLICA_PORTS]
    summary = {
        "config": {"pg_cpus_each": float(PG_CPUS), "replicas": len(REPLICAS), "rate": RATE, "duration_s": DURATION,
                   "delays_s": DELAYS, "polls_s": POLLS, "pin_s": PIN_S, "timeout_s": TIMEOUT_S,
                   "batch_writers": BATCH_WRITERS, "batch_rows": BATCH_ROWS, "replica_readers_each": REPLICA_READERS,
                   "hot_standby_feedback": FEEDBACK, "max_standby_streaming_delay": STANDBY_DELAY},
        "postgres": psql(PRIMARY, "SHOW server_version"),
        "replica_settings": {k: psql(REPLICAS[0], f"SHOW {k}") for k in
                             ("max_standby_streaming_delay", "hot_standby_feedback", "synchronous_commit")},
        "runs": {},
    }
    for condition in conditions:
        summary["runs"][condition] = {}
        for strategy in strategies:
            summary["runs"][condition][strategy] = await run_one(condition, strategy, primary, replicas)
    for pool in [primary, *replicas]:
        await pool.close()
    return summary


def check(summary):
    """The exact strategies must hold their promise in every condition; fail loudly if one does not."""
    bad = []
    for c, by in summary["runs"].items():
        for s, r in by.items():
            if s in ("lsn", "remote_apply") and r["stale_read_pct"]:
                bad.append(f"{c}/{s}: {r['stale_read_pct']}% stale")
            if s in ("sticky", "token") and r["backwards_session_pct"]:
                bad.append(f"{c}/{s}: {r['backwards_session_pct']}% went backwards")
    if bad:
        sys.exit("FAILED: " + "; ".join(bad))
    print("check ok: lsn and remote_apply served no stale read; sticky and token never went backwards")


def main():
    args = sys.argv[1:] or ["all"]
    conditions = CONDITIONS if args[0] in ("all", "check") else args[0].split(",")
    strategies = args[1].split(",") if len(args) > 1 else list(STRATEGIES)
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
