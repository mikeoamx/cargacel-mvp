// Verificación de firmas hechas con una tarjeta Tangem. Aquí no hay nada simulado: son firmas
// ECDSA/EdDSA reales y CargaKey solo necesita la llave pública.
//
// - sdk:           una app nativa con el Tangem SDK firma por NFC el SHA-256 del mensaje.
// - walletconnect: la app Tangem firma el mensaje con `personal_sign` (EIP-191).
// - demo:          tarjeta de mentira en el navegador; firma igual que el SDK.
import { ed25519 } from '@noble/curves/ed25519.js'
import { secp256k1 } from '@noble/curves/secp256k1.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'

export type FirmaTangem =
    | { metodo: 'sdk' | 'demo'; curva: 'secp256k1' | 'ed25519'; llavePublica: string; firma: string }
    | { metodo: 'walletconnect'; direccion: string; firma: string }

const desdeHex = (hex: string) => hexToBytes(hex.replace(/^0x/i, ''))

/** Lo que firma la tarjeta por el SDK: SHA-256 del mensaje, en hexadecimal. */
export function hashReto(mensaje: string): string {
    return bytesToHex(sha256(utf8ToBytes(mensaje)))
}

export function hashEip191(mensaje: string): Uint8Array {
    const bytes = utf8ToBytes(mensaje)
    return keccak_256(concatBytes(utf8ToBytes(`\x19Ethereum Signed Message:\n${bytes.length}`), bytes))
}

function direccionEvm(llaveSinComprimir: Uint8Array): string {
    return `0x${bytesToHex(keccak_256(llaveSinComprimir.slice(1)).slice(-20))}`
}

/**
 * Regresa la identidad de la tarjeta (llave pública o dirección, normalizada) si la firma del
 * mensaje es válida; null si no lo es o viene mal formada.
 */
export function verificarFirmaTangem(mensaje: string, f: FirmaTangem): string | null {
    try {
        const firma = desdeHex(f.firma)

        if (f.metodo === 'walletconnect') {
            if (firma.length !== 65) return null
            const v = firma[64]
            const recuperacion = v >= 27 ? v - 27 : v
            const llave = secp256k1.Signature.fromBytes(firma.slice(0, 64), 'compact')
                .addRecoveryBit(recuperacion)
                .recoverPublicKey(hashEip191(mensaje))
            const direccion = direccionEvm(llave.toBytes(false))
            return direccion === f.direccion.toLowerCase() ? direccion : null
        }

        if (firma.length !== 64) return null
        const hash = sha256(utf8ToBytes(mensaje))
        const llavePublica = desdeHex(f.llavePublica)
        if (f.curva === 'ed25519') {
            return ed25519.verify(firma, hash, llavePublica) ? bytesToHex(llavePublica) : null
        }
        if (f.curva !== 'secp256k1') return null
        // La tarjeta puede regresar la llave sin comprimir y la firma con "s" alta: ambas valen.
        const valida = secp256k1.verify(firma, hash, llavePublica, { prehash: false, lowS: false })
        return valida ? secp256k1.Point.fromBytes(llavePublica).toHex(true) : null
    } catch {
        return null
    }
}
