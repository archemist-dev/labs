-- 10,000 guests with one saved address each; "version" counts the saves, so a read can tell old from new.
CREATE TABLE guest_address (
  guest_id   integer PRIMARY KEY,
  address    jsonb   NOT NULL,
  version    integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO guest_address (guest_id, address)
SELECT g, '{"street": "East Rd", "postcode": "CB1 1PT", "house": "Anglia Ruskin University", "city": "Cambridge", "lat": 52.203889, "lon": 0.132917}'
FROM generate_series(1, 10000) AS g;

-- One row the primary stamps every 10 ms; the replica's copy of it shows how far behind the replica is.
CREATE TABLE heartbeat (id integer PRIMARY KEY, ts timestamptz NOT NULL);
INSERT INTO heartbeat VALUES (1, clock_timestamp());

-- Target of the batch job in the "busy" condition.
CREATE TABLE order_events (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id   integer NOT NULL,
  status     text    NOT NULL,
  total_pence integer NOT NULL,
  note       text    NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON order_events (order_id);
CREATE INDEX ON order_events (note);

-- 10,000 orders on their way. The courier's "delivered" is one update; the customer's app polls the status.
CREATE TABLE order_tracking (
  order_id   integer PRIMARY KEY,
  status     text    NOT NULL CHECK (status IN ('PLACED','PAID','COOKING','ON_THE_WAY','DELIVERED')),
  version    integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO order_tracking (order_id, status) SELECT g, 'ON_THE_WAY' FROM generate_series(1, 10000) AS g;
