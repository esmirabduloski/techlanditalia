#!/usr/bin/env bash
# Test automatici dei permessi (RLS) sul database.
#
# Avvia un Postgres usa-e-getta con l'immagine ufficiale di Supabase, riapplica
# da zero tutte le migrazioni (supabase/migrations, poi drizzle/migrations
# nell'ordine del journal), crea utenti e dati finti e verifica che:
#   - un alunno non veda i dati di un altro alunno;
#   - un genitore veda solo i dati dei propri figli;
#   - un insegnante veda solo i propri gruppi e i loro alunni.
#
# Uso:  npm run test:rls        (serve Docker avviato)
#       KEEP_DB=1 npm run test:rls   lascia il container acceso per ispezionarlo
set -euo pipefail

cd "$(dirname "$0")/.."
IMAGE="${RLS_TEST_IMAGE:-supabase/postgres:15.8.1.085}"
NAME="techland-rls-test-$$"

cleanup() {
  if [ -z "${KEEP_DB:-}" ]; then
    docker rm -f "$NAME" >/dev/null 2>&1 || true
  else
    echo "Container lasciato acceso: docker exec -it $NAME psql -U postgres -h localhost"
  fi
}
trap cleanup EXIT

echo "▶ Avvio Postgres ($IMAGE)"
docker run -d --name "$NAME" -e POSTGRES_PASSWORD=postgres -v "$PWD":/repo:ro "$IMAGE" >/dev/null
for _ in $(seq 1 90); do
  if docker exec "$NAME" psql -U postgres -h localhost -Atc "select 1" >/dev/null 2>&1; then break; fi
  sleep 2
done
# L'immagine esegue i suoi script di init e poi riavvia il server: aspetta che sia stabile.
sleep 3
for _ in $(seq 1 30); do
  if docker exec "$NAME" psql -U postgres -h localhost -Atc "select 1" >/dev/null 2>&1; then break; fi
  sleep 2
done

run_sql() { # $1 = utente, $2 = file dentro /repo
  docker exec ${PGOPTS:+-e PGOPTIONS="$PGOPTS"} "$NAME" psql -U "$1" -h localhost -d postgres -q -X \
    -v ON_ERROR_STOP=1 --single-transaction -f "/repo/$2"
}

run_sql supabase_admin supabase/tests/rls/00_bootstrap.sql

