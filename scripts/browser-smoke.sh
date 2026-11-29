#!/usr/bin/env bash
set -euo pipefail

PORT="${VITI_SMOKE_PORT:-4173}"
BASE_URL="http://127.0.0.1:${PORT}"
DOM_FILE="${RUNNER_TEMP:-/tmp}/viti-browser-smoke.html"
HTTP_LOG="${RUNNER_TEMP:-/tmp}/viti-browser-smoke-http.log"

CHROME_BIN="$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser || true)"
if [[ -z "$CHROME_BIN" ]]; then
  echo "No se encontró Chrome/Chromium en el runner."
  exit 1
fi

python3 -m http.server "$PORT" --bind 127.0.0.1 --directory dist/spa >"$HTTP_LOG" 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" >/dev/null 2>&1 || true' EXIT

for _ in $(seq 1 30); do
  if curl --fail --silent "$BASE_URL/" >/dev/null; then
    break
  fi
  sleep 0.5
done

curl --fail --silent --show-error "$BASE_URL/" >/dev/null

"$CHROME_BIN" \
  --headless=new \
  --no-sandbox \
  --disable-gpu \
  --disable-dev-shm-usage \
  --virtual-time-budget=7000 \
  --dump-dom "$BASE_URL/" >"$DOM_FILE"

# La ruta raíz es el portafolio público de Nexora desde la integración.
# Se comprueba contenido real renderizado, sin iniciar sesión ni enviar datos.
for text in "Nexora Studio" "ARTE · CREATIVIDAD · PRODUCCIÓN" "Galería multimedia" "Fotografías" "Videos" "Galería fotográfica" "Proyectos y álbumes" "Servicios profesionales" "Comunidad creativa" "Conecta con nosotros"; do
  if ! grep -Fq "$text" "$DOM_FILE"; then
    echo "::error title=Browser Smoke::Falta contenido de portada: $text" >&2
    python3 - "$DOM_FILE" <<'PY'
import re,sys,html
s=open(sys.argv[1],encoding='utf-8',errors='replace').read()
s=re.sub(r'<(script|style)\b[^>]*>.*?</\1>', ' ', s, flags=re.I|re.S)
print(html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)))[:1000])
PY
    tail -n 30 "$HTTP_LOG" >&2 || true
    exit 1
  fi
done
if grep -Fq '<div id="q-app"></div>' "$DOM_FILE"; then
  echo "La aplicación no llegó a renderizar contenido dentro de #q-app."
  exit 1
fi
echo "Smoke E2E OK: Nexora compiló y renderizó su portada pública en Chrome."
