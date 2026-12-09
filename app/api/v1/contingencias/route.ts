import { NextResponse } from 'next/server'
import { validarMonto } from '@/lib/dominio/cobro'
import { CAUSAS_CONTINGENCIA } from '@/lib/dominio/constantes'
import type { MedioContingencia } from '@/lib/dominio/tipos'
import { obtenerDb } from '@/lib/firebase/admin'
import { ErrorApi, idValido, leerJson, ruta } from '@/lib/servidor/api'
import { registrarEvento } from '@/lib/servidor/cobros'

const MEDIOS: MedioContingencia[] = ['efectivo', 'tarjeta', 'cheque']

async function guardar(c: any): Promise<string> {
    const id = idValido(c?.id, 'id')
    const estacionId = idValido(c.estacionId, 'estacionId')
    const turnoId = idValido(c.turnoId, 'turnoId')
    const bombaId = idValido(c.bombaId, 'bombaId')
    if (!CAUSAS_CONTINGENCIA.includes(c.causa)) throw new ErrorApi(400, 'Causa inválida')
    if (!MEDIOS.includes(c.medio)) throw new ErrorApi(400, 'Medio inválido')
    const errorMonto = validarMonto(c.montoCentavos, Number.MAX_SAFE_INTEGER)
    if (errorMonto) throw new ErrorApi(400, errorMonto)
    const ocurrida = new Date(c.ocurridaEn)
    if (isNaN(ocurrida.getTime())) throw new ErrorApi(400, 'Fecha inválida')

    const db = await obtenerDb()
    const ref = db.collection('contingencias').doc(id)
    await db.runTransaction(async (tx) => {
        const previa = await tx.get(ref)
        const turno = await tx.get(db.collection('estaciones').doc(estacionId).collection('turnos').doc(turnoId))
        if (previa.exists) return
        // Se acepta aunque el turno ya haya cerrado: pudo ocurrir sin conexión.
        if (!turno.exists) throw new ErrorApi(400, 'Turno desconocido')
        const datos = { bombaId, causa: c.causa, medio: c.medio, montoCentavos: c.montoCentavos }
        tx.create(ref, {
            ...datos,
            estacionId,
            turnoId,
            despachadorId: turno.data()!.despachadorId,
            ocurridaEn: ocurrida.toISOString(),
            sincronizadaEn: new Date().toISOString(),
        })
        registrarEvento(db, tx, 'contingencia', id, 'contingencia_registrada', datos)
    })
    return id
}

/**
 * Registra un lote de contingencias. El id lo genera el celular, así que reenviar el mismo lote
 * después de un corte de red no las duplica.
 */
export const POST = ruta(async (request) => {
    const lote = (await leerJson(request)).contingencias
    if (!Array.isArray(lote) || !lote.length || lote.length > 100) throw new ErrorApi(400, 'Lote inválido')

    const guardadas: string[] = []
    const rechazadas: { id: string; error: string }[] = []
    for (const c of lote) {
        try {
            guardadas.push(await guardar(c))
        } catch (error) {
            if (!(error instanceof ErrorApi)) throw error
            rechazadas.push({ id: String(c?.id), error: error.message })
        }
    }
    return NextResponse.json({ guardadas, rechazadas })
})