echo "▶ Applico le migrazioni"
# Alcune migrazioni inseriscono dati legati a utenti reali di produzione:
# replica sospende FK e trigger durante la riapplicazione.
PGOPTS="-c session_replication_role=replica"
count=0
for f in $(ls supabase/migrations/*.sql | sort); do
  if ! out=$(run_sql postgres "$f" 2>&1); then
    echo "✗ Migrazione fallita: $f"; echo "$out"; exit 1
  fi
  count=$((count + 1))
done
run_sql postgres supabase/tests/rls/00_drift.sql
for tag in $(node -e 'for (const e of require("./drizzle/migrations/meta/_journal.json").entries) console.log(e.tag)'); do
  f="drizzle/migrations/$tag.sql"
  if ! out=$(run_sql postgres "$f" 2>&1); then
    echo "✗ Migrazione fallita: $f"; echo "$out"; exit 1
  fi
  count=$((count + 1))
done
echo "  $count migrazioni applicate"
PGOPTS=""

echo "▶ Dati di prova"
run_sql supabase_admin supabase/tests/rls/01_seed.sql

echo "▶ Verifica dei permessi"
if ! out=$(run_sql postgres supabase/tests/rls/02_checks.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|ERROR): *//p'
  echo "✗ Test dei permessi FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'
echo "✓ Test dei permessi superati"

echo "▶ Segnali studenti a rischio"
if ! out=$(run_sql supabase_admin supabase/tests/rls/03_student_risk.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|ERROR): *//p'
  echo "✗ Test dei segnali FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Avviso saldo lezioni"
if ! out=$(run_sql supabase_admin supabase/tests/rls/04_lesson_balance_alert.sql 2>&1); then
  # Il trigger trasforma gli errori della chiamata in WARNING: mostrali
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test dell'avviso saldo FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Pausa dell'abbonamento"
if ! out=$(run_sql supabase_admin supabase/tests/rls/05_subscription_pause.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della pausa FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Report mensile"
if ! out=$(run_sql supabase_admin supabase/tests/rls/06_monthly_report.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del report mensile FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Sondaggio di soddisfazione"
if ! out=$(run_sql supabase_admin supabase/tests/rls/07_satisfaction_survey.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del sondaggio di soddisfazione FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Correzione automatica"
if ! out=$(run_sql supabase_admin supabase/tests/rls/08_auto_grading.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della correzione automatica FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Consegna con file"
if ! out=$(run_sql supabase_admin supabase/tests/rls/09_submit_homework_file.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della consegna con file FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Attestati di fine corso"
if ! out=$(run_sql supabase_admin supabase/tests/rls/10_course_certificates.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test degli attestati FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Consenso agli strumenti AI"
if ! out=$(run_sql supabase_admin supabase/tests/rls/11_ai_consent.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del consenso AI FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ File degli studenti negli spazi privati"
if ! out=$(run_sql supabase_admin supabase/tests/rls/12_student_files.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test dei file degli studenti FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Registro delle email inviate"
if ! out=$(run_sql supabase_admin supabase/tests/rls/13_email_log.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del registro email FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Calendario chiusure e festività"
if ! out=$(run_sql supabase_admin supabase/tests/rls/14_school_closures.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del calendario chiusure FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Mappa delle competenze"
if ! out=$(run_sql supabase_admin supabase/tests/rls/15_skill_map.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della mappa delle competenze FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Attestati verificabili e condivisibili"
if ! out=$(run_sql supabase_admin supabase/tests/rls/16_certificate_sharing.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test degli attestati condivisibili FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Compiti stagionali"
if ! out=$(run_sql supabase_admin supabase/tests/rls/17_seasonal_homework.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test dei compiti stagionali FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Calendario lezioni dell'insegnante"
if ! out=$(run_sql supabase_admin supabase/tests/rls/18_teacher_calendar_feed.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del calendario insegnante FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Collegamento a Google Calendar"
if ! out=$(run_sql supabase_admin supabase/tests/rls/19_google_calendar_sync.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del collegamento Google FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Cestino delle eliminazioni"
if ! out=$(run_sql supabase_admin supabase/tests/rls/20_trash.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del cestino FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Visite del sito"
if ! out=$(run_sql supabase_admin supabase/tests/rls/21_page_views.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test delle visite FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Account eliminati nel cestino"
if ! out=$(run_sql supabase_admin supabase/tests/rls/22_account_trash.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test degli account nel cestino FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Secondo genitore"
if ! out=$(run_sql supabase_admin supabase/tests/rls/23_second_parent.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del secondo genitore FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Valutazione senza consegna"
if ! out=$(run_sql supabase_admin supabase/tests/rls/24_grade_without_submission.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della valutazione senza consegna FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Rinumerazione dei task"
if ! out=$(run_sql supabase_admin supabase/tests/rls/25_lesson_tasks_renumber.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test della rinumerazione dei task FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Un gruppo attivo per corso"
if ! out=$(run_sql supabase_admin supabase/tests/rls/26_one_active_group_per_course.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del gruppo attivo per corso FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Secondo link per la lezione"
if ! out=$(run_sql supabase_admin supabase/tests/rls/27_student_extra_meeting_links.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del secondo link FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Tutorial consegna compiti"
if ! out=$(run_sql supabase_admin supabase/tests/rls/28_course_homework_tutorials.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del tutorial consegna compiti FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Punti degli studenti"
if ! out=$(run_sql supabase_admin supabase/tests/rls/29_student_points.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test dei punti FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Audit di sicurezza (M-04, M-05, B-04, M-08)"
if ! out=$(run_sql supabase_admin supabase/tests/rls/30_security_audit_2.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test dell'audit di sicurezza FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'

echo "▶ Materiale dei corsi per gli insegnanti"
if ! out=$(run_sql supabase_admin supabase/tests/rls/31_teacher_course_material.sql 2>&1); then
  echo "$out" | sed -nE 's/.*(NOTICE|WARNING|ERROR): *//p'
  echo "✗ Test del materiale per gli insegnanti FALLITI"
  exit 1
fi
echo "$out" | sed -n 's/.*NOTICE: *//p'
