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
    C[Cliente / navegador<br/>localhost:8085]
    H[Equipo anfitrión<br/>publica el puerto 8085]

    subgraph N[Nginx - contenedor balanceador]
        E["events {}<br/>Línea 1"]
        R["resolver 127.0.0.11<br/>Línea 4"]
        S["server / listen 80<br/>Líneas 6-7"]
        L["location /<br/>Línea 9"]
        B["set $backend http://whoami:80<br/>Línea 10"]
        P["proxy_pass $backend<br/>Línea 11"]
        H1["proxy_set_header Host $host<br/>Línea 13"]
        H2["proxy_set_header X-Real-IP $remote_addr<br/>Línea 14"]
        H3["proxy_set_header X-Forwarded-For<br/>Línea 15"]
    end

    subgraph D[Red Docker red-g3]
        DNS[DNS interno de Docker<br/>127.0.0.11]
        W1[whoami-1]
        W2[whoami-2]
        W3[whoami-3]
    end

    C --> H --> S --> L --> B --> P
    R -. resuelve whoami .-> DNS
    P --> H1 --> H2 --> H3 --> DNS
    DNS --> W1
    DNS --> W2
    DNS --> W3
    W1 -. respuesta .-> C
    W2 -. respuesta .-> C
    W3 -. respuesta .-> C
```

## Función de las líneas principales

| Código | Función |
|---|---|
| `resolver 127.0.0.11 valid=5s` | Usa el DNS interno de Docker y actualiza la resolución de `whoami`. |
| `set $backend http://whoami:80` | Define el servicio Docker de destino. |
| `proxy_pass $backend` | Reenvía la solicitud hacia una réplica disponible. |
| `proxy_set_header ...` | Conserva información del cliente original. Estas líneas no crean réplicas. |

## Escalamiento y validación

```bash
docker compose config
docker compose build nginx
docker compose up -d
docker compose up -d --scale whoami=3
docker compose ps
docker compose exec nginx nginx -t
docker compose exec nginx getent hosts whoami
curl http://localhost:8085
```

El puerto `8085` del equipo anfitrión se conecta con el puerto `80` de Nginx. El servicio `whoami` se comunica internamente mediante la red `red-g3`.

La imagen del balanceador se construye con [Dockerfile](./Dockerfile), que copia [nginx.conf](./nginx.conf), [index.html](./index.html), [styles.css](./styles.css) y [app.js](./app.js) dentro del contenedor. Por eso la aplicación puede ejecutarse en otro equipo sin depender de montajes locales.

## Interfaz de demostración

La interfaz visual está disponible en [http://localhost:8085](http://localhost:8085) cuando los contenedores están levantados. Incluye:

- botón para generar una solicitud individual;
- ráfaga de diez solicitudes para observar el balanceo;
- contador de solicitudes exitosas y fallidas;
- réplicas identificadas por hostname;
- gráfico de actividad y registro de las últimas respuestas.

La interfaz se sirve desde Nginx. Las peticiones del dashboard a `/api/` se reenvían a `whoami`, por lo que cada respuesta muestra qué réplica atendió la solicitud.
