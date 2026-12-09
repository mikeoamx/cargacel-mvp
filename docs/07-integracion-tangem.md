# 7. Integración con Tangem (wallet y Tangem Pay)

> Propuesta para fases 2–3. El MVP sigue siendo CoDi; Tangem se agrega como **cuenta del cliente** para quienes guardan su dinero en dólares digitales (stablecoins). Información de Tangem consultada el 9 de diciembre de 2026; confirmar antes de implementar.

## Qué es Tangem

| Producto | Qué hace | Relevancia para CargaCel |
|---|---|---|
| **Tangem Wallet** | Billetera de hardware de autocustodia en forma de tarjeta NFC; firma transacciones al acercarla al celular. | Llave física del cliente o chofer: identificación y autorización con un toque en la terminal del despachador. |
| **Tangem Pay** | Cuenta de pago regulada dentro de la app Tangem, operada por Paera LLC, con tarjetas Visa virtuales o plásticas en USD respaldadas por saldo USDC/USDT. Funciona con Google Pay y Apple Pay. | Medio de pago: **el comercio recibe moneda local por Visa, no cripto**. |
| **Tangem SDK** | SDK abierto para Android/iOS/JVM que permite a apps de terceros leer tarjetas Tangem y firmar datos. | Se integra en la app "CargaCel Bomba". |

Datos clave verificados en tangem.com:

- Tangem Pay está disponible en EE. UU. y en "países seleccionados" de Latinoamérica; la elegibilidad se confirma en la app con KYC. La página en inglés menciona recargas en pesos por **SPEI con comisión de MX$10 + 1 %**.
- La tarjeta está en dólares: una compra en pesos paga el **tipo de cambio Visa + 1.5 %** de comisión cambiaria.
- Límites: 100 compras al día y 1,000 al mes por tarjeta.
- Tangem no publica una API de cobro para comercios; la integración de pagos es **por la red Visa**.

## Rol de Tangem en la propuesta

- **El cliente administra su cuenta en Tangem:** recibe dólares digitales, recarga desde su banco por SPEI y consulta su saldo en la app Tangem.
- **CargaCel sigue siendo el sistema de cobro de la gasolinera:** bomba, monto, corte, factura y contingencias.
- **La gasolinera sigue recibiendo pesos** en su cuenta, a través del adquirente de tarjetas.
- **CargaCel no custodia dinero ni cripto.**

## Flujo: pagar gasolina con el número de celular usando Tangem Pay

**Registro (una sola vez)**
1. El cliente entra al enlace de registro de CargaCel (WhatsApp o web) y verifica su celular con un código.
2. Agrega su tarjeta Tangem Pay; el adquirente la guarda como **token de red Visa**. CargaCel nunca ve el número completo de la tarjeta.
3. Elige "Tangem Pay" como medio preferido para ese celular.
4. Opcional: en la estación, toca su tarjeta Tangem Wallet en la terminal; la app firma un reto y CargaCel liga la llave pública con su celular.

**En la bomba**
1. El despachador captura monto y celular, igual que en el MVP.
2. CargaCel ve que ese celular prefiere Tangem Pay y envía la notificación "Autoriza $500 en Gasolinera X".
3. El cliente confirma en el enlace, o toca su tarjeta Tangem en la terminal como segundo factor.
4. CargaCel cobra el token por el adquirente → Visa → Tangem Pay descuenta USDC del saldo del cliente.
5. La estación recibe pesos; la terminal muestra AUTORIZADO y se emite ticket y factura como en el MVP.

**Sin registro previo:** si la estación tiene cobro sin contacto (terminal o Tap to Pay en Android), el cliente paga acercando su celular con Tangem Pay en Google Pay o Apple Pay; CargaCel registra el cobro como pago con tarjeta.

```mermaid
sequenceDiagram
    participant D as Despachador (CargaCel Bomba)
    participant API as CargaCel API
    participant C as Cliente (celular / tarjeta Tangem)
    participant ADQ as Adquirente de tarjetas
    participant TP as Tangem Pay (Visa, saldo USDC)
    participant E as Cuenta de la gasolinera
    D->>API: POST /cobros {bomba, monto, celular}
    API->>API: Medio preferido del celular = Tangem Pay
    API->>C: "Autoriza $500 en Gasolinera X"
    C->>API: Confirma (enlace o toque NFC de la tarjeta Tangem)
    API->>ADQ: Cobro con token Visa guardado
    ADQ->>TP: Autorización Visa
    TP-->>ADQ: Aprobada (descuenta USDC)
    ADQ-->>API: Aprobada
    API-->>D: AUTORIZADO
    ADQ->>E: Liquidación en pesos
```

