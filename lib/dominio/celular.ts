import { createHash, createHmac } from 'crypto'

/**
 * Hash del celular + últimos 4 dígitos. Un celular solo tiene 10 dígitos, así que un SHA-256
 * simple se revierte probando todos los números; con CELULAR_PEPPER se usa HMAC para evitarlo.
 */
export function hashCelular(celular: string): { hash: string; ultimos4: string } {
    const limpio = celular.replace(/\D/g, '')
    const pepper = process.env.CELULAR_PEPPER
    const hash = (pepper ? createHmac('sha256', pepper) : createHash('sha256')).update(limpio).digest('hex')
    return { hash, ultimos4: limpio.slice(-4) }
}
