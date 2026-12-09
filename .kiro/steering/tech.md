# Tecnología

- **Next.js 14+ (App Router) + TypeScript estricto + Tailwind.** Una sola app web: la "App Bomba" es web móvil para el hackathon (en producción sería Android).
- **Firebase:** Firestore para datos y tiempo real (bomba, cliente y portal se actualizan solos); Firebase Hosting o App Hosting para desplegar.
- **Pruebas:** Vitest para la lógica de dominio.
- **QR:** librería `qrcode`.

## Reglas
- Montos siempre en **centavos enteros**; nunca flotantes.
- Toda la lógica de estados de un cobro vive en el servidor (`lib/dominio/`), dentro de transacciones de Firestore.
- Los proveedores externos van detrás de interfaces en `lib/proveedores/`: `CodiProvider`, `NotificacionesProvider`, `FacturacionProvider`, `TarjetaProvider` (Tangem Pay, fase 2). En el hackathon solo existe la implementación `Simulado*` de cada uno.
- Webhooks de proveedores con firma HMAC verificada (aunque el proveedor sea simulado).
- PIN de despachador guardado con hash (bcrypt); nunca en texto plano.
- Celular guardado como hash + últimos 4 dígitos; el número completo solo en memoria mientras se envía el cobro y el ticket.
- Secretos solo en variables de entorno (`.env.local`, en `.gitignore`); incluir `.env.example` sin valores.
- Cada cambio de estado agrega un documento en la colección `eventos` (bitácora inmutable: solo se agrega, nunca se edita).

## Comandos
- `npm run dev`, `npm run test`, `npm run seed`, `npm run build`.
