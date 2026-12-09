# 6. Blockchain y smart contracts (fases 2–3, opcional)

> Módulo opcional. **No forma parte del MVP.** Se activa solo si el piloto confirma la demanda (ver "Criterios para activarlo").

## Principios

1. **El dinero no pasa por blockchain.** Todos los pagos siguen siendo en pesos por CoDi/SPEI, directo a la cuenta de la gasolinera.
2. **Sin tokens con valor monetario** ni saldos convertibles a dinero, para no operar activos virtuales ni fondos de pago electrónico.
3. **Sin datos personales en la cadena.** Solo se guardan hashes (huellas digitales) e identificadores seudónimos; los datos reales viven en PostgreSQL y se pueden borrar.
4. **Contratos compartidos, no uno por persona.** Cada usuario es un identificador dentro de un contrato común. Si una empresa de flotillas lo requiere, puede tener su propio contrato creado por una *factory*.
5. **Invisible para el cliente.** El cliente no necesita wallet, criptomonedas ni llaves; CargaKey firma las transacciones como operador con llaves en un KMS/HSM.

## Identidad de cada usuario en la cadena

| Usuario | Identificador on-chain | Qué se registra |
|---|---|---|
| Cliente | `keccak256(sal_secreta, celular)` | Puntos de lealtad (fase 3) |
| Gasolinera | `estacionId` (número de permiso CRE/CNE) | Raíces de bitácora, reglas aceptadas |
| Despachador | `keccak256(sal, despachadorId)` | Solo dentro de los hashes de la bitácora |
| Empresa de flotillas | `empresaId` + contrato propio opcional | Reglas por vehículo y cierres mensuales |

Si el cliente usa una tarjeta Tangem Wallet, su identificador puede ser la llave pública de esa tarjeta en lugar del hash del celular, y los puntos se asignan a esa dirección ([doc 7](07-integracion-tangem.md)).

La sal secreta se guarda fuera de la cadena. Si un usuario pide borrar sus datos, se borran la sal y el registro en PostgreSQL; el hash que queda en la cadena ya no se puede ligar a la persona.

## Caso 1 — Bitácora a prueba de alteraciones (fase 2)

**Problema:** la ley acepta efectivo solo por contingencia. La gasolinera necesita probar que las fallas fueron reales y que los cortes no se modificaron después.

**Cómo funciona:**
1. Cada cobro, corte de turno y contingencia se guarda como evento en PostgreSQL (como en el MVP).
2. Cada hora, el backend arma un **árbol de Merkle** con los eventos de cada estación y calcula su raíz.
3. El contrato `BitacoraAnclaje` guarda la raíz con la fecha y la estación.
4. Ante una auditoría, CargaKey entrega el evento y su prueba de Merkle; cualquiera puede verificar contra la cadena que el evento existía a esa hora y no cambió.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BitacoraAnclaje {
    address public operador;
    // estacionId => periodo (hora en Unix) => raíz de Merkle
    mapping(bytes32 => mapping(uint64 => bytes32)) public raices;

    event Anclado(bytes32 indexed estacionId, uint64 indexed periodo, bytes32 raiz);

    constructor() { operador = msg.sender; }

    function anclar(bytes32 estacionId, uint64 periodo, bytes32 raiz) external {
        require(msg.sender == operador, "solo operador");
        require(raices[estacionId][periodo] == bytes32(0), "periodo ya anclado");
        raices[estacionId][periodo] = raiz;
        emit Anclado(estacionId, periodo, raiz);
    }
}
```

Para ahorrar costo se puede anclar una sola raíz por hora para todas las estaciones (árbol de árboles).

## Caso 2 — Contratos de flotillas (fase 3)

**Problema:** empresas con flotillas y grupos gasolineros no comparten un sistema; cada mes concilian consumos a mano y discuten diferencias.

**Cómo funciona:**
- Contrato `FlotillaReglas` (uno compartido, o uno por empresa creado por `FlotillaFactory`).
- La empresa registra reglas por vehículo: monto máximo por día, combustible permitido, estaciones o zonas autorizadas.
- Antes de enviar el cobro CoDi, el backend revisa las reglas (lectura gratuita del contrato). El pago sigue siendo CoDi/SPEI o domiciliado a la cuenta de la empresa.
- Al cierre de mes se ancla un hash del estado de cuenta; empresa y gasolinera firman la misma versión.

| Ventaja | Límite |
|---|---|
| Reglas y cierres que ninguna de las partes puede cambiar sola | Las mismas reglas funcionan en PostgreSQL si solo hay una empresa y una red |
| Auditoría compartida entre empresa, estación y CargaKey | Solo vale la pena con varios grupos gasolineros que no confían entre sí |

## Caso 3 — Puntos de lealtad (fase 3)

- Contrato `PuntosCargaKey`: saldo de puntos por `clienteId` seudónimo.
- Puntos **no transferibles** entre usuarios, **sin canje por dinero**, solo por productos o descuentos en estaciones participantes.
- Permite una red de lealtad entre marcas independientes sin que una sola cadena controle el registro.

## Red recomendada

| Opción | Pros | Contras | Uso sugerido |
|---|---|---|---|
| LACChain (red público-permisionada impulsada por el BID) | Enfoque regional, nodos identificados, sin criptomoneda volátil | Menor ecosistema de herramientas | Bitácora y flotillas |
| Capa 2 pública de Ethereum (Polygon, Base, Arbitrum) | Verificación pública, herramientas maduras | Comisiones en cripto, aunque bajas; imagen "cripto" | Anclaje de raíces de bitácora |
| Red privada (Hyperledger Besu o Fabric) | Control total, sin comisiones | Menos confianza externa: la operamos nosotros | Solo si un cliente grande lo exige |

**Recomendación:** empezar con anclaje de bitácora en una red pública o LACChain. El costo depende del número de anclajes, no del número de cobros. Validar las comisiones vigentes antes de decidir.

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| Que una autoridad interprete los puntos como activo virtual (Ley Fintech, Circular 4/2019 de Banxico) | Puntos sin valor monetario ni transferencia; opinión legal antes de lanzarlos |
| Datos personales imposibles de borrar | Solo hashes con sal guardada fuera de la cadena |
| Robo de llaves del operador | KMS/HSM, multifirma para cambios de contrato |
| Errores en el contrato | Auditoría externa del código antes de producción; contratos pequeños |
| Costo y complejidad sin demanda real | Activar solo con los criterios de abajo |

## Criterios para activarlo

- Al menos 3 grupos gasolineros o auditores piden evidencia verificable de contingencias o cortes, **o**
- Una empresa de flotillas con más de 200 vehículos condiciona su contrato a conciliación compartida, **o**
- Las reglas sectoriales de Hacienda exigen una bitácora de contingencias con integridad verificable.

## Esfuerzo estimado

- Bitácora anclada: 3–4 semanas (contrato, servicio de anclaje, verificador, auditoría del contrato).
- Flotillas on-chain: 4–6 semanas, además del módulo de flotillas tradicional.
- Lealtad on-chain: 3–4 semanas, más la validación legal.
