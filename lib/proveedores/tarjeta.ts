// Proveedor de tarjeta tokenizada (Tangem Pay - fase 2, simulado)

export interface TarjetaProvider {
    cobrarToken(params: {
        montoCentavos: number
        tokenId: string
        referencia: string
    }): Promise<{ autorizacion: string }>
}

export class SimuladoTarjeta implements TarjetaProvider {
    async cobrarToken(params: {
        montoCentavos: number
        tokenId: string
        referencia: string
    }): Promise<{ autorizacion: string }> {
        // Simulación: genera código de autorización Visa falso
        // En producción, aquí se integraría con Tangem Pay y el adquirente
        const autorizacion = `VISA-${Date.now().toString().slice(-6)}`

        console.log('[SimuladoTarjeta] Cobrando con token Tangem Pay:', {
            montoCentavos: params.montoCentavos,
            tokenId: params.tokenId.slice(0, 8) + '***',
            referencia: params.referencia,
            autorizacion,
            timestamp: new Date().toISOString(),
        })

        // Simular procesamiento del adquirente
        await new Promise(resolve => setTimeout(resolve, 300))

        return { autorizacion }
    }
}

export const tarjetaProvider: TarjetaProvider = new SimuladoTarjeta()
