# CargaKey — MVP de pago de gasolina con número de celular

> "CargaKey" es un nombre provisional. Documentación preparada el 9 de diciembre de 2026.

## Resumen en una línea

El despachador captura el **número de celular** del cliente en una terminal Android; el cliente recibe una **solicitud de cobro CoDi** en la app de su banco, la autoriza y el dinero llega **directo a la cuenta de la gasolinera** por SPEI. CargaKey nunca guarda el dinero.

## Por qué ahora

- La **Ley de Economía Digital para Pagos Digitales y Electrónicos** (DOF 4-nov-2026) permite a Hacienda fijar sectores donde el pago digital sea la única forma de pago.
- El **Acuerdo SHCP 177/2026** (DOF 27-nov-2026) ya designó la **venta de gasolina y diésel** y los **peajes**. Las reglas de transición de cada sector siguen pendientes.
- Hasta **48 %** de los clientes de gasolineras todavía paga en efectivo, y las tarjetas le cuestan a la estación **1.36 % (débito) y 1.83 % (crédito)** en promedio.

## Documentos

| # | Documento | Contenido |
|---|---|---|
| 1 | [Visión y problema](01-vision-y-problema.md) | Problema, usuarios, propuesta de valor, hipótesis |
| 2 | [PRD del MVP](02-prd-mvp.md) | Alcance, historias de usuario, criterios de aceptación, fuera de alcance |
| 3 | [Arquitectura técnica](03-arquitectura.md) | Componentes, flujos, modelo de datos, API, seguridad |
| 4 | [Regulación y cumplimiento](04-regulacion-y-cumplimiento.md) | Ley de Economía Digital, CoDi, Fintech, datos personales, CFDI |
| 5 | [Roadmap, métricas y modelo de negocio](05-roadmap-metricas-negocio.md) | Plan de 12 semanas, KPIs, precios, costos, riesgos |
| 6 | [Blockchain y smart contracts (opcional)](06-blockchain-fases-2-3.md) | Bitácora anclada, contratos de flotillas y lealtad en fases 2–3 |
| 7 | [Integración con Tangem (opcional)](07-integracion-tangem.md) | Tangem Pay como cuenta del cliente y tarjeta Tangem como llave NFC, fases 2–3 |
| 8 | `analisis-de-mercado.html` | Análisis de mercado interactivo (tamaño, competencia, calculadora de ingresos) |

## Decisiones clave del MVP

1. **Riel de pago: CoDi "cobro por notificación"** al número de celular, sobre SPEI. Sin tarjetas ni monedero en el MVP.
2. **Sin custodia de fondos** → no se requiere licencia de Institución de Fondos de Pago Electrónico (IFPE) para el MVP.
3. **Registro como "tercero desarrollador" CoDi ante Banxico** (o integración con un participante SPEI que ya ofrezca API CoDi).
4. **Monto capturado manualmente** en el MVP; la integración con el control volumétrico de la bomba queda para la fase 2.
5. **Bitácora de contingencias** desde el día 1, porque la ley exige que el efectivo sea excepción y no regla.

## Anexos

- [8. Formas de pago: por número y con TAG](08-formas-de-pago.md)
- [9. API de Tangem en CargaKey](09-api-tangem.md)
