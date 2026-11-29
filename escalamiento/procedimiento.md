
# Parte 3 – Escalamiento horizontal de contenedores

## 1. Objetivo

Implementar y comprobar el escalamiento horizontal del servicio Whoami mediante Docker Compose, aumentando la cantidad de instancias de una a tres y comparando el consumo de recursos antes y después del escalamiento.

## 2. Tecnologías utilizadas

- Docker Desktop.
- Docker Compose.
- Nginx.
- Traefik Whoami v1.11.
- PowerShell.
- Red interna red-g3.

## 3. Procedimiento

### 3.1. Ejecución inicial del servicio

Se inició la infraestructura con una sola instancia del servicio Whoami mediante los siguientes comandos:

```bash
docker compose up -d --scale whoami=1
docker compose ps
```

Se comprobó que los contenedores Nginx y Whoami se encontraban activos.

![Ejecución inicial](evidencias/01_instancia_inicial.png)

### 3.2. Verificación del funcionamiento

Se accedió al servicio desde el navegador utilizando la dirección:

http://localhost:8085/

El servicio Whoami mostró información del contenedor, incluyendo su hostname, dirección IP y datos de la solicitud HTTP.

![Funcionamiento web](evidencias/02_funcionamiento_web.png)

### 3.3. Consumo inicial de recursos

Se utilizó el siguiente comando para registrar el consumo de CPU y memoria RAM:

```bash
docker compose stats --no-stream
```

![Recursos antes del escalamiento](evidencias/03_recursos_antes.png)

### 3.4. Escalamiento horizontal

Se aumentó la cantidad de instancias del servicio Whoami de una a tres mediante el comando:

```bash
docker compose up -d --scale whoami=3
```

Posteriormente, se verificó el estado de los contenedores:

```bash
docker compose ps
```

Se comprobó que las tres instancias de Whoami y el balanceador Nginx se encontraban activos.

![Escalamiento horizontal](evidencias/04_escalamiento.png)

### 3.5. Consumo de recursos después del escalamiento

Se realizó una nueva medición mediante:

```bash
docker compose stats --no-stream
```

![Recursos después del escalamiento](evidencias/05_recursos_despues.png)

## 4. Comparación de resultados

### Consumo por contenedor

| Contenedor | RAM antes | RAM después | CPU antes | CPU después |
|---|---:|---:|---:|---:|
| Nginx | 5.363 MiB | 5.367 MiB | 0.00% | 0.00% |
| Whoami 1 | 3.281 MiB | 3.281 MiB | 0.00% | 0.00% |
| Whoami 2 | No aplica | 2.723 MiB | No aplica | 0.00% |
| Whoami 3 | No aplica | 1.750 MiB | No aplica | 0.00% |
| Total | 8.644 MiB | 13.121 MiB | 0.00% | 0.00% |

### Comparación general

| Característica | Antes | Después |
|---|---:|---:|
| Instancias de Whoami | 1 | 3 |
| Contenedores activos | 2 | 4 |
| Memoria RAM utilizada | 8.644 MiB | 13.121 MiB |
| Límite total de RAM | 192 MiB | 320 MiB |

El consumo de memoria RAM aumentó 4.477 MiB, lo que representa un incremento aproximado del 51.79%.

El consumo de CPU permaneció en 0.00% durante ambas mediciones puntuales. Estos resultados corresponden a mediciones sin carga significativa.

## 5. Verificación de solicitudes HTTP

Se realizaron 12 solicitudes HTTP utilizando PowerShell para comprobar que las tres instancias podían responder a través de Nginx.

```powershell
1..12 | ForEach-Object { curl.exe -s http://localhost:8085/ | Select-String "^Hostname:" }
```

![Distribución de solicitudes HTTP](evidencias/06_distribucion_http.png)

### Resultados obtenidos

| Instancia | Solicitudes atendidas |
|---|---:|
| Whoami 1 | 1 |
| Whoami 2 | 3 |
| Whoami 3 | 8 |
| Total | 12 |

Se obtuvieron respuestas de las tres instancias, comprobando que las nuevas réplicas podían atender solicitudes sin reiniciar Nginx. Sin embargo, la distribución observada no fue uniforme, por lo que esta prueba no confirma un comportamiento Round Robin estricto.

## 6. Conclusión

Se implementó satisfactoriamente el escalamiento horizontal del servicio Whoami mediante Docker Compose, aumentando la cantidad de instancias de una a tres sin modificar los archivos de configuración.

Los resultados permitieron comprobar que es posible incorporar nuevas réplicas con un bajo consumo adicional de memoria en las condiciones observadas.

El escalamiento horizontal permite ampliar la capacidad potencial de atención de solicitudes mediante múltiples instancias de un mismo servicio. No se realizaron pruebas de rendimiento bajo carga.
