# Producto: CargaCel

CargaCel permite cobrar gasolina en México con el **número de celular** del cliente. El despachador captura monto y celular; el cliente recibe una **solicitud de cobro CoDi** en la app de su banco, la autoriza y el dinero llega **directo a la cuenta de la gasolinera por SPEI**. CargaCel nunca guarda dinero.

Contexto: la Ley de Economía Digital para Pagos Digitales y Electrónicos (DOF 4-nov-2026) y el Acuerdo SHCP 177/2026 permiten exigir pago digital en gasolineras. El efectivo solo se acepta en contingencias no recurrentes, por eso la bitácora de contingencias es parte central del producto.

## Usuarios
- **Despachador:** cobra desde la bomba con "CargaCel Bomba".
- **Cliente:** autoriza en la app de su banco (CoDi); no instala nada. Recibe ticket y enlace para facturar.
- **Gerente de estación:** ve ventas, corte de turno, conciliación y contingencias en "CargaCel Estación".

## Fuentes de verdad
- `docs/01-vision-y-problema.md`, `docs/02-prd-mvp.md`, `docs/03-arquitectura.md`, `docs/04-regulacion-y-cumplimiento.md`.
- `docs/07-integracion-tangem.md`: Tangem Pay es **fase 2** (tarjeta tokenizada por Visa; la estación recibe pesos). Nunca cobrar USDC directo.
- `demo/index.html`: referencia visual y de flujo (todo simulado).

## Reglas de producto
- Español de México en toda la interfaz.
- El número de celular se muestra enmascarado (`55 •••• 5678`) en pantallas y reportes.
- En este hackathon el proveedor CoDi, SPEI, PAC, SMS y Tangem Pay están **simulados** detrás de interfaces; la UI lo indica con la etiqueta "Simulado".
