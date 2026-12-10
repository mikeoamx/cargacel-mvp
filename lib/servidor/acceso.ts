import * as bcrypt from 'bcrypt'
import { createHmac, timingSafeEqual } from 'crypto'
import type { DocumentReference, Firestore, Transaction } from 'firebase-admin/firestore'
import type { NextRequest } from 'next/server'
import { estaBloqueado, registrarIntento, type EstadoPin } from '../dominio/pin'
import { ErrorApi } from './api'
import { registrarEvento } from './cobros'
import { secretoWebhook } from './configuracion'

type Persona = EstadoPin & { nombre: string; pinHash: string }

/**
 * Revisa el PIN y cuenta los intentos. Regresa el error en vez de lanzarlo para que la transacción
 * guarde el intento fallido. Va después de todas las demás lecturas de la transacción.
 */
export async function revisarPin(
    db: Firestore,
    tx: Transaction,
    ref: DocumentReference,
    pin: string,
    entidad: string,
    estacionId: string
): Promise<{ nombre: string; error?: undefined } | { error: ErrorApi }> {
    const doc = await tx.get(ref)
    if (!doc.exists) return { error: new ErrorApi(401, 'PIN incorrecto') }
    const persona = doc.data() as Persona
    const ahora = new Date()
    if (estaBloqueado(persona, ahora)) {
        const minutos = Math.ceil((new Date(persona.bloqueadoHasta!).getTime() - ahora.getTime()) / 60_000)
        return { error: new ErrorApi(423, `Demasiados intentos. Espera ${minutos} min`) }
    }
    const pinValido = await bcrypt.compare(pin, persona.pinHash)
    const intento = registrarIntento(persona, pinValido, ahora)
    tx.update(ref, { ...intento })
    if (pinValido) return { nombre: persona.nombre }
    if (!intento.bloqueadoHasta) return { error: new ErrorApi(401, 'PIN incorrecto') }
    registrarEvento(db, tx, entidad, ref.id, 'pin_bloqueado', { estacionId })
    return { error: new ErrorApi(423, 'Demasiados intentos. Espera 5 min') }
}

export const COOKIE_GERENTE = 'cargakey-gerente'
export const DURACION_GERENTE_S = 8 * 3600

// La sesión va firmada dentro de la cookie: no hay que guardarla y vale en cualquier instancia.
function firmar(contenido: string): string {
    const llave = createHmac('sha256', secretoWebhook()).update('sesion-gerente').digest()
    return createHmac('sha256', llave).update(contenido).digest('base64url')
}

export function crearSesionGerente(estacionId: string, gerenteId: string): string {
    const contenido = `${estacionId}.${gerenteId}.${Date.now() + DURACION_GERENTE_S * 1000}`
    return `${contenido}.${firmar(contenido)}`
}

/** Corta la petición si no trae la sesión vigente de un gerente de esa estación. */
export function exigirGerente(request: NextRequest, estacionId: string): void {
    const partes = (request.cookies.get(COOKIE_GERENTE)?.value ?? '').split('.')
    const firma = Buffer.from(partes[3] ?? '')
    const esperada = Buffer.from(firmar(partes.slice(0, 3).join('.')))
    const valida =
        partes.length === 4 &&
        firma.length === esperada.length &&
        timingSafeEqual(firma, esperada) &&
        partes[0] === estacionId &&
        Number(partes[2]) > Date.now()
    if (!valida) throw new ErrorApi(401, 'Entra con tu PIN de gerente')
}
