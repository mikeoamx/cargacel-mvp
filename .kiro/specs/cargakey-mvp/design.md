# Diseño — CargaKey MVP (hackathon)

Ver `docs/03-arquitectura.md` para la arquitectura de producción. Aquí se adapta al hackathon: una app Next.js + Firestore, proveedores simulados.

## Vistas
| Ruta | Usuario | Contenido |
|---|---|---|
| `/bomba` | Despachador | PIN → bomba → captura (monto, celular) → espera (segundos, QR a los 45 s) → Autorizado / Rechazado / Expirado → contingencia |
| `/pagar/[id]` | Cliente | Solicitud CoDi simulada: estación, monto, bomba, referencia; Autorizar / Rechazar. Si canal `tangem`: Confirmar o "Tocar tarjeta Tangem" |
| `/ticket/[id]` | Cliente | Ticket y botón Facturar |
| `/factura/[id]` | Cliente | RFC, régimen, CP → "CFDI enviado" |
| `/estacion` | Gerente | KPIs, cobros, contingencias, corte, CSV |

Para el demo: abrir `/bomba` en un celular y `/pagar/[id]` en otro (por QR o enlace); ambos escuchan el mismo documento de Firestore.

## Máquina de estados del cobro
`CREADO → ENVIADO → AUTORIZADO → CONCILIADO`; `ENVIADO → RECHAZADO | EXPIRADO`. El canal puede cambiar de `notificacion` a `qr` mientras está ENVIADO. Implementada como funciones puras en `lib/dominio/cobro.ts` (`transicion(cobro, evento) → cobro | error`) con pruebas de cada transición válida e inválida.

## Datos (Firestore)
- `estaciones/{id}`: nombreComercial, limiteCobroCentavos, clabe (simulada), codiValidada.
- `estaciones/{id}/bombas/{n}`: activa.
- `estaciones/{id}/despachadores/{id}`: nombre, pinHash, intentos, bloqueadoHasta.
- `estaciones/{id}/turnos/{id}`: despachadorId, inicio, fin.
- `cobros/{id}`: estacionId, bombaId, despachadorId, turnoId, montoCentavos, celularHash, celularUltimos4, canal (notificacion|qr|tangem), estado, referencia, claveRastreo, creadoEn, autorizadoEn, facturado.
- `contingencias/{id}`: estacionId, bombaId, despachadorId, causa, medio, montoCentavos, ocurridaEn, sincronizadaEn.
- `clientesFiscales/{celularHash}`: rfc, regimen, cp.
- `eventos/{id}`: entidad, entidadId, tipo, payload, creadoEn (solo inserción; reglas de Firestore impiden update/delete).

## API (route handlers, subconjunto de docs/03)
| Método | Ruta | Uso |
|---|---|---|
| POST | `/api/v1/sesiones` | Login con PIN |
| POST | `/api/v1/cobros` | Crear cobro (CoDi o tangem) |
| GET | `/api/v1/cobros/[id]` | Estado |
| POST | `/api/v1/cobros/[id]/qr` | Canal QR + URL |
| POST | `/api/v1/cobros/[id]/respuesta` | Acción del cliente en el simulador: autorizar/rechazar → llama al proveedor simulado |
| POST | `/api/v1/webhooks/codi` | Confirmación firmada (HMAC con `CODI_WEBHOOK_SECRET`) |
| POST | `/api/v1/contingencias` | Registrar (acepta lotes para sincronizar offline) |
| GET | `/api/v1/turnos/[id]/corte` | Corte y conciliación |
| POST | `/api/v1/facturas` | CFDI simulado |

## Proveedores (`lib/proveedores/`)
```ts
interface CodiProvider { crearCobro(c): Promise<{ referencia: string }>; }
interface NotificacionesProvider { enviarTicket(celular: string, texto: string, url: string): Promise<void>; }
interface FacturacionProvider { timbrar(datos): Promise<{ uuid: string }>; }
interface TarjetaProvider { cobrarToken(c): Promise<{ autorizacion: string }>; } // Tangem Pay, fase 2
```
`SimuladoCodi.crearCobro` no llama a nada externo; cuando el cliente responde en `/pagar/[id]`, el servidor genera un webhook firmado hacia `/api/v1/webhooks/codi`, igual que lo haría un proveedor real.

## Tiempo real y offline
- Bomba, cliente y portal escuchan `GET /api/v1/cobros/[id]/eventos` y `/api/v1/estaciones/[id]/eventos` (SSE). El servidor usa `onSnapshot` y manda solo los campos públicos: si el navegador leyera Firestore directo, quedarían expuestos los hashes de PIN y celular.
- Contingencias offline en IndexedDB; un `useEffect` escucha `online` y envía el lote.

## Diseño visual
Seguir `demo/index.html`: cobalto #1240e0, Space Grotesk + Inter, botones de 48 px, mobile-first. Etiqueta "Simulado" visible donde aplique.

## Pruebas
- Unitarias de `lib/dominio`: transiciones, límite de monto, expiración, intentos de PIN, corte (sumas por canal).
- Verificación HMAC del webhook (firma válida e inválida).
