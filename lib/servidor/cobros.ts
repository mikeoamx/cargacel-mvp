// Casos de uso del cobro: cada cambio pasa por la máquina de estados dentro de una transacción
// y deja un evento en la bitácora.
import type { DocumentReference, Firestore, Transaction } from 'firebase-admin/firestore'
import { estaVencido, transicion, type EventoCobro } from '../dominio/cobro'
import type { Cobro, CobroVista } from '../dominio/tipos'
import { formatearMonto } from '../dominio/utils'
import { obtenerDb } from '../firebase/admin'
import { notificacionesProvider } from '../proveedores/notificaciones'
import { ErrorApi } from './api'

export function registrarEvento(
    db: Firestore,
    tx: Transaction,
    entidad: string,
    entidadId: string,
    tipo: string,
    payload: Record<string, unknown>
) {
    tx.create(db.collection('eventos').doc(), { entidad, entidadId, tipo, payload, creadoEn: new Date().toISOString() })
}

export function vistaCobro(id: string, c: Cobro): CobroVista {
    return {
        id,
        estacionId: c.estacionId,
        estacionNombre: c.estacionNombre,
        bombaId: c.bombaId,
        despachadorId: c.despachadorId,
        montoCentavos: c.montoCentavos,
        celularUltimos4: c.celularUltimos4,
        canal: c.canal,
        estado: c.estado,
        referencia: c.referencia,
        claveRastreo: c.claveRastreo,
        motivoRechazo: c.motivoRechazo,
        tangemMetodo: c.tangemMetodo,
        creadoEn: c.creadoEn,
        autorizadoEn: c.autorizadoEn,
        facturado: c.facturado,
    }
}

export async function leerCobro(id: string): Promise<{ ref: DocumentReference; cobro: Cobro }> {
    const db = await obtenerDb()
    const doc = await db.collection('cobros').doc(id).get()
    if (!doc.exists) throw new ErrorApi(404, 'Cobro no encontrado')
    return { ref: doc.ref, cobro: doc.data() as Cobro }
}

/** Aplica un evento al cobro. Lanza 409 si la máquina de estados no lo permite. */
export async function aplicarEvento(
    id: string,
    evento: EventoCobro,
    opciones: { extra?: Partial<Cobro>; validar?: (cobro: Cobro) => void } = {}
): Promise<Cobro> {
    const db = await obtenerDb()
    const ref = db.collection('cobros').doc(id)
    const cobro = await db.runTransaction(async (tx) => {
        const doc = await tx.get(ref)
        if (!doc.exists) throw new ErrorApi(404, 'Cobro no encontrado')
        const actual = doc.data() as Cobro
        opciones.validar?.(actual)
        const resultado = transicion(actual, evento)
        if (!resultado.ok) throw new ErrorApi(409, resultado.error)
        const nuevo = { ...resultado.cobro, ...opciones.extra }
        tx.set(ref, nuevo)
        registrarEvento(db, tx, 'cobro', id, `cobro_${evento.tipo}`, {
            estadoAnterior: actual.estado,
            estado: nuevo.estado,
            canal: nuevo.canal,
            claveRastreo: nuevo.claveRastreo ?? null,
            tangemMetodo: nuevo.tangemMetodo ?? null,
        })
        return nuevo
    })
    if (evento.tipo === 'autorizar') await enviarTicket(id, cobro)
    return cobro
}

/** Pasa a EXPIRADO un cobro sin respuesta. No hace nada si alguien ya lo resolvió. */
export async function expirarSiVencido(id: string, cobro: Cobro): Promise<void> {
    if (cobro.estado !== 'ENVIADO' || cobro.cargoEnCurso || !estaVencido(cobro.creadoEn, new Date())) return
    await aplicarEvento(id, { tipo: 'expirar' }).catch((error) => {
        if (!(error instanceof ErrorApi)) throw error
    })
}

// El celular completo vive solo en memoria mientras se envían el cobro y el ticket.
type Destino = { celular: string; baseUrl: string }
const g = globalThis as typeof globalThis & { __cargakeyCelulares?: Map<string, Destino> }
const celulares = (g.__cargakeyCelulares ??= new Map<string, Destino>())

export function recordarCelular(cobroId: string, celular: string, baseUrl: string) {
    celulares.set(cobroId, { celular, baseUrl })
    setTimeout(() => celulares.delete(cobroId), 10 * 60_000).unref()
}

async function enviarTicket(id: string, cobro: Cobro) {
    const destino = celulares.get(id)
    if (!destino) return
    celulares.delete(id)
    const texto = `CargaKey: Pagaste ${formatearMonto(cobro.montoCentavos)} en ${cobro.estacionNombre}, bomba ${cobro.bombaId}. Ref ${cobro.referencia}.`
    // El pago ya está hecho: si falla el mensaje no se deshace.
    await notificacionesProvider
        .enviarTicket(destino.celular, texto, `${destino.baseUrl}/factura/${id}`)
        .catch((error) => console.error('No se pudo enviar el ticket:', error))
}
