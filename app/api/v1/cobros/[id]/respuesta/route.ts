import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'
import { generarFirmaHMAC } from '@/lib/proveedores/hmac'
import { ErrorApi, idValido, leerJson, ruta } from '@/lib/servidor/api'
import { aplicarEvento, leerCobro, vistaCobro } from '@/lib/servidor/cobros'
import { secretoWebhook } from '@/lib/servidor/configuracion'
import { procesarWebhookCodi } from '@/lib/servidor/webhook-codi'

/**
 * Simulador del banco del cliente. Para CoDi arma el mismo webhook firmado que mandaría el
 * proveedor real. `cancelar` es el despachador desde la bomba.
 */
export const POST = ruta(async (request, { params }) => {
    const id = idValido(params.id, 'cobro')
    const { accion } = await leerJson(request)
    const { cobro } = await leerCobro(id)

    if (accion === 'cancelar') {
        await aplicarEvento(id, { tipo: 'rechazar', motivo: 'Cancelado en la bomba' })
    } else if (accion === 'rechazar' && cobro.canal === 'tangem') {
        await aplicarEvento(id, { tipo: 'rechazar' })
    } else if (accion === 'autorizar' || accion === 'rechazar') {
        if (cobro.canal === 'tangem') throw new ErrorApi(409, 'Este cobro se autoriza con Tangem Pay')
        const aviso = JSON.stringify({
            cobroId: id,
            estado: accion === 'autorizar' ? 'AUTORIZADO' : 'RECHAZADO',
            montoCentavos: cobro.montoCentavos,
            claveRastreo: accion === 'autorizar' ? `SPEI${randomBytes(6).toString('hex').toUpperCase()}` : undefined,
        })
        await procesarWebhookCodi(aviso, generarFirmaHMAC(aviso, secretoWebhook()))
    } else {
        throw new ErrorApi(400, 'Acción inválida')
    }
    return NextResponse.json(vistaCobro(id, (await leerCobro(id)).cobro))
})
