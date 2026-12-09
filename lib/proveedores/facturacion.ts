// Proveedor de facturación (PAC simulado)

export interface DatosFacturacion {
    rfc: string
    regimen: string
    cp: string
    montoCentavos: number
    referencia: string
}

export interface FacturacionProvider {
    timbrar(datos: DatosFacturacion): Promise<{ uuid: string }>
}

export class SimuladoFacturacion implements FacturacionProvider {
    async timbrar(datos: DatosFacturacion): Promise<{ uuid: string }> {
        // Simulación: genera UUID de CFDI falso
        // En producción, aquí se integraría con un PAC certificado por el SAT
        const uuid = `SIM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

        console.log('[SimuladoFacturacion] Timbrando CFDI:', {
            rfc: datos.rfc,
            regimen: datos.regimen,
            cp: datos.cp,
            montoCentavos: datos.montoCentavos,
            uuid,
            timestamp: new Date().toISOString(),
        })

        // Simular procesamiento del PAC
        await new Promise(resolve => setTimeout(resolve, 200))

        return { uuid }
    }
}

export const facturacionProvider: FacturacionProvider = new SimuladoFacturacion()
