# 3. Arquitectura técnica

## Componentes

```mermaid
flowchart LR
  subgraph Estacion[Gasolinera]
    A[App Bomba\nAndroid]
    P[Portal Estación\nweb]
  end
  subgraph Nube[CargaKey - nube]
    G[API Gateway]
    C[Servicio de Cobros]
    N[Servicio de Notificaciones\nSMS / WhatsApp]
    F[Servicio de Facturación]
    R[Reportes y Conciliación]
    DB[(PostgreSQL)]
    Q[(Cola de eventos\nRedis / SQS)]
  end
  subgraph Terceros
    K[Proveedor CoDi\nparticipante SPEI o integración certificada]
    B[Banco del cliente\napp con CoDi]
    S[Banco de la estación]
    PAC[PAC - timbrado CFDI]
  end
  A --> G
  P --> G
  G --> C --> DB
  C --> K
  K --> B
  B -- SPEI --> S
  K -- webhook confirmación --> C
  C --> Q --> N
  Q --> R --> DB
  F --> PAC
  G --> F
```

## Flujo principal: cobro por número de celular

```mermaid
sequenceDiagram
  participant D as Despachador (App Bomba)
  participant API as CargaKey API
  participant K as Proveedor CoDi
  participant BC as App banco cliente
  participant BE as Banco estación
  D->>API: POST /cobros {bomba, monto, celular}
  API->>K: Crear mensaje de cobro CoDi (notificación)
  K->>BC: Notificación push "Gasolinera X te cobra $500"
  BC->>BC: Cliente autoriza con su contraseña/biometría
  BC->>BE: Transferencia SPEI
  K-->>API: Webhook: cobro liquidado (referencia SPEI)
  API-->>D: Estado AUTORIZADO (WebSocket)
  API->>BC: Ticket por SMS/WhatsApp con enlace de factura
```

**Flujo alterno (QR):** si en 45 s no hay respuesta, la App Bomba pide `POST /cobros/{id}/qr` y muestra un QR CoDi con el mismo monto y referencia.

**Flujo de contingencia:** tras 2 fallos o sin conexión, la App Bomba registra `POST /contingencias` (en cola local si está offline).

## Estados del cobro

```mermaid
stateDiagram-v2
  [*] --> CREADO
  CREADO --> ENVIADO
  ENVIADO --> AUTORIZADO
  ENVIADO --> RECHAZADO
  ENVIADO --> EXPIRADO
  EXPIRADO --> ENVIADO_QR
  ENVIADO_QR --> AUTORIZADO
  AUTORIZADO --> CONCILIADO
  RECHAZADO --> [*]
  CONCILIADO --> [*]
```

## Modelo de datos (mínimo)

| Tabla | Campos clave |
|---|---|
| `estacion` | id, razon_social, rfc, permiso_cne, nombre_comercial, clabe_cobro, codi_validada (bool) |
| `bomba` | id, estacion_id, numero, activa |
| `despachador` | id, estacion_id, nombre, pin_hash, activo |
| `turno` | id, estacion_id, despachador_id, inicio, fin |
| `cobro` | id, estacion_id, bomba_id, despachador_id, turno_id, monto, celular_hash, celular_ultimos4, canal (notificacion/qr), estado, referencia_codi, clave_rastreo_spei, creado_en, autorizado_en |
| `contingencia` | id, estacion_id, bomba_id, despachador_id, causa, medio_pago, monto, ocurrida_en, sincronizada_en |
| `factura` | id, cobro_id, rfc_receptor, uuid_cfdi, estado, xml_url, pdf_url |
| `evento` | id, entidad, entidad_id, tipo, payload, creado_en (bitácora inmutable) |

## API (v1)

| Método | Ruta | Uso |
|---|---|---|
| POST | `/v1/sesiones` | Login de despachador con PIN |
| POST | `/v1/cobros` | Crear cobro por notificación |
| GET | `/v1/cobros/{id}` | Consultar estado |
| POST | `/v1/cobros/{id}/qr` | Generar QR CoDi alterno |
| POST | `/v1/webhooks/codi` | Confirmaciones del proveedor CoDi (firma verificada) |
| POST | `/v1/contingencias` | Registrar contingencia |
| GET | `/v1/turnos/{id}/corte` | Corte de turno |
| GET | `/v1/reportes/ventas` | Ventas por rango, bomba, despachador |
| POST | `/v1/facturas` | Solicitar CFDI desde el enlace del ticket |

## Stack sugerido

| Capa | Tecnología | Por qué |
|---|---|---|
| App Bomba | Kotlin (Android nativo) o Flutter | Corre en terminales Android de mano y celulares baratos; buen soporte offline |
| Portal | Next.js + TypeScript | Rápido de construir; mismo lenguaje que el backend |
| Backend | Node.js (NestJS) o Python (FastAPI) | Equipo pequeño; buen soporte de webhooks y colas |
| Base de datos | PostgreSQL administrado | Transacciones y reportes |
| Tiempo real | WebSocket (Socket.IO) o SSE | Estado del cobro en la bomba |
| Colas | Redis Streams o SQS | Notificaciones, conciliación, reintentos |
| Infra | AWS, GCP o Azure (región México si está disponible) | Baja latencia y residencia de datos |
| Observabilidad | OpenTelemetry + Grafana/Datadog | Medir tiempo de autorización y fallas |

## Seguridad

- **El dinero no pasa por CargaKey**: el cobro se abona a la CLABE de la estación.
- Webhooks firmados (HMAC) y lista de IPs permitidas del proveedor CoDi.
- Número de celular guardado como hash + últimos 4 dígitos; el número completo solo vive el tiempo necesario para enviar el cobro y el ticket.
- PIN por despachador; sesiones atadas a dispositivo registrado.
- Bitácora inmutable de eventos para auditoría y para demostrar contingencias.
- Límite de monto por cobro configurable por estación para evitar errores de captura.
