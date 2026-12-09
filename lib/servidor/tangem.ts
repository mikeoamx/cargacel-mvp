// API de Tangem: reto → firma de la tarjeta → cobro a la tarjeta Visa (Tangem Pay).
// La firma es real; el cargo Visa lo hace TarjetaProvider, que hoy es simulado. Nunca se mueve cripto.
import { randomBytes } from 'crypto'
import type { Cobro, MetodoTangem } from '../dominio/tipos'
import { formatearMonto } from '../dominio/utils'
import { obtenerDb } from '../firebase/admin'
import { hashReto, verificarFirmaTangem, type FirmaTangem } from '../proveedores/tangem'
import { tarjetaProvider } from '../proveedores/tarjeta'
import { ErrorApi } from './api'
import { aplicarEvento, leerCobro, registrarEvento } from './cobros'
import { modoDemo, tangemActivo } from './configuracion'

const SEGUNDOS_RETO = 120

interface Reto {
    cobroId: string
    mensaje: string
    expiraEn: string
    usado: boolean
}

async function cobroTangem(cobroId: string): Promise<Cobro> {
    if (!tangemActivo()) throw new ErrorApi(403, 'Tangem Pay no está activo')
    const { cobro } = await leerCobro(cobroId)
    if (cobro.canal !== 'tangem') throw new ErrorApi(409, 'El cobro no es de Tangem Pay')
    if (cobro.estado !== 'ENVIADO') throw new ErrorApi(409, `El cobro ya está ${cobro.estado}`)
    return cobro
}

/** Mensaje único que la tarjeta firma: incluye monto y referencia, así que no sirve para otro cobro. */
export async function crearReto(cobroId: string) {
    const cobro = await cobroTangem(cobroId)
    const mensaje = [
        'CargaKey: autoriza tu pago',
        `Estación: ${cobro.estacionNombre}`,
        `Bomba: ${cobro.bombaId}`,
        `Monto: ${formatearMonto(cobro.montoCentavos)} MXN`,
        `Referencia: ${cobro.referencia}`,
        `Reto: ${randomBytes(16).toString('hex')}`,
        'Esta firma no mueve cripto de tu wallet.',
    ].join('\n')
    const reto: Reto = {
        cobroId,
        mensaje,
        expiraEn: new Date(Date.now() + SEGUNDOS_RETO * 1000).toISOString(),
        usado: false,
    }
    const db = await obtenerDb()
    const ref = db.collection('retosTangem').doc()
    await ref.set(reto)
    return { retoId: ref.id, mensaje, hash: hashReto(mensaje), expiraEn: reto.expiraEn }
}

/** Valida la firma, gasta el reto y liga la tarjeta al celular la primera vez que se usa. */
async function verificarSegundoFactor(cobroId: string, cobro: Cobro, retoId: string, firma: FirmaTangem) {
    if (firma.metodo === 'demo' && !modoDemo()) throw new ErrorApi(403, 'La tarjeta de demostración no está activa')
    const db = await obtenerDb()
    const refReto = db.collection('retosTangem').doc(retoId)
    const refMedio = db.collection('mediosPago').doc(cobro.celularHash)

    await db.runTransaction(async (tx) => {
        const doc = await tx.get(refReto)
        const medio = await tx.get(refMedio)
        const reto = doc.data() as Reto | undefined
        if (!reto || reto.cobroId !== cobroId) throw new ErrorApi(404, 'Reto no encontrado')
        if (reto.usado || new Date(reto.expiraEn) < new Date()) throw new ErrorApi(409, 'El reto ya no es válido')

        const tarjeta = verificarFirmaTangem(reto.mensaje, firma)
        if (!tarjeta) throw new ErrorApi(401, 'La firma de la tarjeta no es válida')

        // La tarjeta de demostración cambia en cada navegador, así que no se liga al celular.
        if (firma.metodo !== 'demo') {
            const tarjetas = (medio.data()?.tarjetas ?? {}) as Record<string, string>
            const ligada = tarjetas[firma.metodo]
            if (ligada && ligada !== tarjeta) throw new ErrorApi(403, 'Esta tarjeta no está ligada a tu celular')
            if (!ligada) {
                tx.set(refMedio, { tipo: 'tangem', tarjetas: { ...tarjetas, [firma.metodo]: tarjeta } })
                registrarEvento(db, tx, 'medioPago', cobro.celularHash, 'tangem_ligada', {
                    metodo: firma.metodo,
                    tarjeta,
                })
            }
        }
        tx.update(refReto, { usado: true })
    })
}

/** Cobra con Tangem Pay. Sin firma es una confirmación simple; con firma, la tarjeta es el 2º factor. */
export async function cobrarConTangem(cobroId: string, retoId?: string, firma?: FirmaTangem): Promise<void> {
    const cobro = await cobroTangem(cobroId)
    const metodo: MetodoTangem = firma?.metodo ?? 'confirmar'
    if (firma) {
        if (!retoId) throw new ErrorApi(400, 'Falta o es inválido: retoId')
        await verificarSegundoFactor(cobroId, cobro, retoId, firma)
    }

    // Aparta el cobro antes de cargar, para que dos toques seguidos no cobren dos veces.
    await aplicarEvento(cobroId, { tipo: 'iniciar_cargo' }, { extra: { tangemMetodo: metodo } })
    let autorizacion: string
    try {
        const cargo = await tarjetaProvider.cobrarToken({
            montoCentavos: cobro.montoCentavos,
            tokenId: `demo-${cobro.celularHash.slice(0, 16)}`,
            referencia: cobro.referencia,
        })
        autorizacion = cargo.autorizacion
    } catch (error) {
        console.error('Falló el cargo a la tarjeta:', error)
        await aplicarEvento(cobroId, { tipo: 'cancelar_cargo' })
        throw new ErrorApi(502, 'La tarjeta no respondió. Intenta de nuevo')
    }
    await aplicarEvento(cobroId, { tipo: 'autorizar', claveRastreo: autorizacion })
}
