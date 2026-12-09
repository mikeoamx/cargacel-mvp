// Máquina de estados del cobro. Funciones puras: sin base de datos ni reloj propio.
import { SEGUNDOS_EXPIRACION } from './constantes'
import type { CanalCobro, EstadoCobro } from './tipos'

export interface CobroEstado {
    estado: EstadoCobro
    canal: CanalCobro
    creadoEn: string
    claveRastreo?: string
    autorizadoEn?: string
    motivoRechazo?: string
    /** El adquirente está procesando un cargo: no se puede rechazar, expirar ni cobrar otra vez. */
    cargoEnCurso?: boolean
}

export type EventoCobro =
    | { tipo: 'enviar' }
    | { tipo: 'mostrar_qr' }
    | { tipo: 'iniciar_cargo' }
    | { tipo: 'cancelar_cargo' }
    | { tipo: 'autorizar'; claveRastreo: string }
    | { tipo: 'rechazar'; motivo?: string }
    | { tipo: 'expirar' }
    | { tipo: 'conciliar' }

export type Resultado<T> = { ok: true; cobro: T } | { ok: false; error: string }

export function estaVencido(creadoEn: string, ahora: Date): boolean {
    return ahora.getTime() - new Date(creadoEn).getTime() >= SEGUNDOS_EXPIRACION * 1000
}

export function validarMonto(centavos: unknown, limiteCentavos: number): string | null {
    if (typeof centavos !== 'number' || !Number.isSafeInteger(centavos) || centavos <= 0) {
        return 'Escribe un monto válido'
    }
    if (centavos > limiteCentavos) {
        const limite = (limiteCentavos / 100).toLocaleString('es-MX', { minimumFractionDigits: 2 })
        return `El monto supera el límite por cobro de $${limite}`
    }
    return null
}

export function transicion<T extends CobroEstado>(cobro: T, evento: EventoCobro, ahora = new Date()): Resultado<T> {
    const error = (mensaje: string): Resultado<T> => ({ ok: false, error: mensaje })
    const cambiar = (cambios: Partial<CobroEstado>): Resultado<T> => ({ ok: true, cobro: { ...cobro, ...cambios } })

    if (evento.tipo === 'enviar') {
        return cobro.estado === 'CREADO' ? cambiar({ estado: 'ENVIADO' }) : error(`No se puede enviar un cobro ${cobro.estado}`)
    }
    if (evento.tipo === 'conciliar') {
        return cobro.estado === 'AUTORIZADO'
            ? cambiar({ estado: 'CONCILIADO' })
            : error(`No se puede conciliar un cobro ${cobro.estado}`)
    }

    // El resto de los eventos solo aplica mientras se espera al cliente.
    if (cobro.estado !== 'ENVIADO') return error(`El cobro ya está ${cobro.estado}`)
    const vencido = estaVencido(cobro.creadoEn, ahora)

    switch (evento.tipo) {
        case 'mostrar_qr':
            if (vencido) return error('El cobro expiró')
            return cambiar({ canal: cobro.canal === 'notificacion' ? 'qr' : cobro.canal })
        case 'iniciar_cargo':
            if (vencido) return error('El cobro expiró')
            if (cobro.cargoEnCurso) return error('El cargo ya se está procesando')
            return cambiar({ cargoEnCurso: true })
        case 'cancelar_cargo':
            return cambiar({ cargoEnCurso: false })
        case 'autorizar':
            if (!evento.claveRastreo) return error('Falta la clave de rastreo')
            // Un cargo que ya empezó a tiempo se respeta aunque termine después del límite.
            if (vencido && !cobro.cargoEnCurso) return error('El cobro expiró')
            return cambiar({
                estado: 'AUTORIZADO',
                claveRastreo: evento.claveRastreo,
                autorizadoEn: ahora.toISOString(),
                cargoEnCurso: false,
            })
        case 'rechazar':
            if (cobro.cargoEnCurso) return error('El cargo ya se está procesando')
            return cambiar({ estado: 'RECHAZADO', motivoRechazo: evento.motivo ?? 'Rechazado por el cliente' })
        case 'expirar':
            if (cobro.cargoEnCurso) return error('El cargo ya se está procesando')
            return vencido ? cambiar({ estado: 'EXPIRADO' }) : error('El cobro aún está vigente')
    }
}
