import type { Cobro } from '../dominio/tipos'
import { verificarFirmaHMAC } from '../proveedores/hmac'
import { ErrorApi, idValido } from './api'
import { aplicarEvento, leerCobro } from './cobros'
import { secretoWebhook } from './configuracion'

/** Procesa la confirmación del proveedor CoDi. El cuerpo se verifica tal como llegó. */
export async function procesarWebhookCodi(cuerpo: string, firma: string): Promise<void> {
    if (!verificarFirmaHMAC(cuerpo, firma, secretoWebhook())) throw new ErrorApi(401, 'Firma inválida')

    let datos: any
    try {
        datos = JSON.parse(cuerpo)
    } catch {
        throw new ErrorApi(400, 'El cuerpo debe ser JSON')
    }
    const { claveRastreo, montoCentavos } = datos ?? {}
    const cobroId = idValido(datos?.cobroId, 'cobroId')
    const estado = String(datos.estado ?? '').toUpperCase()

    const validar = (cobro: Cobro) => {
        if (cobro.canal === 'tangem') throw new ErrorApi(409, 'El cobro no es de CoDi')
        if (montoCentavos !== undefined && montoCentavos !== cobro.montoCentavos) {
            throw new ErrorApi(409, 'El monto no coincide con el cobro')
        }
    }

    if (estado === 'RECHAZADO') {
        await aplicarEvento(cobroId, { tipo: 'rechazar' }, { validar })
        return
    }
    if (estado !== 'AUTORIZADO' || typeof claveRastreo !== 'string' || !claveRastreo) {
        throw new ErrorApi(400, 'Datos incompletos')
    }
    // Los proveedores reintentan: el mismo aviso dos veces no es un error.
    const { cobro } = await leerCobro(cobroId)
    if (cobro.claveRastreo === claveRastreo) return
    await aplicarEvento(cobroId, { tipo: 'autorizar', claveRastreo }, { validar })
}