## La tarjeta Tangem como llave NFC

Con el Tangem SDK en la app del despachador:

- **Identificar sin dictar el celular:** el cliente toca su tarjeta; la app lee la llave pública y CargaCel encuentra su celular y su medio de pago.
- **Autorizar con un toque:** la tarjeta firma un reto único por cobro (monto + bomba + hora); sirve como segundo factor.
- **Flotillas:** cada chofer recibe una tarjeta Tangem ligada al vehículo; al tocarla, CargaCel aplica las reglas de la empresa (monto diario, combustible) antes de cobrar.
- **Blockchain (doc 6):** la firma de la tarjeta queda en la bitácora anclada y la llave pública sirve como identidad para puntos de lealtad no transferibles.

## Cambios a la arquitectura

| Componente | Cambio |
|---|---|
| Servicio de cobros | Nuevo módulo "medios de pago" con dos adaptadores: CoDi (MVP) y tarjeta tokenizada (adquirente). Tangem Pay usa el de tarjeta. |
| Base de datos | Tabla `medios_pago_cliente` (celular hasheado, tipo, token del adquirente, llave pública Tangem opcional, preferido). |
| CargaCel Bomba | Tangem SDK Android para leer la tarjeta y firmar retos por NFC. |
| Portal de la estación | Reportes por medio de pago; en conciliación se separan los abonos del adquirente de los de SPEI. |
| Seguridad | La tokenización la hace el adquirente (PCI-DSS de alcance mínimo); se guardan solo llaves públicas Tangem, nunca llaves privadas. |

## Costos comparados

| Medio | Costo para el cliente | Costo para la estación | Qué recibe la estación |
|---|---|---|---|
| CoDi (MVP) | Normalmente $0 | 0.6 % CargaCel + costo del proveedor SPEI | Pesos por SPEI, al momento |
| Tangem Pay por tarjeta | Tipo de cambio Visa + 1.5 % por compra en pesos; MX$10 + 1 % si recarga desde su banco | Tasa de descuento de tarjeta (promedio en gasolineras 1.36 %–1.83 %; puede ser mayor por ser tarjeta emitida en EE. UU.) + cuota CargaCel | Pesos por el adquirente |
| USDC directo a una wallet de la estación | Gas de la red | Conversión a pesos en un exchange | Cripto, no pesos: **descartado** |

**Lectura:** para alguien que gana en pesos, Tangem Pay cuesta aproximadamente 2.5 % más que CoDi. El valor está en un **nicho**: quienes ya tienen dólares digitales (cobran en USD, reciben remesas en stablecoins, viajeros y transportistas fronterizos, usuarios cripto) y flotillas que quieran la llave NFC.

## Por qué no cobrar USDC directo

- La estación recibiría cripto en lugar de pesos y tendría que convertirla con un exchange.
- Abre preguntas antilavado, fiscales y contables, y no está claro que cuente como pago digital válido para la nueva ley.
- Por eso el diseño solo usa Tangem Pay por la red Visa, donde la estación recibe pesos.

## Riesgos y dependencias

| Riesgo | Mitigación |
|---|---|
| Tangem Pay no disponible para todos los residentes en México | Confirmar elegibilidad en la app antes del piloto; ofrecerlo como opción, no como requisito |
| Costo cambiario para el cliente | Comunicarlo claro; dirigirlo a quienes ya tienen saldo en dólares |
| Tasa de descuento alta por tarjeta extranjera | Cotizar con el adquirente; trasladar el costo solo si la ley y la marca lo permiten |
| Tangem cambia términos, países o límites | Integración por Visa estándar: cualquier otra tarjeta funciona igual |
| Pérdida de la tarjeta Tangem usada como llave | Bloqueo desde el portal y alta de una tarjeta nueva; nunca es el único factor |

## Alcance por fase

| Fase | Entregable | Esfuerzo estimado |
|---|---|---|
| MVP | Nada técnico; en las entrevistas se pregunta si el cliente tiene dólares digitales o usa Tangem | 0 |
| Fase 2 | Tangem Pay como tarjeta tokenizada ligada al celular; piloto en 1–2 estaciones fronterizas o turísticas | 1–2 semanas sobre el módulo de tarjeta tokenizada |
| Fase 3 | Tangem SDK en CargaCel Bomba: toque NFC para identificar, autorizar y operar flotillas; identidad on-chain del doc 6 | 2–3 semanas |

## Criterios para activarlo

- Al menos 5 % de los clientes entrevistados en estaciones piloto tiene saldo en stablecoins o usa Tangem, **o**
- Una flotilla pide autorización por tarjeta física NFC para sus choferes.
