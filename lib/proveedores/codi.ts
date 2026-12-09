// Proveedor CoDi (simulado para hackathon)

export interface CodiProvider {
    crearCobro(params: {
        montoCentavos: number
        celular: string
        referencia: string
    }): Promise<{ referencia: string }>
}

export class SimuladoCodi implements CodiProvider {
    async crearCobro(params: {
        montoCentavos: number
        celular: string
        referencia: string
    }): Promise<{ referencia: string }> {
        // Simulación: no llama a API externa
        // En producción, aquí iría la llamada al proveedor CoDi real
        console.log('[Simulado] [CoDi] Creando cobro CoDi:', {
            montoCentavos: params.montoCentavos,
            celular: `***${params.celular.slice(-4)}`,
            referencia: params.referencia,
        })

        // En un proveedor real, aquí se registraría el cobro
        // y se enviaría la notificación push al banco del cliente

        return {
            referencia: params.referencia,
        }
    }
}

export const codiProvider: CodiProvider = new SimuladoCodi()
