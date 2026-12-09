# Requisitos — CargaCel MVP (hackathon)

Basado en `docs/02-prd-mvp.md`. Formato EARS. Los proveedores externos (CoDi, SPEI, PAC, SMS/WhatsApp, Tangem Pay) se simulan.

## R1. Sesión del despachador (PRD A1)
**Historia:** Como despachador, quiero entrar con mi PIN y elegir mi bomba para que mis cobros queden en mi turno.
1. CUANDO el despachador ingrese un PIN válido de 4 dígitos, EL SISTEMA DEBERÁ abrir un turno y mostrar la captura de cobro.
2. SI el PIN es incorrecto 3 veces seguidas, ENTONCES EL SISTEMA DEBERÁ bloquear ese despachador 5 minutos.
3. EL SISTEMA DEBERÁ permitir elegir la bomba activa (1 a N) y recordarla durante el turno.

## R2. Cobro por número de celular con CoDi (PRD A2–A4, HU-01, HU-02)
**Historia:** Como despachador, quiero cobrar con el número del cliente para no manejar efectivo.
1. CUANDO el despachador capture un monto > 0 y un celular de 10 dígitos, EL SISTEMA DEBERÁ mostrar el número formateado para confirmarlo con el cliente.
2. SI el monto supera el límite por cobro de la estación (por defecto $5,000), ENTONCES EL SISTEMA DEBERÁ rechazar la captura con un mensaje claro.
3. CUANDO el despachador confirme, EL SISTEMA DEBERÁ crear el cobro en estado ENVIADO con una referencia única y enviar la solicitud por `CodiProvider`.
4. CUANDO el cliente abra la solicitud, EL SISTEMA DEBERÁ mostrar el nombre comercial de la estación, el monto, la bomba y la referencia.
5. CUANDO el cliente autorice, EL SISTEMA DEBERÁ recibir el webhook firmado del proveedor, guardar la clave de rastreo SPEI y pasar el cobro a AUTORIZADO.
6. MIENTRAS un cobro esté ENVIADO, la App Bomba DEBERÁ mostrar el estado y los segundos transcurridos en tiempo real, sin recargar.
7. CUANDO el cliente rechace, EL SISTEMA DEBERÁ pasar el cobro a RECHAZADO y mostrarlo en la bomba.
8. SI pasan 120 s sin respuesta, ENTONCES EL SISTEMA DEBERÁ pasar el cobro a EXPIRADO.

## R3. QR alterno (PRD A5, HU-03)
1. CUANDO un cobro lleve 45 s en ENVIADO (10 s con `DEMO_MODE=true`), la App Bomba DEBERÁ mostrar el botón "Mostrar QR".
2. CUANDO el despachador lo toque, EL SISTEMA DEBERÁ generar un QR con el mismo monto y referencia, que abra `/pagar/[id]`, y marcar el canal como `qr`.

## R4. Ticket y factura (PRD A6, D1, HU-06)
1. CUANDO un cobro pase a AUTORIZADO, EL SISTEMA DEBERÁ enviar un ticket por `NotificacionesProvider` con un enlace a `/factura/[id]`. En el demo, además, ofrecer un enlace `wa.me` prellenado.
2. CUANDO el cliente capture RFC válido, régimen fiscal y código postal de 5 dígitos, EL SISTEMA DEBERÁ generar un CFDI simulado por `FacturacionProvider` en 3 pasos o menos.
3. EL SISTEMA DEBERÁ recordar los datos fiscales del celular para la siguiente factura.

## R5. Contingencias (PRD B1–B2, HU-05)
1. SI no hay conexión o un cobro falla 2 veces seguidas, ENTONCES la App Bomba DEBERÁ abrir el registro de contingencia (causa, medio usado: efectivo/tarjeta/cheque, monto).
2. MIENTRAS no haya conexión, la App Bomba DEBERÁ guardar las contingencias en el dispositivo (IndexedDB) y sincronizarlas al volver la conexión.
3. CADA contingencia DEBERÁ guardar fecha, hora, bomba, despachador, causa, medio y monto.

## R6. Portal de la estación (PRD C1–C3, HU-04)
1. EL portal DEBERÁ mostrar en tiempo real los cobros del turno: hora, bomba, celular enmascarado, canal, estado, monto, clave de rastreo.
2. EL portal DEBERÁ mostrar indicadores: cobrado, % de autorización, mediana de segundos de captura a autorización, número de contingencias.
3. CUANDO el gerente genere el corte de turno, EL SISTEMA DEBERÁ sumar autorizados por canal, rechazados/expirados y contingencias, y marcar los autorizados como CONCILIADOS.
4. EL portal DEBERÁ exportar los cobros a CSV.

## R7. Seguridad y bitácora (docs/03-arquitectura.md)
1. EL SISTEMA DEBERÁ guardar el celular como hash + últimos 4 dígitos.
2. EL SISTEMA DEBERÁ rechazar webhooks sin firma HMAC válida.
3. CADA cambio de estado de un cobro y cada contingencia DEBERÁ agregar un evento inmutable en `eventos`.

## R8. Tangem Pay — fase 2, solo demostración (docs/07-integracion-tangem.md)
1. DONDE la bandera `TANGEM_DEMO=true` esté activa, la App Bomba DEBERÁ ofrecer "Tangem Pay (fase 2)".
2. CUANDO el cliente confirme (o simule tocar su tarjeta Tangem como segundo factor), EL SISTEMA DEBERÁ autorizar el cobro por `TarjetaProvider` simulado con un código de autorización Visa, canal `tangem`.
3. EL SISTEMA NO DEBERÁ cobrar ni recibir USDC ni cripto; la estación recibe pesos (por adquirente, simulado).

## Fuera de alcance
CoDi/SPEI reales, PAC real, SMS reales, tarjeta tokenizada real, control volumétrico, flotillas, lealtad, blockchain (docs/06).
