#!/usr/bin/env bash
set -euo pipefail

PORT="${VITI_FLOW_SMOKE_PORT:-4174}"
BASE="http://127.0.0.1:${PORT}"
TMP="${RUNNER_TEMP:-/tmp}"
SERVER_LOG="$TMP/viti-flow-smoke.log"
CHROME_BIN="$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser || true)"
if [[ -z "$CHROME_BIN" ]]; then echo "No se encontró Chrome/Chromium."; exit 1; fi

VITI_FLOW_SMOKE_PORT="$PORT" python3 scripts/flow-smoke-server.py >"$SERVER_LOG" 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" >/dev/null 2>&1 || true' EXIT

fail_smoke(){
  local message="$1"
  echo "::error title=Browser Smoke::$message" >&2
  echo "ERROR Browser Smoke: $message" >&2
  echo "--- Últimas líneas del servidor E2E ---" >&2
  tail -n 80 "$SERVER_LOG" >&2 || true
  return 1
}

page_summary(){
  local file="$1"
  python3 - "$file" <<'PY'
import html, re, sys
text=open(sys.argv[1], encoding='utf-8', errors='ignore').read()
title=re.search(r'<title[^>]*>(.*?)</title>', text, re.I|re.S)
body=re.search(r'<body[^>]*>(.*?)</body>', text, re.I|re.S)
body_text=re.sub(r'<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>', ' ', body.group(1) if body else '', flags=re.I|re.S)
body_text=re.sub(r'<[^>]+>', ' ', body_text)
body_text=html.unescape(re.sub(r'\s+', ' ', body_text)).strip()
print(f"titulo={html.unescape(title.group(1)).strip() if title else 'sin-titulo'}; contenido={body_text[:260] or 'sin-contenido-visible'}")
PY
}

console_summary(){
  local file="$1"
  python3 - "$file" <<'PY'
import re, sys
text=open(sys.argv[1], encoding='utf-8', errors='ignore').read()
lines=[]
for raw in text.splitlines():
    line=re.sub(r'\s+', ' ', raw).strip()
    low=line.lower()
    if any(token in low for token in ('error','uncaught','failed','exception','referenceerror','typeerror')):
        lines.append(line)
print(' | '.join(lines[-4:])[:700] or 'sin-error-de-consola-capturado')
PY
}

for _ in $(seq 1 30); do
  if curl --fail --silent "$BASE/api/health" >/dev/null; then break; fi
  sleep 0.5
done
curl --fail --silent "$BASE/api/health" >/dev/null || fail_smoke "el servidor E2E no respondió en $BASE/api/health"

check_page(){
  local name="$1"; shift
  local url="$1"; shift
  local file="$TMP/viti-flow-${name}.html"
  local console="$TMP/viti-flow-${name}-chrome.log"
  echo "Comprobando $name → $url"
  CHROME_BIN="$CHROME_BIN" node scripts/browser-page-ready.mjs "$url" "$@" >"$file" 2>"$console" || fail_smoke "Chrome no pudo abrir $name ($url) | $(console_summary "$console")"
  if [[ "$name" == "nexora-responsive" ]]; then grep -F "Nexora MP3 actual browser download and decode OK:" "$console"; fi
  for text in "$@"; do
    if ! grep -Fq "$text" "$file"; then
      local summary chrome_summary
      summary="$(page_summary "$file")"
      chrome_summary="$(console_summary "$console")"
      echo "--- DOM final de $name ---" >&2
      tail -n 120 "$file" >&2 || true
      echo "--- Consola Chrome de $name ---" >&2
      tail -n 80 "$console" >&2 || true
      fail_smoke "$name no contiene: $text | $summary | consola=$chrome_summary"
    fi
  done
  if grep -Fq '<div id="q-app"></div>' "$file"; then fail_smoke "Vue no renderizó $name | $(page_summary "$file") | consola=$(console_summary "$console")"; fi
}

check_page sensaciones-landing "$BASE/viti" \
  "ARTE · CREATIVIDAD · PRODUCCIÓN" \
  "Galería multimedia" \
  "Proyectos y álbumes" \
  "Servicios profesionales" \
  "Conecta con nosotros"

NEXORA_RESPONSIVE_CHECK=1 check_page nexora-responsive "$BASE/sensaciones/studio" "Tu estudio en cifras" "Biblioteca multimedia" "Gestión anterior" "Espacio creativo"

check_page public-request "$BASE/solicitud" \
  "Crea tu cuenta en pocos pasos." \
  "Celular *" \
  "Mi celular también tiene WhatsApp" \
  "Mi negocio atiende desde otro WhatsApp"

check_page login "$BASE/login" \
  "Acceso a la plataforma" \
  "Bienvenido a Nexora Studio" \
  "Celular o usuario" \
  "Entrar a Nexora Studio" \
  "Crear cuenta gratis"

check_page admin-request "$BASE/solicitudes/501" \
  "Solicitud autenticada E2E" \
  "SOL-AUTH-E2E" \
  "Empresa Auth E2E" \
  "Necesidad" \
  "Aceptar trabajo"

check_page client-apps "$BASE/mi-aplicaciones" \
  "Mis sistemas" \
  "Electrofrío E2E" \
  "Aplicación lista para trabajar" \
  "Próximos sistemas"

echo "Flow E2E OK: portafolio Nexora, registro público, acceso, panel administrativo y cliente multiempresa renderizan con contexto explícito en Chrome headless."