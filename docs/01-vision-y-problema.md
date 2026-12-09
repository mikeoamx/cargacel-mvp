# 1. Visión y problema

## Visión

Que pagar gasolina sea tan simple como **decir tu número de celular**, y que la gasolinera cumpla la nueva ley **sin comprar más terminales ni pagar comisiones de tarjeta**.

## Contexto

- Existen **14,325 estaciones** con permiso vigente y en operación (PetroIntelligence, mayo 2026); 8,925 con marca Pemex y 5,400 repartidas en 392 marcas privadas.
- Se venden alrededor de **113 millones de litros diarios** de combustible al público (AMPES).
- Precio promedio al 8-dic-2026: regular **$23.70**, premium **$28.59**, diésel **$26.99** por litro.
- Hasta **48 %** de los clientes paga en efectivo (Rocío Robles, Daily Energy, oct-2026). En general, 73.5 % de la población paga en efectivo compras de más de $500 (ENIF 2024).
- El Acuerdo SHCP 177/2026 designó la venta de gasolina y diésel como actividad donde el pago digital podrá ser obligatorio. Las reglas sectoriales con plazos aún no se publican.

## Problemas por usuario

### Cliente (automovilista)
| Problema | Evidencia |
|---|---|
| Miedo a la clonación de la tarjeta, que sale de su vista | La terminal punto de venta es el canal con más reclamaciones por fraude con tarjeta (Condusef) |
| No tener tarjeta física o no traerla | 85 % paga en efectivo compras de hasta $500 (ENIF 2024) |
| Facturar es tedioso (ticket, portal, datos) | Cadenas como Hidrosina y G500 ofrecen portal, WhatsApp y app solo para facturar |

### Gasolinera
| Problema | Evidencia |
|---|---|
| Debe migrar del efectivo al pago digital por la nueva ley | Acuerdo SHCP 177/2026 |
| Comisiones de tarjeta presionan su margen | Débito 1.36 %, crédito 1.83 % promedio; agregadores hasta 3.5 % (Banxico, jul-2026). El sector reporta costos de 3–4 % |
| Manejo de efectivo: robos, faltantes, traslado de valores | Señalado por Onexpo como costo operativo |
| Conciliar pagos por bomba, turno y despachador | Proceso manual en muchas estaciones |
| Fallas de conectividad o terminal | La ley permite efectivo solo en contingencias no recurrentes (arts. 15–16) |

### Despachador
- Necesita cobrar rápido, sin ir y venir con la terminal, y cuadrar su corte al final del turno.

## Propuesta de valor

| Para | CargaCel ofrece |
|---|---|
| Cliente | Pagar con su número de celular desde la app de su banco, sin entregar tarjeta; factura en 2 toques |
| Gasolinera | Cumplir la ley con un celular Android; menos comisión que tarjeta; dinero directo a su cuenta; conciliación automática y bitácora de contingencias |
| Despachador | Cobro en segundos desde la bomba y corte de turno automático |

## Hipótesis a validar con el MVP

| # | Hipótesis | Métrica de éxito |
|---|---|---|
| H1 | Los clientes aceptan pagar con una solicitud CoDi en su app bancaria | ≥ 70 % de solicitudes autorizadas |
| H2 | El cobro es suficientemente rápido para la bomba | Mediana ≤ 45 s desde captura hasta confirmación |
| H3 | Las gasolineras pagan por la solución | ≥ 3 de 5 estaciones piloto firman al terminar el piloto |
| H4 | Una parte relevante del efectivo se mueve a CargaCel | ≥ 10 % de las ventas de la estación piloto en el mes 3 |
| H5 | Los clientes sin CoDi activado lo activan o usan el QR alterno | ≤ 25 % de fallback a efectivo/tarjeta |
