HI

# DIAGRAMA DEL BALANCEADOR DE CARGA
flowchart LR
    C[Cliente / navegador<br/>localhost:8080]
    H[Equipo anfitrión<br/>publica el puerto 8080]
    
    subgraph N[Nginx - contenedor balanceador]
        E["events {}<br/>Línea 1"]
        R["resolver 127.0.0.11<br/>Línea 4"]
        S["server listen 80<br/>Líneas 6-7"]
        L["location /<br/>Línea 9"]
        B["set $backend<br/>Línea 10"]
        P["proxy_pass $backend<br/>Línea 11"]
        H1["proxy_set_header Host<br/>Línea 13"]
        H2["proxy_set_header X-Real-IP<br/>Línea 14"]
        H3["proxy_set_header X-Forwarded-For<br/>Línea 15"]
    end

    subgraph D[Red Docker red-g3]
        DNS[DNS interno de Docker<br/>127.0.0.11]
        W1[whoami-1]
        W2[whoami-2]
        W3[whoami-3]
    end

    C --> H
    H --> S
    S --> L
    L --> B
    R -.resuelve whoami.-> DNS
    B --> P
    P --> H1
    H1 --> H2
    H2 --> H3
    H3 --> DNS
    DNS --> W1
    DNS --> W2
    DNS --> W3
    W1 -.respuesta.-> C
    W2 -.respuesta.-> C
    W3 -.respuesta.-> C
