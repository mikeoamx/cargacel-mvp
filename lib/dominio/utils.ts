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
    return /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(rfcLimpio)
}

/**
 * Valida código postal (5 dígitos)
 */
export function validarCP(cp: string): boolean {
    return /^\d{5}$/.test(cp)
}

/** "1,234.5" → 123450 centavos; NaN si no es un número. */
export function pesosACentavos(texto: string): number {
    const limpio = texto.replace(/[$,\s]/g, '')
    return /^\d+(\.\d{0,2})?$/.test(limpio) ? Math.round(parseFloat(limpio) * 100) : NaN
}
