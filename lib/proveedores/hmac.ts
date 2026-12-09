// Utilidades para firma HMAC de webhooks

import * as crypto from 'crypto'

/**
 * Genera una firma HMAC SHA-256 para un payload
 */
export function generarFirmaHMAC(payload: string, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret)
    hmac.update(payload)
    return hmac.digest('hex')
}

/**
 * Verifica una firma HMAC usando comparación segura
 */
export function verificarFirmaHMAC(
    payload: string,
    firma: string,
    secret: string
): boolean {
    const firmaCalculada = generarFirmaHMAC(payload, secret)

    // Usar timingSafeEqual para prevenir ataques de timing
    try {
        return crypto.timingSafeEqual(
            Buffer.from(firma),
            Buffer.from(firmaCalculada)
        )
    } catch {
        // timingSafeEqual lanza error si los buffers tienen diferente longitud
        return false
    }
}
