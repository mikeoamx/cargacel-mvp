# CargaKey

Paga la gasolina con tu número de celular.

El despachador captura el monto y tu celular, tú autorizas desde tu banco y la bomba muestra "Autorizado". Sin efectivo y sin entregar tu tarjeta. Si se va el internet, la gasolinera registra la contingencia y se sincroniza después.

| Parte | Estado |
|---|---|
| Cobro, QR, ticket, contingencias sin conexión, corte de turno, portal en tiempo real | Funciona |
| Firma de la tarjeta Tangem (2º factor) | Verificación real; en el demo firma una tarjeta simulada |
| CoDi/SPEI, cargo Visa, factura (PAC) y SMS | Simulados, listos para cambiarse por un proveedor real |

## Empezar

Necesitas [Node.js](https://nodejs.org) 20.19 o más nuevo.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). **No necesitas configurar nada ni tener cuenta de Firebase para probar:** sin credenciales, la app usa datos en memoria con el demo cargado (se borran al reiniciar).

- Estación: Gasolinera Texcoco, bombas 1–4, límite por cobro $5,000
- Despachador: **Luis**, PIN **1234**
- Gerente (portal): **Juan**, PIN **1234**

Pruebas: `npm test`

## Guion del demo

1. `/bomba`: entra con Luis y 1234, bomba 2. Cobra $500 al 55 1234 5678 con **CoDi**. Toca "Abrir el celular del cliente" y **Autorizar**: la bomba cambia sola.
2. En el celular del cliente: **Ver ticket → Facturar**.
3. Cobra $300 y no respondas. A los 10 s aparece **Mostrar QR**.
4. Cobra $450 con **Tangem Pay**. El cliente toca **Tocar tarjeta Tangem**.
5. Activa **Simular sin conexión**, intenta cobrar dos veces y guarda la **contingencia**. Desactívalo: se envía sola.
6. Menú ☰ → **Portal de estación**: entra con Juan y 1234. **Generar corte de turno → Cerrar turno y conciliar**.

**Con dos celulares:** en la misma red Wi-Fi, abre la bomba con la IP de tu computadora (`http://192.168.x.x:3000/bomba`), no con `localhost`, o el QR no abrirá en el otro celular.

## Stack Tecnológico

- **Next.js 14+** con App Router
- **TypeScript** estricto
- **Tailwind CSS** para estilos
- **Firebase**: Firestore (base de datos); tiempo real por SSE
- **Vitest** para pruebas unitarias
- **bcrypt** para hashing de PINs
- **qrcode** para códigos QR alternos

## Estructura del Proyecto

```
app/
  bomba/              # App Bomba (despachador)
  pagar/[id]/         # Pantalla CoDi simulada (cliente)
  ticket/[id]/        # Ticket y enlace facturación
  factura/[id]/       # Captura datos fiscales
  estacion/           # Portal gerente
  api/v1/...          # API REST
lib/
  dominio/            # Lógica de negocio pura + pruebas
  proveedores/        # Interfaces simuladas: CoDi, SMS, PAC, Tangem
  servidor/           # Casos de uso: cobros, webhook, Tangem
  datos/              # Base en memoria y datos del demo
  firebase/           # Cliente Admin
scripts/
  seed.ts             # Datos iniciales
```

## Firebase (para que los datos se guarden)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com) y habilita Firestore.
2. Configuración del proyecto → Cuentas de servicio → Generar clave. Copia `.env.example` como `.env.local` y pega ahí los tres valores.
3. `npx firebase-tools deploy --only firestore:rules`
4. `npm run seed`

## Desplegar

Con Firebase App Hosting (requiere plan Blaze y el repo en GitHub):

1. `npx firebase-tools login`
2. `npx firebase-tools apphosting:secrets:set cargakey-codi-webhook` y lo mismo con `cargakey-celular-pepper`
3. `npx firebase-tools apphosting:backends:create`, eligiendo el repo
4. Corre `npm run seed` en tu computadora con las credenciales de Firebase en `.env.local`.

En Vercel: importa el repo y agrega `CODI_WEBHOOK_SECRET`, `CELULAR_PEPPER`, `DEMO_MODE=true`, `TANGEM_DEMO=true` y las tres variables `FIREBASE_*`.

**Antes de usarlo con datos reales:** `/estacion` todavía no pide contraseña (la spec no lo incluye). Cualquiera con la URL puede ver ventas y cerrar turnos.

## Tangem

Ver [docs/09-api-tangem.md](docs/09-api-tangem.md).

## Reglas Técnicas

- **Montos**: siempre en centavos enteros (nunca flotantes)
- **Celular**: guardado como hash + últimos 4 dígitos
- **PIN**: guardado con bcrypt (nunca texto plano)
- **Eventos**: bitácora inmutable (solo inserción, nunca edición)
- **Proveedores**: todos simulados para el hackathon (CoDi, SPEI, PAC, SMS, Tangem Pay)

## Documentación

Ver carpeta `docs/` para:
- Visión y problema
- PRD del MVP
- Arquitectura
- Regulación y cumplimiento
- Integración y API de Tangem
