#!/bin/bash

URL="http://localhost:8085"

echo "=========================================="
echo " EVIDENCIA DE ENTORNO (Requisito Grupo 3)"
echo "=========================================="
echo "Host: $(hostname)"
echo "Fecha: $(date)"
echo ""

echo "=========================================="
echo " 1. PRUEBA DE BALANCEO INICIAL (3 RÉPLICAS)"
echo "=========================================="
for i in {1..6}; do
    echo -n "Petición $i -> "
    curl -s $URL | grep "Hostname:"
    sleep 0.5
done
echo ""

# Detecta automáticamente la primera réplica activa de whoami
REPLICA_1=$(docker ps --filter "name=whoami" --format "{{.Names}}" | head -n 1)

if [ -z "$REPLICA_1" ]; then
    echo "Error: No se encontraron contenedores de whoami activos."
    exit 1
fi

echo "=========================================="
echo " 2. SIMULACIÓN DE FALLO (Deteniendo $REPLICA_1)"
echo "=========================================="
docker stop $REPLICA_1
echo "Esperando 3 segundos para que Nginx actualice..."
sleep 3
echo ""

echo "=========================================="
echo " 3. PRUEBA DE ALTA DISPONIBILIDAD (2 RÉPLICAS ACTIVAS)"
echo "=========================================="
for i in {1..6}; do
    echo -n "Petición $i -> "
    curl -s $URL | grep "Hostname:"
    sleep 0.5
done
echo ""

echo "=========================================="
echo " 4. RECUPERACIÓN DE RÉPLICA ($REPLICA_1)"
echo "=========================================="
docker start $REPLICA_1
echo "Esperando 3 segundos para reincorporación..."
sleep 3
echo ""

echo "=========================================="
echo " 5. VERIFICACIÓN FINAL (3 RÉPLICAS ACTIVAS)"
echo "=========================================="
for i in {1..6}; do
    echo -n "Petición $i -> "
    curl -s $URL | grep "Hostname:"
    sleep 0.5
done
echo ""
echo "Pruebas de alta disponibilidad finalizadas con éxito."