# 2. PRD del MVP

## Objetivo

Validar en **3–5 estaciones piloto durante 4 semanas** que el cobro por número de celular (CoDi) es rápido, confiable y preferido frente al efectivo, y que la gasolinera está dispuesta a pagar por él.

## Usuarios del MVP

| Rol | Herramienta |
|---|---|
| Despachador | App Android "CargaKey Bomba" (celular o terminal Android de mano) |
| Gerente / dueño de estación | Portal web "CargaKey Estación" |
| Cliente | App de su banco con CoDi (no instala nada) + ticket por SMS/WhatsApp |
| Operación CargaKey | Panel interno (alta de estaciones, soporte) |

## Alcance (dentro del MVP)

### A. Cobro en bomba
- **A1.** El despachador inicia sesión con PIN y elige su bomba.
- **A2.** Captura **monto** (pesos) y **número de celular** del cliente (10 dígitos, con confirmación visual).
- **A3.** El sistema envía una **solicitud de cobro CoDi por notificación** al celular.
- **A4.** La pantalla muestra el estado en tiempo real: *Enviado → Autorizado / Rechazado / Expirado*.
- **A5.** Si el cliente no tiene CoDi o no llega la notificación, el despachador muestra un **QR CoDi** con el monto (alterno).
- **A6.** Al autorizarse, se envía un **ticket digital** por SMS o WhatsApp con un enlace para facturar.

### B. Contingencias
- **B1.** Si no hay conexión o el cobro falla 2 veces, el despachador registra una **contingencia** (causa, bomba, monto, medio usado: efectivo/cheque/tarjeta).
- **B2.** El gerente ve un reporte mensual de contingencias (frecuencia, causa, monto) como evidencia de cumplimiento.

### C. Portal de la estación
- **C1.** Ventas en tiempo real por bomba, despachador y turno.
- **C2.** **Corte de turno** automático (cobros autorizados, rechazados, contingencias).
- **C3.** Conciliación: cada cobro con su referencia SPEI/CoDi; exportación a CSV/Excel.
- **C4.** Alta y baja de despachadores y bombas.

### D. Facturación
- **D1.** El cliente abre el enlace del ticket, captura RFC, régimen y código postal (se recuerdan para la siguiente vez) y recibe su CFDI 4.0 por correo, timbrado mediante un PAC.

## Historias de usuario y criterios de aceptación

| ID | Historia | Criterios de aceptación |
|---|---|---|
| HU-01 | Como despachador, quiero cobrar con el número del cliente para no manejar efectivo | Dado un monto y un número válido, el cliente recibe la notificación en < 10 s; la app muestra "Autorizado" al confirmar SPEI |
| HU-02 | Como cliente, quiero autorizar el pago desde la app de mi banco para no entregar mi tarjeta | La solicitud muestra el nombre comercial de la estación, el monto y la referencia |
| HU-03 | Como despachador, quiero un plan B si el cliente no recibe la notificación | Tras 45 s sin respuesta aparece "Mostrar QR"; el QR contiene el mismo monto y referencia |
| HU-04 | Como gerente, quiero ver mi corte por turno | El corte cuadra al 100 % con las confirmaciones del banco del día |
| HU-05 | Como gerente, quiero documentar contingencias | Cada contingencia guarda fecha, hora, bomba, despachador, causa y medio de pago usado |
| HU-06 | Como cliente, quiero facturar sin buscar el ticket | El enlace del SMS/WhatsApp genera el CFDI en ≤ 3 pasos |
| HU-07 | Como dueño, quiero que el dinero llegue a mi cuenta | Los cobros se abonan a la CLABE de la estación validada en CoDi; CargaKey no recibe fondos |

## Requisitos no funcionales

| Tema | Requisito |
|---|---|
| Rendimiento | Mediana ≤ 45 s de captura a confirmación; API ≤ 300 ms p95 |
| Disponibilidad | 99.5 % en horario de operación durante el piloto |
| Seguridad | TLS 1.2+, cifrado en reposo, número de celular enmascarado en pantallas y reportes |
| Datos personales | Aviso de privacidad visible en ticket; retención mínima del número de celular |
| Offline | La app Bomba guarda contingencias sin conexión y las sincroniza después |
| Idioma | Español (México) |

## Fuera del alcance del MVP

- Pago con tarjeta guardada (requiere PCI-DSS) → fase 2.
- Monedero o saldo prepagado (requeriría licencia IFPE) → solo si el negocio lo justifica.
- Integración con control volumétrico y bloqueo/desbloqueo de bomba → fase 2.
- Flotillas (límites por vehículo, crédito) → fase 2.
- Programa de lealtad → fase 3.
- Casetas de peaje → fuera de alcance.
