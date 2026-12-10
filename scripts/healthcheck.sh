#!/usr/bin/env bash
# Health check da aplicação publicada.
# Uso: scripts/healthcheck.sh <url> [tentativas] [intervalo_s]
# Verifica: HTTP 200, tempo de resposta, conteúdo esperado e carregamento do bundle JS.
set -uo pipefail

URL="${1:?informe a URL}"
ATTEMPTS="${2:-3}"
INTERVAL="${3:-20}"
EXPECTED='<title>Songlesser</title>'
MAX_SECONDS=5

result="falha"
detail=""

for attempt in $(seq 1 "$ATTEMPTS"); do
  body=$(mktemp)
  read -r code time_total < <(curl -sS -L -o "$body" -w '%{http_code} %{time_total}' --max-time 20 "$URL" || echo "000 0")

  if [[ "$code" != "200" ]]; then
    detail="HTTP $code"
  elif ! grep -q "$EXPECTED" "$body"; then
    detail="conteúdo esperado não encontrado"
  else
    # o HTML só não basta: confere se o bundle principal da SPA também carrega
    asset=$(grep -oE 'src="[^"]+\.js"' "$body" | head -1 | sed -E 's/src="([^"]+)"/\1/')
    asset_url="${URL%/}/${asset#/songlesser/}"
    asset_code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$asset_url" || echo 000)
    if [[ -z "$asset" || "$asset_code" != "200" ]]; then
      detail="bundle JS indisponível (HTTP $asset_code)"
    elif awk "BEGIN {exit !($time_total > $MAX_SECONDS)}"; then
      detail="resposta lenta (${time_total}s)"
    else
      result="ok"
      detail="HTTP 200 em ${time_total}s, bundle OK"
    fi
  fi
  rm -f "$body"

  echo "Tentativa $attempt/$ATTEMPTS: $result — $detail"
  [[ "$result" == "ok" ]] && break
  [[ "$attempt" -lt "$ATTEMPTS" ]] && sleep "$INTERVAL"
done

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  {
    echo "status=$result"
    echo "detail=$detail"
    echo "attempts=$attempt"
  } >> "$GITHUB_OUTPUT"
fi

[[ "$result" == "ok" ]]
