# 9. API de Tangem en CargaKey

> Complementa el [doc 07](07-integracion-tangem.md). Código: `lib/proveedores/tangem.ts`, `lib/servidor/tangem.ts`, `app/api/v1/tangem/`.

## Qué es real y qué es simulado

Tangem **no publica una API de cobro para comercios**: Tangem Pay es una tarjeta Visa del cliente y la estación la cobra con su adquirente, como cualquier otra. Lo que sí se puede integrar es la **firma de la tarjeta**, y eso es lo que hace esta API.

| Parte | Estado |
|---|---|
| Reto único por cobro, verificación de la firma, tarjeta ligada al celular | **Real** |
| Firma desde la app Tangem por WalletConnect | **Real**; falta el Project ID y probarla con una tarjeta |
| Firma desde una app nativa con Tangem SDK (NFC) | El servidor ya la acepta; falta la app nativa (fase 3) |
| Cargo a la tarjeta Visa | **Simulado** (`SimuladoTarjeta`) hasta contratar un adquirente |

Un sitio web no puede leer la tarjeta Tangem por NFC: el SDK es solo para Android, iOS y JVM. Por eso desde el navegador se usa WalletConnect. Nunca se mueve cripto: la firma solo prueba que la tarjeta está presente.

## Activarla

En `.env.local`:

```
TANGEM_DEMO=true
WALLETCONNECT_PROJECT_ID=<de https://dashboard.reown.com>
```

Con `DEMO_MODE=true` también aparece "Tocar tarjeta Tangem (demostración)", que firma con una llave del navegador y no necesita tarjeta.

## Endpoints

### 1. `POST /api/v1/tangem/retos`

`{ "cobroId": "..." }` → `201`

```json
{ "retoId": "...", "mensaje": "CargaKey: autoriza tu pago\n...", "hash": "<SHA-256 en hex>", "expiraEn": "..." }
```

El mensaje incluye estación, bomba, monto y referencia. Vence en 2 minutos y sirve una sola vez.

### 2. `POST /api/v1/tangem/autorizaciones`

| `firma` | Qué se firma |
|---|---|
| sin `firma` | Confirmación simple, sin tarjeta |
| `{ "metodo": "walletconnect", "direccion", "firma" }` | `mensaje`, con `personal_sign` |
| `{ "metodo": "sdk", "curva": "secp256k1" \| "ed25519", "llavePublica", "firma" }` | `hash`, con el Tangem SDK |

Cuerpo: `{ "cobroId", "retoId", "firma" }` → `200` con el cobro `AUTORIZADO`.

| Error | Motivo |
|---|---|
| 401 | La firma no es válida |
| 403 | La tarjeta no es la ligada a ese celular, o `TANGEM_DEMO` está apagado |
| 409 | El cobro ya terminó o expiró, o el reto ya se usó o venció |
| 502 | Falló el cargo; se puede reintentar |

### Desde una app React Native (fase 3)

```ts
import RNTangemSdk from 'tangem-sdk-react-native'

const reto = await post('/api/v1/tangem/retos', { cobroId })
const card = await RNTangemSdk.scanCard()
const wallet = card.wallets.find((w) => w.curve === 'secp256k1')
const { signatures } = await RNTangemSdk.sign({
    cardId: card.cardId, walletPublicKey: wallet.publicKey, hashes: [reto.hash],
})
await post('/api/v1/tangem/autorizaciones', {
    cobroId, retoId: reto.retoId,
    firma: { metodo: 'sdk', curva: 'secp256k1', llavePublica: wallet.publicKey, firma: signatures[0] },
})
```

Sin probar: se escribió leyendo el código público del SDK.

## Seguridad

- La primera tarjeta real que firma para un celular queda ligada a él (`mediosPago`); otra tarjeta se rechaza.
- La tarjeta es un 2º factor **opcional**: "Confirmar pago" sigue disponible. Antes de cobrar de verdad conviene exigirla a partir de cierto monto.
- El cobro se aparta antes de cargar la tarjeta, así que dos toques seguidos no cobran dos veces.

## Para cobrar de verdad

Implementar `TarjetaProvider` (`lib/proveedores/tarjeta.ts`) con el adquirente que se contrate. Lo demás no cambia.
