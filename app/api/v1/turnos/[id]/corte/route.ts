import { NextResponse, type NextRequest } from 'next/server'
import { ESTACION_ID } from '@/lib/dominio/constantes'
import { calcularCorte } from '@/lib/dominio/corte'
import type { Cobro, Contingencia } from '@/lib/dominio/tipos'
import { obtenerDb } from '@/lib/firebase/admin'
import { exigirGerente } from '@/lib/servidor/acceso'
import { ErrorApi, idValido, ruta } from '@/lib/servidor/api'
import { aplicarEvento, expirarSiVencido, registrarEvento, vistaCobro } from '@/lib/servidor/cobros'

export const dynamic = 'force-dynamic'

async function abrirTurno(request: NextRequest, id: string) {
    const turnoId = idValido(id, 'turno')
    const estacionId = idValido(request.nextUrl.searchParams.get('estacionId') ?? ESTACION_ID, 'estacionId')
    exigirGerente(request, estacionId)
    const db = await obtenerDb()
    const ref = db.collection('estaciones').doc(estacionId).collection('turnos').doc(turnoId)
    const doc = await ref.get()
    if (!doc.exists) throw new ErrorApi(404, 'Turno no encontrado')

    const consultaCobros = db.collection('cobros').where('turnoId', '==', turnoId)
    const leerCobros = async () =>
        (await consultaCobros.get()).docs.map((d) => ({ id: d.id, datos: d.data() as Cobro }))
    const corte = async () => {
        const contingencias = await db.collection('contingencias').where('turnoId', '==', turnoId).get()
        return calcularCorte(
            (await leerCobros()).map((c) => vistaCobro(c.id, c.datos)),
            contingencias.docs.map((d) => ({ ...(d.data() as Contingencia), id: d.id }))
        )
    }
    return { db, ref, turnoId, fin: (doc.data()!.fin as string | undefined) ?? null, consultaCobros, leerCobros, corte }
}

/** Vista previa del corte, sin cambiar nada. */
export const GET = ruta(async (request, { params }) => {
    const turno = await abrirTurno(request, params.id)
    return NextResponse.json({ fin: turno.fin, ...(await turno.corte()) })
})

/** Cierra el turno y concilia los autorizados. Repetirlo termina lo que haya quedado a medias. */
export const POST = ruta(async (request, { params }) => {
    const turno = await abrirTurno(request, params.id)
    for (const c of await turno.leerCobros()) await expirarSiVencido(c.id, c.datos)

    const fin = await turno.db.runTransaction(async (tx) => {
        const doc = await tx.get(turno.ref)
        const cobros = await tx.get(turno.consultaCobros)
        if (cobros.docs.some((d) => d.data().estado === 'ENVIADO')) {
            throw new ErrorApi(409, 'Hay cobros esperando al cliente. Espera a que terminen para hacer el corte')
        }
        if (doc.data()!.fin) return doc.data()!.fin as string
        const ahora = new Date().toISOString()
        tx.update(turno.ref, { fin: ahora })
        registrarEvento(turno.db, tx, 'turno', turno.turnoId, 'turno_cerrado', {})
        return ahora
    })

    for (const c of await turno.leerCobros()) {
        if (c.datos.estado === 'AUTORIZADO') await aplicarEvento(c.id, { tipo: 'conciliar' })
    }
    return NextResponse.json({ fin, ...(await turno.corte()) })
})
