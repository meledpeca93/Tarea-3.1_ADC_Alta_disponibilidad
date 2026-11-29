
# Alta disponibilidad con Docker, Nginx y Whoami

## Componentes

- **Nginx:** proxy inverso y balanceador.
- **Whoami:** servicio preparado para escalarse a varias réplicas.
- **Docker DNS:** resuelve `whoami` hacia las réplicas disponibles.
- **Red `red-g3`:** comunicación interna entre Nginx y Whoami.
- **Dockerfile:** construye la imagen de Nginx con la interfaz y su configuración incluidas.

## Flujo del balanceador

```mermaid
flowchart LR
    C[Cliente / navegador]
    H[Equipo anfitrión<br/>localhost:8085]

    subgraph D[Red Docker red-g3]
        N[Nginx - puerto 80]
        DNS[DNS interno de Docker<br/>127.0.0.11]
        W1[whoami-1]
        W2[whoami-2]
        W3[whoami-3]
    end

    C <--> H
    H <--> N
    N -. Resolución de whoami .-> DNS
    DNS -. Direcciones IP .-> N
    N <--> W1
    N <--> W2
    N <--> W3
```

## Función de las líneas principales

| Código | Función |
|---|---|
| `resolver 127.0.0.11 valid=5s` | Usa el DNS interno de Docker con una validez de resolución de cinco segundos. |
| `set $backend http://whoami:80` | Define el servicio Docker de destino. |
| `proxy_pass $backend` | Reenvía la solicitud hacia el servicio de destino. |
| `proxy_set_header ...` | Conserva información del cliente original. Estas líneas no crean réplicas. |

## Escalamiento y validación

```bash
docker compose config
docker compose build nginx
docker compose up -d --scale whoami=1
docker compose ps
docker stats --no-stream
docker compose up -d --scale whoami=3
docker compose ps
docker stats --no-stream
docker compose exec nginx nginx -t
docker compose exec nginx getent hosts whoami
curl http://localhost:8085/api/
```

El puerto `8085` del equipo anfitrión se conecta con el puerto `80` de Nginx. El servicio `whoami` se comunica internamente mediante la red `red-g3`.

La imagen del balanceador se construye con [Dockerfile](./Dockerfile), que copia [nginx.conf](./nginx.conf), [index.html](./index.html), [styles.css](./styles.css) y [app.js](./app.js) dentro del contenedor. Por eso la aplicación puede ejecutarse en otro equipo sin depender de montajes locales.

## Límites de recursos

| Contenedor | CPU | Memoria RAM |
|---|---:|---:|
| Nginx | 0.50 | 128 MiB |
| Whoami (por réplica) | 0.25 | 64 MiB |

## Comparación del consumo de recursos

Resultados obtenidos durante las pruebas locales del 29 de noviembre de 2026.

| Recurso | Una réplica | Tres réplicas |
|---|---:|---:|
| Contenedores activos | 2 | 4 |
| Memoria RAM de Nginx | 5.17 MiB | 5.21 MiB |
| Memoria RAM de Whoami | 1.92 MiB | 8.82 MiB |
| Memoria RAM total | 7.09 MiB | 14.03 MiB |
| CPU observada por contenedor | 0.00% | 0.00% |

El escalamiento aumentó el consumo de memoria RAM debido a la incorporación de nuevas réplicas.

Los valores corresponden a mediciones puntuales en reposo y no representan una prueba de rendimiento bajo carga.

## Balanceo de carga

Se realizaron múltiples solicitudes al servicio mediante Nginx. Las respuestas permitieron identificar tres réplicas diferentes mediante el campo `Hostname`.

El DNS interno de Docker permite resolver las direcciones de las réplicas disponibles. Se comprobó la distribución de solicitudes, aunque no se garantiza un orden rotativo estricto.

## Interfaz de demostración

La interfaz visual está disponible en [http://localhost:8085](http://localhost:8085) cuando los contenedores están levantados. Incluye:

- Botón para generar una solicitud individual.
- Ráfaga de diez solicitudes para observar el balanceo.
- Contador de solicitudes exitosas y fallidas.
- Réplicas identificadas por hostname.
- Gráfico de actividad y registro de las últimas respuestas.

La interfaz se sirve desde Nginx. Las peticiones del dashboard a `/api/` se reenvían a `whoami`, por lo que cada respuesta muestra qué réplica atendió la solicitud.

## Pruebas de continuidad

Con tres réplicas activas, ejecutar:

```bash
bash pruebas.sh
```

El script puede ejecutarse desde un entorno Bash compatible con Docker.

La prueba automatizada realiza doce solicitudes en cada una de las siguientes fases:

| Fase | Réplicas observadas | Solicitudes exitosas | Fallos |
|---|---:|---:|---:|
| Balanceo inicial | 3 de 3 | 12 | 0 |
| Continuidad tras fallo | 2 de 2 | 12 | 0 |
| Recuperación | 3 de 3 | 12 | 0 |
| **Total** | **3 → 2 → 3** | **36** | **0** |

Se comprobó que las réplicas restantes continuaron respondiendo después de detener una de ellas y esperar seis segundos.

Posteriormente, se reinició la réplica detenida y se verificó su reincorporación al balanceo.

## Evidencias

Las evidencias se encuentran en la carpeta `evidencias`.

| Evidencia | Descripción |
|---|---|
| Evidencia 1 | Prueba grupal anterior. |
| Evidencia 2 | Prueba grupal anterior. |
| Evidencia 3 | Escalamiento horizontal. |
| Evidencia 4 | Balanceo de carga. |
| Evidencia 5 | Tolerancia a fallos. |
| Evidencia 6 | Recuperación del servicio. |
| Evidencia 7 | Consumo de recursos con tres réplicas. |
| Evidencia 8 | Resultados de las pruebas automatizadas. |

Las evidencias 3 a 8 corresponden a las pruebas locales realizadas con la versión corregida del proyecto.

## Limitaciones

- Nginx sigue siendo un punto único de fallo.
- La prueba automatizada espera seis segundos después de detener o reiniciar una réplica para permitir la actualización de la resolución DNS.
- No se garantiza la ausencia de interrupciones durante ese intervalo.
- Las mediciones de recursos corresponden a un momento específico y pueden variar según el equipo y la carga de trabajo.

## Detener el proyecto

```bash
docker compose down
```

## Conclusión

Las pruebas demostraron el escalamiento horizontal, la distribución de solicitudes entre réplicas, la tolerancia al fallo de una instancia de Whoami y su posterior recuperación.

Se completaron 36 solicitudes automatizadas sin incidencias observadas durante las fases evaluadas.

---

Arquitectura de Computadoras — Grupo 3
