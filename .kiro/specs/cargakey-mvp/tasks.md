# Tareas — CargaKey MVP (hackathon)

Orden pensado para tener un demo funcional lo antes posible. Marcar cada tarea al terminar.

- [x] 1. Base del proyecto
  - Next.js + TypeScript + Tailwind, Firebase (admin y web), Vitest, `.env.example`, reglas de Firestore (`eventos` solo inserción).
  - `scripts/seed.ts`: estación "Gasolinera Texcoco", bombas 1–4, despachador "Luis" con PIN 1234.
  - _Requisitos: R7_

- [x] 2. Dominio del cobro
  - `lib/dominio/cobro.ts` con la máquina de estados, límite por cobro y expiración; `lib/dominio/corte.ts`.
  - Pruebas unitarias de todas las transiciones.
  - _Requisitos: R2, R6.3_

- [x] 3. Proveedores simulados
  - Interfaces y `Simulado*` para CoDi, notificaciones, facturación y tarjeta; webhook CoDi con firma HMAC y prueba de firma inválida.
  - _Requisitos: R2.5, R4, R7.2, R8_

- [x] 4. API v1
  - Sesiones (PIN con bcrypt y bloqueo), cobros, QR, respuesta del cliente, webhook, contingencias (lote), corte, facturas. Cada cambio escribe en `eventos`.
  - _Requisitos: R1, R2, R3, R5, R6, R7_

- [x] 5. App Bomba `/bomba`
  - PIN → bomba → captura con confirmación del número → espera en tiempo real → QR a los 45 s (10 s en `DEMO_MODE`) → resultado → contingencia tras 2 fallos.
  - _Requisitos: R1, R2.1–2.8, R3, R5.1_

- [x] 6. Cliente `/pagar/[id]`, `/ticket/[id]`, `/factura/[id]`
  - Solicitud CoDi simulada (Autorizar/Rechazar), ticket con enlace `wa.me`, factura en ≤ 3 pasos con datos recordados.
  - _Requisitos: R2.4, R4_

- [x] 7. Portal `/estacion`
  - KPIs, tabla de cobros y contingencias en tiempo real, corte de turno (marca CONCILIADO), exportar CSV.
  - _Requisitos: R6_

- [x] 8. Contingencias offline
  - IndexedDB + sincronización al volver `online`; indicador "Sin conexión" en la bomba.
  - _Requisitos: R5.2_

- [x] 9. Tangem Pay (fase 2, demostración)
  - Botón "Tangem Pay (fase 2)" en la bomba con `TANGEM_DEMO=true`; en `/pagar/[id]` Confirmar o "Tocar tarjeta Tangem"; autorización Visa simulada, canal `tangem`. Sin cripto.
  - _Requisitos: R8_

- [-] 10. Despliegue y guion
  - Desplegar en Firebase Hosting/App Hosting; probar el guion del README con dos celulares reales; README con URL y pasos.
  - _Requisitos: todos_
  - Hecho: `apphosting.yaml`, `firebase.json` y guion en `README.md`, probado en un navegador. Falta: desplegar con la cuenta de Firebase y probar con dos celulares reales.
