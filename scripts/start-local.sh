#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
root="$PWD"
state="$root/.local"
mkdir -p "$state"
: "${KC_HOME:?Set KC_HOME to a dedicated Keycloak 26.8.4 distribution}"
: "${PG_BIN:?Set PG_BIN to the PostgreSQL bin directory with PostGIS installed}"
maven="${MVN:-mvn}"
python3 scripts/local-secrets.py "$state/credentials.json"
secret(){ python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))[sys.argv[2]])' "$state/credentials.json" "$1"; }
export LANDIQ_CLIENT_SECRET="$(secret client)" LANDIQ_DB_PASSWORD="$(secret database)" LANDIQ_DIST="$root/dist"
export KC_BOOTSTRAP_ADMIN_USERNAME=local-admin KC_BOOTSTRAP_ADMIN_PASSWORD="$(secret kcadmin)"
export PGPASSWORD="$(secret pgadmin)"
if [[ ! -s "$state/pg/PG_VERSION" ]]; then
 "$PG_BIN/initdb" -D "$state/pg" -U landiq_bootstrap --auth=scram-sha-256 --pwfile=<(secret pgadmin) >/dev/null
fi
if ! "$PG_BIN/pg_ctl" -D "$state/pg" status >/dev/null; then
 "$PG_BIN/pg_ctl" -D "$state/pg" -l "$state/postgres.log" -o "-h 127.0.0.1 -p 55437 -k ''" -w start
fi
export PGHOST=127.0.0.1 PGPORT=55437 PGUSER=landiq_bootstrap
sql(){ "$PG_BIN/psql" -X -v ON_ERROR_STOP=1 "$@"; }
if [[ "$(sql -d postgres -Atc "select count(*) from pg_roles where rolname='landiq_app'")" == 0 ]]; then
 sql -d postgres <<'SQL'
\getenv pwd LANDIQ_DB_PASSWORD
CREATE ROLE landiq_app LOGIN PASSWORD :'pwd';
SQL
fi
if [[ "$(sql -d postgres -Atc "select count(*) from pg_database where datname='landiq'")" == 0 ]]; then
 "$PG_BIN/createdb" landiq
fi
sql -d landiq -f server/schema.sql
if ! curl -fsS -o /dev/null http://127.0.0.1:8181/realms/landiq/.well-known/openid-configuration 2>/dev/null; then
 mkdir -p "$KC_HOME/data/import" "$KC_HOME/themes"
 cp -R identity/theme/landiq "$KC_HOME/themes/"
 python3 identity/realm.py "$state/credentials.json" > "$KC_HOME/data/import/landiq-realm.json"
 "$KC_HOME/bin/kc.sh" start-dev --http-host=127.0.0.1 --http-port=8181 --hostname=http://127.0.0.1:8181 --import-realm > "$state/keycloak.log" 2>&1 &
 echo $! > "$state/keycloak.pid"
 for ((n=0;n<180;n++)); do
   if curl -fsS -o /dev/null http://127.0.0.1:8181/realms/landiq/.well-known/openid-configuration 2>/dev/null; then break; fi
   kill -0 "$(cat "$state/keycloak.pid")" || { tail "$state/keycloak.log";exit 1; }
   sleep 1
 done
fi
npm run build
"$maven" -q -f server/pom.xml package
exec java -jar server/target/workspace-0.2.0.jar
