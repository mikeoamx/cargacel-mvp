# 4. Regulación y cumplimiento

> Esto no es asesoría legal. Validar con un despacho especializado en Fintech y energía antes del piloto.

## Marco aplicable

| Norma | Qué dice | Impacto en CargaKey |
|---|---|---|
| **Ley de Economía Digital para Pagos Digitales y Electrónicos** (DOF 4-nov-2026, vigente desde 5-nov-2026) | Art. 13: Hacienda fija sectores donde el pago digital puede ser la única forma de pago. Art. 14: las autoridades del sector emiten reglas y plazos de transición gradual. Arts. 15–16: en contingencias se permite efectivo o cheque, pero no de forma permanente o recurrente. | Es el motor de la demanda. La bitácora de contingencias ayuda a la estación a demostrar que el efectivo fue excepcional. |
| **Acuerdo SHCP 177/2026** (DOF 27-nov-2026) | Designa la venta al público de gasolinas y diésel y el cobro de peajes. Las reglas sectoriales deben salir en 15 días hábiles. | Mercado objetivo confirmado. **Pendiente:** fecha de obligatoriedad y requisitos técnicos. Revisar el DOF a diario. |
| **Reglas de CoDi / SPEI (Banxico, Circular 14/2017)** | Un tercero puede desarrollar aplicaciones para generar mensajes de cobro CoDi, registrándolas y certificándolas ante Banxico. El cobro se abona a una cuenta en un participante SPEI inscrito en CoDi. | Ruta principal del MVP: registro como tercero desarrollador **o** integración con un participante SPEI que ya ofrezca API CoDi (más rápido). Cada estación valida su cuenta en CoDi. |
| **Ley Fintech** (Ley para Regular las Instituciones de Tecnología Financiera) | Guardar o mover dinero de clientes como monedero requiere autorización de **IFPE** ante la CNBV; capital mínimo de 500,000 UDI (operación simple). | El MVP **no custodia fondos**, por lo que no requiere IFPE. Un monedero prepagado en el futuro sí la requeriría, o una alianza con una IFPE existente. |
| **Ley Federal de Protección de Datos Personales en Posesión de los Particulares** | El número de celular y los datos fiscales son datos personales: aviso de privacidad, finalidad, consentimiento y derechos ARCO. | Aviso de privacidad en ticket y portal; minimizar y enmascarar el número; contratos de encargado con proveedores. |
| **CFDI 4.0 (SAT)** | Facturación electrónica mediante un PAC autorizado. | Integrar un PAC; la estación es el emisor y CargaKey actúa como proveedor tecnológico. |
| **Controles volumétricos (SAT, Anexos 30 y 31 de la RMF)** | Las estaciones reportan volumen y ventas con controles volumétricos. | Fase 2: integrar con el control volumétrico para leer el monto despachado y facturar con los datos correctos. |
| **PCI-DSS** | Requisito de la industria de tarjetas si se procesan o guardan datos de tarjeta. | No aplica al MVP (solo CoDi). Aplicará si se agrega tarjeta guardada; usar un proveedor tokenizador certificado. |

## Checklist antes del piloto

- [ ] Opinión legal sobre la Ley de Economía Digital y las reglas sectoriales publicadas.
- [ ] Contrato con el proveedor CoDi (participante SPEI) **o** inicio del registro y certificación como tercero desarrollador ante Banxico.
- [ ] Validación de la CLABE de cada estación piloto en CoDi.
- [ ] Aviso de privacidad y términos de servicio (cliente y estación).
- [ ] Contrato con PAC para CFDI.
- [ ] Contrato de servicio con cada estación: CargaKey como proveedor tecnológico, sin custodia de fondos.
- [ ] Política de contingencias alineada con los arts. 15–16 de la ley.

## Preguntas abiertas

1. ¿Qué autoridad emitirá las reglas del sector de hidrocarburos y qué medios de pago reconocerá explícitamente?
2. ¿Las reglas exigirán un tiempo máximo de cobro o un registro formal de contingencias?
3. ¿Habrá incentivos o tope de comisiones para pagos digitales en gasolineras? El sector menciona que se prometió una reducción de comisiones que no se ha concretado.
4. Si se activa el módulo blockchain (fases 2–3): ¿los puntos de lealtad on-chain sin valor monetario quedan fuera de la definición de activo virtual de la Ley Fintech y de la Circular 4/2019 de Banxico? ¿Basta con hashes seudónimos para cumplir con la ley de protección de datos?
5. Si se integra Tangem Pay (doc 7): ¿qué tasa de descuento aplica el adquirente a una tarjeta Visa prepagada emitida en EE. UU.? ¿Cobrar con token guardado ligado al celular requiere algo más que PCI-DSS por medio del proveedor? ¿Aceptar USDC directo (opción descartada) generaría obligaciones antilavado o fiscales para la estación?
