// Proveedor de notificaciones (SMS/WhatsApp simulado)

export interface NotificacionesProvider {
    enviarTicket(
        celular: string,
        texto: string,
        url: string
    ): Promise<void>
}

export class SimuladoNotificaciones implements NotificacionesProvider {
    async enviarTicket(
        celular: string,
        texto: string,
        url: string
    ): Promise<void> {
        // Simulación: no envía SMS/WhatsApp real
        // En producción, aquí se integraría con Twilio, MessageBird, etc.
        console.log('[SimuladoNotificaciones] Enviando ticket vía SMS/WhatsApp:', {
            celular: `***${celular.slice(-4)}`,
            mensaje: texto,
            enlace: url,
            timestamp: new Date().toISOString(),
        })

        // Simular un pequeño delay como si se enviara realmente
        await new Promise(resolve => setTimeout(resolve, 100))
    }
}

export const notificacionesProvider: NotificacionesProvider = new SimuladoNotificaciones()
