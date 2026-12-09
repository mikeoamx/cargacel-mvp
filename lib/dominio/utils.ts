import { createHash } from 'crypto'

/**
 * Genera hash del celular y extrae últimos 4 dígitos
 */
export function hashCelular(celular: string): {
    hash: string
    ultimos4: string
} {
    const limpio = celular.replace(/\D/g, '')
    const hash = createHash('sha256').update(limpio).digest('hex')
    const ultimos4 = limpio.slice(-4)

    return { hash, ultimos4 }
}

/**
 * Formatea celular para mostrar: 55 •••• 5678
 */
export function formatearCelular(ultimos4: string): string {
    return `55 •••• ${ultimos4}`
}

/**
 * Formatea monto en centavos a pesos: $1,234.56
 */
export function formatearMonto(centavos: number): string {
    const pesos = centavos / 100
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
    }).format(pesos)
}

/**
 * Genera referencia única para cobro
 */
export function generarReferencia(): string {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 8)
    return `CC-${timestamp}-${random}`.toUpperCase()
}

/**
 * Valida formato de celular (10 dígitos)
 */
export function validarCelular(celular: string): boolean {
    const limpio = celular.replace(/\D/g, '')
    return limpio.length === 10
}

/**
 * Valida RFC (básico)
 */
export function validarRFC(rfc: string): boolean {
    // Persona moral: 12 caracteres, Persona física: 13 caracteres
    const rfcLimpio = rfc.trim().toUpperCase()
    return /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{2,3}$/.test(rfcLimpio)
}

/**
 * Valida código postal (5 dígitos)
 */
export function validarCP(cp: string): boolean {
    return /^\d{5}$/.test(cp)
}

/**
 * Verifica si un cobro está expirado (>120s sin autorizar)
 */
export function estaExpirado(creadoEn: string): boolean {
    const demoMode = process.env.DEMO_MODE === 'true'
    const limiteSegundos = demoMode ? 120 : 120 // Mantener 120s por ahora

    const creado = new Date(creadoEn).getTime()
    const ahora = Date.now()
    const segundos = (ahora - creado) / 1000

    return segundos > limiteSegundos
}

/**
 * Calcula segundos transcurridos desde creación
 */
export function segundosTranscurridos(creadoEn: string): number {
    const creado = new Date(creadoEn).getTime()
    const ahora = Date.now()
    return Math.floor((ahora - creado) / 1000)
}
