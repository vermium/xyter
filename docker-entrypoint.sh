#!/usr/bin/env sh

check_db_connection() {
    pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" >/dev/null 2>&1
}

wait_for_db() {
    echo "Checking database connection..."
    until check_db_connection; do
        echo "Waiting for the database..."
        sleep 1
    done
    echo "Database is ready!"
}

# Parse the database URL into individual variables.
# A port left on the host is split off. The query string is not part of the database name.
DB_URL="${XYTER_DATABASE_URL#*://}"
DB_USER="${DB_URL%%:*}"
DB_URL="${DB_URL#*:}"
DB_URL="${DB_URL#*@}"
DB_HOST="${DB_URL%%/*}"
DB_NAME="${DB_URL#*/}"
DB_NAME="${DB_NAME%%\?*}"

DB_PORT=5432
case "${DB_HOST}" in
  *:*)
    DB_PORT="${DB_HOST##*:}"
    DB_HOST="${DB_HOST%%:*}"
    ;;
esac

wait_for_db
"$@"
