import { NextResponse } from 'next/server'
import { idValido, ruta } from '@/lib/servidor/api'
import { expirarSiVencido, leerCobro, vistaCobro } from '@/lib/servidor/cobros'

export const dynamic = 'force-dynamic'

export const GET = ruta(async (_request, { params }) => {
    const id = idValido(params.id, 'cobro')
    await expirarSiVencido(id, (await leerCobro(id)).cobro)
    return NextResponse.json(vistaCobro(id, (await leerCobro(id)).cobro))
})
