#!/usr/bin/env bash
# Smoke-Test (Nachweis für Abnahmekriterium 6):
#   1) Ein Host-Node-Prozess (engines.node: >=22.23.1 <25) erreicht den
#      Container-PostgreSQL-Socket mit
#      Trust-Auth (INSERT + SELECT in calculation).
#   2) Ein MQTT-Roundtrip (publish + subscribe) auf taschenrechner/result
#      funktioniert (QoS 1, retain false).
# Danach wird alles wieder abgebaut.
set -euo pipefail
SCRIPT_NAME="smoke-runtime"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib.sh
source "$SCRIPT_DIR/lib.sh"

# Isolierte Smoke-Container und -Verzeichnisse, damit der Hauptbetrieb
# unangetastet bleibt. Export, damit db-migrate.sh dieselben Werte übernimmt.
PG_CONTAINER="taschenrechner-smoke-pg"
MQTT_CONTAINER="taschenrechner-smoke-mqtt"
PGHOST="$MAIN_ROOT/tmp/smoke/pg"
PG_DATA_DIR="$MAIN_ROOT/tmp/smoke/pgdata"
export PG_CONTAINER MQTT_CONTAINER PGHOST PG_DATA_DIR PGPORT PGUSER PGDATABASE
# Socket-Pfad nach Übersteuerung von PGHOST neu berechnen.
PG_SOCKET_FILE="$PGHOST/.s.PGSQL.$PGPORT"
PG_SOCKET_LEN="$(printf '%s' "$PG_SOCKET_FILE" | wc -c)"

SMOKE_DIR="$MAIN_ROOT/.tools/smoke"

cleanup() {
  log "Räume Smoke-Container und -Verzeichnisse ab ..."
  stop_pg
  stop_mqtt
  # Verzeichnisse sind nach dem Containerlauf ggf. im Besitz des
  # Container-Users (subordinate UID); podman unshare entfernt sie zuverlässig.
  podman unshare sh -c 'find "$1" -delete; find "$2" -delete' \
    sh "$PG_DATA_DIR" "$PGHOST" >/dev/null 2>&1 || true
}
trap cleanup EXIT

if [ "$PG_SOCKET_LEN" -gt 107 ]; then
  die "Socket-Pfad zu lang ($PG_SOCKET_LEN Byte, max. 107): $PG_SOCKET_FILE"
fi

require_podman
if ! command -v node >/dev/null 2>&1; then
  die "node ist nicht installiert (Smoke-Test braucht Node >=22.23.1 <25, siehe package.json engines)."
fi

# npm-Pakete pg und mqtt projektlokal nach .tools/smoke (gitignored).
mkdir -p "$SMOKE_DIR"
if [ ! -d "$SMOKE_DIR/node_modules/pg" ] || [ ! -d "$SMOKE_DIR/node_modules/mqtt" ]; then
  log "Installiere pg und mqtt nach $SMOKE_DIR ..."
  (cd "$SMOKE_DIR" && npm init -y >/dev/null 2>&1 && npm install --no-audit --no-fund pg mqtt >/dev/null 2>&1)
fi

# Port 1883 muss für den Smoke-Broker frei sein (kein laufender Haupt-Broker).
if (echo >/dev/tcp/"$LOOPBACK"/1883) >/dev/null 2>&1; then
  die "Port 1883 ist belegt — Haupt-Mosquitto läuft? Smoke-Test nicht möglich."
fi

log "Starte PostgreSQL (Smoke, nur Unix-Socket) ..."
start_pg
wait_pg_ready

# Migrationen auf der Smoke-Datenbank anwenden (erzeugt calculation und
# schema_migrations); db-migrate.sh arbeitet über den Unix-Socket mit Trust-Auth.
"$SCRIPT_DIR/db-migrate.sh"

log "Starte Mosquitto (Smoke) ..."
start_mqtt

# --- Nachweis 1: DB (Host-Node >=22.23.1 <25 über Unix-Socket, Trust-Auth) ---
DB_CHECK="$SMOKE_DIR/db-check.mjs"
cat >"$DB_CHECK" <<'NODE'
import { randomUUID } from 'node:crypto';
import pg from 'pg';
const { Client } = pg;
const client = new Client({
  host: process.env['PGHOST'],
  port: Number(process.env['PGPORT']),
  user: process.env['PGUSER'],
  database: process.env['PGDATABASE'],
});
const rid = randomUUID();
await client.connect();
const ins = await client.query(
  `INSERT INTO calculation (request_id, operand_a, operand_b, operator, result, created_at)
  VALUES ($1, 6, 7, '*', 42, now()) RETURNING seq`,
  [rid],
);
const seq = ins.rows[0].seq;
const sel = await client.query(
  'SELECT request_id, operand_a, operand_b, operator, result FROM calculation WHERE seq = $1',
  [seq],
);
const row = sel.rows[0];
if (row.request_id !== rid || row.operand_a !== 6 || row.operand_b !== 7 || row.operator !== '*' || Number(row.result) !== 42) {
  throw new Error('DB-Roundtrip weicht ab: ' + JSON.stringify(row));
}
await client.end();
console.log('NACHWEIS-DB: Host-Node ' + process.version + ' erreicht PostgreSQL über Unix-Socket (Trust-Auth), INSERT+SELECT ok (seq=' + seq + ').');
NODE
if ! (cd "$SMOKE_DIR" && PGHOST="$PGHOST" PGPORT="$PGPORT" PGUSER="$PGUSER" PGDATABASE="$PGDATABASE" node "$DB_CHECK"); then
  die "DB-Nachweis fehlgeschlagen."
fi

# --- Nachweis 2: MQTT-Roundtrip (publish + subscribe) ------------------------
MQTT_CHECK="$SMOKE_DIR/mqtt-check.mjs"
cat >"$MQTT_CHECK" <<'NODE'
import mqtt from 'mqtt';
const url = process.env['MQTT_URL'];
const topic = 'taschenrechner/result';
const payload = 'smoke-' + Date.now();
const sub = mqtt.connect(url);
let done = false;
const finish = (code, msg) => {
  if (done) return;
  done = true;
  if (code === 0) console.log('NACHWEIS-MQTT: Roundtrip ' + topic + ' (QoS 1, retain false) ok: ' + msg);
  else console.error(msg);
  try { sub.end(true, () => process.exit(code)); } catch { process.exit(code); }
};
const timer = setTimeout(() => finish(1, 'MQTT: Timeout beim Empfang.'), 10000);
sub.on('connect', () => {
  sub.subscribe(topic, { qos: 1 }, (err) => {
    if (err) return finish(1, 'MQTT: subscribe fehlgeschlagen: ' + err.message);
    const pub = mqtt.connect(url);
    pub.on('connect', () => {
      pub.publish(topic, payload, { qos: 1, retain: false }, (err2) => {
        if (err2) return finish(1, 'MQTT: publish fehlgeschlagen: ' + err2.message);
        pub.end();
      });
    });
    pub.on('error', (e) => finish(1, 'MQTT: publisher-Fehler: ' + e.message));
  });
});
sub.on('message', (t, buf) => {
  if (t === topic && buf.toString() === payload) {
    clearTimeout(timer);
    finish(0, 'payload=' + payload);
  }
});
sub.on('error', (e) => finish(1, 'MQTT: subscriber-Fehler: ' + e.message));
NODE
if ! (cd "$SMOKE_DIR" && MQTT_URL="$MQTT_URL" node "$MQTT_CHECK"); then
  die "MQTT-Nachweis fehlgeschlagen."
fi

log "Smoke-Test erfolgreich (beide Nachweise erbracht)."
