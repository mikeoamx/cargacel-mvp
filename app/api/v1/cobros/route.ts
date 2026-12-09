import { NextResponse } from 'next/server'
import { hashCelular } from '@/lib/dominio/celular'
import { validarMonto } from '@/lib/dominio/cobro'
import { LIMITE_COBRO_CENTAVOS } from '@/lib/dominio/constantes'
import type { Cobro } from '@/lib/dominio/tipos'
import { generarReferencia, validarCelular } from '@/lib/dominio/utils'
import { obtenerDb } from '@/lib/firebase/admin'
import { codiProvider } from '@/lib/proveedores/codi'
import { ErrorApi, idValido, leerJson, ruta, urlBase } from '@/lib/servidor/api'
import { aplicarEvento, recordarCelular, registrarEvento, vistaCobro } from '@/lib/servidor/cobros'
import { tangemActivo } from '@/lib/servidor/configuracion'

export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const estacionId = idValido(cuerpo.estacionId, 'estacionId')
    const turnoId = idValido(cuerpo.turnoId, 'turnoId')
    const bombaId = idValido(cuerpo.bombaId, 'bombaId')
    const celular = String(cuerpo.celular ?? '').replace(/\D/g, '')
    const canal = cuerpo.canal === 'tangem' ? 'tangem' : 'notificacion'
    if (!validarCelular(celular)) throw new ErrorApi(400, 'El celular debe tener 10 dígitos')
    if (canal === 'tangem' && !tangemActivo()) throw new ErrorApi(403, 'Tangem Pay no está activo')

    const db = await obtenerDb()
    const refEstacion = db.collection('estaciones').doc(estacionId)
    const ref = db.collection('cobros').doc()

    // El cobro se guarda como CREADO y pasa a ENVIADO cuando el proveedor acepta la solicitud.
    const creado = await db.runTransaction(async (tx) => {
        const estacion = await tx.get(refEstacion)
        const turno = await tx.get(refEstacion.collection('turnos').doc(turnoId))
        const bomba = await tx.get(refEstacion.collection('bombas').doc(bombaId))
        if (!turno.exists || turno.data()!.fin) throw new ErrorApi(401, 'Tu turno se cerró. Entra de nuevo con tu PIN')
        if (!bomba.exists || !bomba.data()!.activa) throw new ErrorApi(400, 'La bomba no está activa')
        const limite = estacion.data()?.limiteCobroCentavos ?? LIMITE_COBRO_CENTAVOS
        const errorMonto = validarMonto(cuerpo.montoCentavos, limite)
        if (errorMonto) throw new ErrorApi(400, errorMonto)

        const { hash, ultimos4 } = hashCelular(celular)
        const cobro: Omit<Cobro, 'id'> = {
            estacionId,
            estacionNombre: estacion.data()!.nombreComercial,
            bombaId,
            despachadorId: turno.data()!.despachadorId,
            turnoId,
            montoCentavos: cuerpo.montoCentavos,
            celularHash: hash,
            celularUltimos4: ultimos4,
            canal,
            estado: 'CREADO',
            referencia: generarReferencia(),
            facturado: false,
            creadoEn: new Date().toISOString(),
        }
        tx.create(ref, cobro)
        registrarEvento(db, tx, 'cobro', ref.id, 'cobro_creado', {
            montoCentavos: cobro.montoCentavos,
            canal,
            referencia: cobro.referencia,
        })
        return cobro
    })

    if (canal === 'notificacion') {
        await codiProvider.crearCobro({ montoCentavos: creado.montoCentavos, celular, referencia: creado.referencia })
    }
    const base = urlBase(request)
    recordarCelular(ref.id, celular, base)
    const cobro = await aplicarEvento(ref.id, { tipo: 'enviar' })
    return NextResponse.json({ ...vistaCobro(ref.id, cobro), url: `${base}/pagar/${ref.id}` }, { status: 201 })
})
