import { NextResponse } from 'next/server'
import { REGIMENES } from '@/lib/dominio/constantes'
import type { Cobro } from '@/lib/dominio/tipos'
import { validarCP, validarRFC } from '@/lib/dominio/utils'
import { obtenerDb } from '@/lib/firebase/admin'
import { facturacionProvider } from '@/lib/proveedores/facturacion'
import { ErrorApi, idValido, leerJson, ruta } from '@/lib/servidor/api'
import { leerCobro, registrarEvento } from '@/lib/servidor/cobros'

export const dynamic = 'force-dynamic'

function exigirPagado(cobro: Cobro) {
    if (cobro.estado !== 'AUTORIZADO' && cobro.estado !== 'CONCILIADO') {
        throw new ErrorApi(409, 'El cobro todavía no está pagado')
    }
}

/** Datos fiscales recordados para el celular de este cobro. */
export const GET = ruta(async (request) => {
    const { cobro } = await leerCobro(idValido(request.nextUrl.searchParams.get('cobroId'), 'cobroId'))
    exigirPagado(cobro)
    const db = await obtenerDb()
    const cliente = await db.collection('clientesFiscales').doc(cobro.celularHash).get()
    return NextResponse.json({ datos: cliente.exists ? cliente.data() : null, facturado: cobro.facturado })
})

export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const cobroId = idValido(cuerpo.cobroId, 'cobroId')
    const rfc = String(cuerpo.rfc ?? '').trim().toUpperCase()
    const cp = String(cuerpo.cp ?? '').trim()
    const regimen = cuerpo.regimen
    if (!validarRFC(rfc)) throw new ErrorApi(400, 'Revisa el RFC (12 o 13 caracteres)')
    if (!REGIMENES.includes(regimen)) throw new ErrorApi(400, 'Elige un régimen fiscal')
    if (!validarCP(cp)) throw new ErrorApi(400, 'El código postal tiene 5 dígitos')

    const { ref, cobro } = await leerCobro(cobroId)
    exigirPagado(cobro)

    const db = await obtenerDb()
    // Se aparta antes de timbrar para que dos envíos a la vez no generen dos CFDI.
    await db.runTransaction(async (tx) => {
        if ((await tx.get(ref)).data()!.facturado) throw new ErrorApi(409, 'Este cobro ya está facturado')
        tx.update(ref, { facturado: true })
    })
    const { uuid } = await facturacionProvider
        .timbrar({ rfc, regimen, cp, montoCentavos: cobro.montoCentavos, referencia: cobro.referencia })
        .catch(async (error) => {
            await ref.update({ facturado: false })
            throw error
        })
    await db.runTransaction(async (tx) => {
        tx.set(db.collection('clientesFiscales').doc(cobro.celularHash), { rfc, regimen, cp })
        tx.create(db.collection('facturas').doc(), { cobroId, rfc, uuid, creadoEn: new Date().toISOString() })
        registrarEvento(db, tx, 'cobro', cobroId, 'cobro_facturado', { uuid })
    })
    return NextResponse.json({ uuid, rfc }, { status: 201 })
})
