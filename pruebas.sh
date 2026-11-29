#!/bin/bash
set -euo pipefail
URL="http://localhost:8085/api/"
echo "Host: $(hostname)"
echo "Fecha: $(date)"
mapfile -t replicas < <(docker compose ps --status running -q whoami)
if [ "${#replicas[@]}" -ne 3 ]; then
  echo "Se requieren tres réplicas activas: docker compose up -d --scale whoami=3"
  exit 1
fi
replica="${replicas[0]}"
fallos=0
probar() {
  local fase="$1" esperado="$2" respuesta host i
  local -a hosts=()
  echo "=== $fase ==="
  for i in {1..12}; do
    if respuesta=$(curl -fsS --max-time 10 "$URL") && host=$(printf '%s\n' "$respuesta" | grep '^Hostname:'); then
      echo "Petición $i: $host"
      hosts+=("$host")
    else
      echo "Petición $i: ERROR HTTP o respuesta sin hostname"
      fallos=$((fallos+1))
    fi
    sleep 0.5
  done
  local distintos
  distintos=$(printf '%s\n' "${hosts[@]}" | sed '/^$/d' | sort -u | wc -l)
  echo "Réplicas observadas: $distintos / $esperado"
  if [ "$distintos" -ne "$esperado" ]; then fallos=$((fallos+1)); fi
}
trap 'docker start "$replica" >/dev/null 2>&1 || true' EXIT
probar "Balanceo inicial" 3
docker stop "$replica"
sleep 6
probar "Continuidad tras fallo" 2
docker start "$replica"
sleep 6
probar "Recuperación" 3
trap - EXIT
if [ "$fallos" -ne 0 ]; then
  echo "Pruebas con incidencias: $fallos"; exit 1
fi
echo "Pruebas completadas sin incidencias observadas."
