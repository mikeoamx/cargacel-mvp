'use client'

import type { FirmaTangem } from '@/lib/proveedores/tangem'

export interface Reto {
    retoId: string
    mensaje: string
    hash: string
}

/**
 * Tarjeta de demostración: una llave guardada en este navegador que firma igual que una tarjeta
 * Tangem real. Sirve para enseñar el flujo sin tener una tarjeta a la mano.
 */
export async function firmarConTarjetaDemo(reto: Reto): Promise<FirmaTangem> {
    const [{ secp256k1 }, { bytesToHex, hexToBytes }] = await Promise.all([
        import('@noble/curves/secp256k1.js'),
        import('@noble/hashes/utils.js'),
    ])
    let privada = localStorage.getItem('cargakey-tarjeta-demo')
    if (!privada) {
        privada = bytesToHex(secp256k1.utils.randomSecretKey())
        localStorage.setItem('cargakey-tarjeta-demo', privada)
    }
    const llave = hexToBytes(privada)
    return {
        metodo: 'demo',
        curva: 'secp256k1',
        llavePublica: bytesToHex(secp256k1.getPublicKey(llave)),
        firma: bytesToHex(secp256k1.sign(hexToBytes(reto.hash), llave, { prehash: false })),
    }
}

/**
 * Tarjeta Tangem real: se conecta a la app Tangem por WalletConnect y le pide firmar el reto.
 * `mostrarUri` recibe el enlace de conexión; null cuando ya está conectada.
 */
export async function firmarConAppTangem(
    projectId: string,
    pedirReto: () => Promise<Reto>,
    mostrarUri: (uri: string | null) => void
): Promise<{ reto: Reto; firma: FirmaTangem }> {
    const { SignClient } = await import('@walletconnect/sign-client')
    const cliente = await SignClient.init({
        projectId,
        metadata: {
            name: 'CargaKey',
            description: 'Autoriza tu pago de gasolina',
            url: window.location.origin,
            icons: [],
        },
    })

    const previa = cliente.session.getAll().find((s) => s.namespaces.eip155?.methods.includes('personal_sign'))
    let sesion = previa
    if (!sesion) {
        const { uri, approval } = await cliente.connect({
            optionalNamespaces: {
                eip155: { chains: ['eip155:1'], methods: ['personal_sign'], events: ['accountsChanged', 'chainChanged'] },
            },
        })
        if (uri) mostrarUri(uri)
        sesion = await approval()
    }
    mostrarUri(null)

    const cuenta = sesion.namespaces.eip155?.accounts[0]
    if (!cuenta) throw new Error('La app Tangem no compartió una cuenta de Ethereum')
    const [espacio, cadena, direccion] = cuenta.split(':')

    // El reto se pide ya conectados para que no se venza mientras se escanea el QR.
    const reto = await pedirReto()
    const hex = Array.from(new TextEncoder().encode(reto.mensaje), (b) => b.toString(16).padStart(2, '0')).join('')
    const firma = await cliente.request<string>({
        topic: sesion.topic,
        chainId: `${espacio}:${cadena}`,
        request: { method: 'personal_sign', params: [`0x${hex}`, direccion] },
    })
    return { reto, firma: { metodo: 'walletconnect', direccion, firma } }
}
