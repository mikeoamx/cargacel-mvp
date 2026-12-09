import { INTENTOS_PIN, MINUTOS_BLOQUEO_PIN } from './constantes'

export interface EstadoPin {
    intentos: number
    bloqueadoHasta: string | null
}

export function estaBloqueado(estado: EstadoPin, ahora: Date): boolean {
    return !!estado.bloqueadoHasta && new Date(estado.bloqueadoHasta) > ahora
}

/** Cuenta el intento; al tercer PIN incorrecto seguido bloquea 5 minutos y reinicia la cuenta. */
export function registrarIntento(estado: EstadoPin, pinValido: boolean, ahora: Date): EstadoPin {
    if (pinValido) return { intentos: 0, bloqueadoHasta: null }
    const intentos = estado.intentos + 1
    if (intentos < INTENTOS_PIN) return { intentos, bloqueadoHasta: null }
    return { intentos: 0, bloqueadoHasta: new Date(ahora.getTime() + MINUTOS_BLOQUEO_PIN * 60_000).toISOString() }
}
