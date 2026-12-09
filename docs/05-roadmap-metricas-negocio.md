# 5. Roadmap, métricas y modelo de negocio

## Plan de 12 semanas

| Semanas | Fase | Entregables |
|---|---|---|
| 1–2 | Descubrimiento y acuerdos | Entrevistas con 10 gasolineros y 30 clientes; elección de proveedor CoDi; carta de intención de 3–5 estaciones piloto; opinión legal |
| 3–6 | Construcción | App Bomba (cobro, QR alterno, contingencias offline); API de cobros + webhooks; portal (ventas, corte, conciliación); ticket SMS/WhatsApp |
| 7–8 | Certificación y pruebas | Pruebas en sandbox y producción con montos pequeños; certificación CoDi si aplica; facturación con PAC; capacitación de despachadores |
| 9–12 | Piloto | 3–5 estaciones, 4 semanas; material en bomba ("Paga con tu celular"); medición semanal de KPIs; decisión de continuar, ajustar o detener |

### Fases posteriores
- **Fase 2 (meses 4–6):** integración con control volumétrico, pago con tarjeta tokenizada, módulo de flotillas (límites por vehículo, una factura mensual). Opcional: bitácora anclada en blockchain ([doc 6](06-blockchain-fases-2-3.md)) y pago con Tangem Pay como tarjeta tokenizada ligada al celular ([doc 7](07-integracion-tangem.md)).
- **Fase 3 (meses 7–12):** lealtad y promociones, expansión a 100–300 estaciones, API para grupos gasolineros. Opcional: smart contracts de flotillas y puntos de lealtad on-chain ([doc 6](06-blockchain-fases-2-3.md)); tarjeta Tangem como llave NFC para clientes y choferes ([doc 7](07-integracion-tangem.md)).

## KPIs del piloto

| KPI | Meta |
|---|---|
| Tasa de autorización de cobros CoDi | ≥ 70 % |
| Mediana de tiempo captura → confirmación | ≤ 45 s |
| Uso del QR alterno | ≤ 20 % de cobros |
| Fallback a efectivo o tarjeta | ≤ 25 % de intentos |
| Participación de CargaCel en ventas de la estación (mes 3) | ≥ 10 % |
| Contingencias por estación por semana | Bajando semana a semana |
| Facturas emitidas por CargaCel / facturas solicitadas | ≥ 90 % sin intervención manual |
| Estaciones que firman al final del piloto | ≥ 3 de 5 |

## Modelo de negocio

| Fuente de ingreso | Precio propuesto (a validar) |
|---|---|
| Comisión por cobro | **0.6 %** del monto (vs. 1.36 % débito y 1.83 % crédito promedio en gasolineras) |
| Plan mínimo por estación | $990 MXN/mes, acreditable contra comisiones |
| Flotillas (fase 2) | $49 MXN por vehículo al mes |

### Supuestos de unidad (a validar)

| Supuesto | Valor | Fuente / nota |
|---|---|---|
| Litros por estación al día | ~7,900 | 113 M litros/día ÷ 14,325 estaciones |
| Precio promedio ponderado | ~$25 / litro | Regular $23.70, premium $28.59, diésel $26.99 (8-dic-2026) |
| Ventas por estación | ~$197,000 / día (~$5.9 M / mes) | Cálculo |
| Ticket promedio | $500 | Supuesto; validar en piloto |
| Ingreso por cobro | $3.00 | 0.6 % × $500 |
| Costo variable por cobro | $0.50–$2.00 | SPEI/CoDi del proveedor + SMS/WhatsApp; **riesgo principal**, cotizar con 2–3 proveedores |
| Ingreso por estación con 15 % de participación | ~$5,300 / mes | $5.9 M × 15 % × 0.6 % |

**Ahorro para la estación:** cada $1 M mensual que pase de tarjeta (≈1.6 %) a CargaCel (0.6 %) ahorra ≈ $10,000 al mes, además del costo de manejar efectivo.

## Presupuesto estimado del MVP (orden de magnitud)

| Concepto | Estimación |
|---|---|
| Equipo 3 meses: 1 producto/negocio, 1 móvil, 1 backend, 0.5 QA/soporte | Principal costo; depende de salarios o agencia |
| Infraestructura en la nube (piloto) | Bajo: decenas de dólares al mes |
| Terminales Android para piloto (2–4 por estación) | Celulares Android de gama baja o terminales de mano |
| Legal (Fintech, datos personales, contratos) | Despacho externo |
| Proveedor CoDi, PAC, SMS/WhatsApp | Por transacción |

## Riesgos y mitigación

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| Pocos clientes con CoDi activado (CoDi tuvo 4.4 M operaciones en 2025) | Alta | Alto | QR alterno, guía de activación en bomba, fase 2 con tarjeta tokenizada |
| Costo por transacción del proveedor SPEI se come el margen | Media | Alto | Cotizar varios proveedores; mínimo por cobro; negociar volumen |
| Las reglas sectoriales exigen algo distinto (p. ej., terminal certificada) | Media | Alto | Seguir el DOF; arquitectura modular para agregar rieles |
| Bancos o Mercado Pago lanzan una solución similar | Media | Medio | Enfocarse en la gasolinera: corte, contingencias, facturación, flotillas |
| Mala conectividad en estaciones rurales | Media | Medio | Modo offline para contingencias; empezar por zonas urbanas |
| Resistencia de despachadores (propinas, costumbre) | Media | Medio | Campo opcional de propina digital; capacitación; incentivos |
