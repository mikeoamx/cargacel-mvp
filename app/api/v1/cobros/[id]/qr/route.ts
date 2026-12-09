import { NextResponse } from 'next/server'
import { idValido, ruta, urlBase } from '@/lib/servidor/api'
import { aplicarEvento, vistaCobro } from '@/lib/servidor/cobros'

/** Cambia el cobro al canal QR y devuelve lo que el código debe abrir. */
export const POST = ruta(async (request, { params }) => {
    const id = idValido(params.id, 'cobro')
    const cobro = await aplicarEvento(id, { tipo: 'mostrar_qr' })
    return NextResponse.json({ ...vistaCobro(id, cobro), url: `${urlBase(request)}/pagar/${id}` })
})
