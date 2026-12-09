import { NextResponse } from 'next/server'
import { idValido, leerJson, ruta } from '@/lib/servidor/api'
import { crearReto } from '@/lib/servidor/tangem'

/** Paso 1: pide el reto que la tarjeta Tangem debe firmar para este cobro. */
export const POST = ruta(async (request) => {
    const { cobroId } = await leerJson(request)
    return NextResponse.json(await crearReto(idValido(cobroId, 'cobroId')), { status: 201 })
})
