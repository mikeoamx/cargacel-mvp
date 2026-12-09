import { describe, expect, it } from 'vitest'
import { ed25519 } from '@noble/curves/ed25519.js'
import { secp256k1 } from '@noble/curves/secp256k1.js'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'
import { hashEip191, hashReto, verificarFirmaTangem } from './tangem'

const mensaje = 'CargaKey: autoriza tu pago\nMonto: $450.00 MXN\nReto: abc'
const privada = secp256k1.utils.randomSecretKey()
const publica = bytesToHex(secp256k1.getPublicKey(privada, true))
const firmar = (m: string) => bytesToHex(secp256k1.sign(hexToBytes(hashReto(m)), privada, { prehash: false }))
const sdk = { metodo: 'sdk', curva: 'secp256k1', llavePublica: publica, firma: firmar(mensaje) } as const

describe('Tangem SDK', () => {
    it('acepta una firma válida', () => expect(verificarFirmaTangem(mensaje, sdk)).toBe(publica))
    it('la llave sin comprimir da la misma identidad', () => {
        const larga = bytesToHex(secp256k1.getPublicKey(privada, false))
        expect(verificarFirmaTangem(mensaje, { ...sdk, llavePublica: larga })).toBe(publica)
    })
    it('acepta hexadecimal en mayúsculas, como lo entrega el SDK', () => {
        const f = { ...sdk, firma: sdk.firma.toUpperCase(), llavePublica: publica.toUpperCase() }
        expect(verificarFirmaTangem(mensaje, f)).toBe(publica)
    })
    it('acepta una firma con "s" alta', () => {
        const { r, s } = secp256k1.Signature.fromBytes(hexToBytes(sdk.firma), 'compact')
        const alta = new secp256k1.Signature(r, secp256k1.Point.Fn.ORDER - s)
        expect(verificarFirmaTangem(mensaje, { ...sdk, firma: alta.toHex('compact') })).toBe(publica)
    })
    it('rechaza la firma de otro monto', () => {
        expect(verificarFirmaTangem(mensaje.replace('450', '1'), sdk)).toBeNull()
    })
    it('rechaza la llave de otra tarjeta', () => {
        const otra = bytesToHex(secp256k1.getPublicKey(secp256k1.utils.randomSecretKey()))
        expect(verificarFirmaTangem(mensaje, { ...sdk, llavePublica: otra })).toBeNull()
    })
    it.each(['', 'zz', '00'.repeat(64), '00'.repeat(65)])('rechaza la firma mal formada %s', (firma) => {
        expect(verificarFirmaTangem(mensaje, { ...sdk, firma })).toBeNull()
    })
    it('acepta tarjetas ed25519', () => {
        const k = ed25519.utils.randomSecretKey()
        const llavePublica = bytesToHex(ed25519.getPublicKey(k))
        const firma = bytesToHex(ed25519.sign(hexToBytes(hashReto(mensaje)), k))
        expect(verificarFirmaTangem(mensaje, { metodo: 'sdk', curva: 'ed25519', llavePublica, firma })).toBe(llavePublica)
    })
})

describe('Tangem por WalletConnect', () => {
    // Vector público de EIP-191 (documentación de web3.js, eth.accounts.sign "Some data").
    const vector = {
        metodo: 'walletconnect',
        direccion: '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23',
        firma: '0xb91467e570a6466aa9e9876cbcd013baba02900b8979d43fe208a4a4f339f5fd6007e74cd82e037b800186422fc2da167c747ef045e5d18a5f5d4300f8e1a0291c',
    } as const
    it('coincide con el hash EIP-191 publicado', () => {
        expect(bytesToHex(hashEip191('Some data'))).toBe('1da44b586eb0729ff70a73c326926f6ed5a25f5b056e7f47fbc6e58d86871655')
    })
    it('verifica una firma hecha por otra biblioteca', () => {
        expect(verificarFirmaTangem('Some data', vector)).toBe(vector.direccion.toLowerCase())
    })
    it('rechaza otro mensaje u otra dirección', () => {
        expect(verificarFirmaTangem('Otra cosa', vector)).toBeNull()
        expect(verificarFirmaTangem('Some data', { ...vector, direccion: '0x' + '00'.repeat(20) })).toBeNull()
    })
})
