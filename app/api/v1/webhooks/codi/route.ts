import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase/admin'
import { verificarFirmaHMAC } from '@/lib/proveedores/hmac'

export async function POST(request: NextRequest) {
    try {
        const body = await request.text()
        const firma = request.headers.get('x-codi-signature') || ''

        const secret = process.env.CODI_WEBHOOK_SECRET
        if (!secret) {
            console.error('[Webhook CoDi] CODI_WEBHOOK_SECRET no está configurado')
            return NextResponse.json(
                { error: 'Configuración inválida' },
                { status: 500 }
            )
        }

        // Verificar firma HMAC
        if (!verificarFirmaHMAC(body, firma, secret)) {
            console.error('[Webhook CoDi] Firma HMAC inválida')
            return NextResponse.json(
                { error: 'Firma inválida' },
                { status: 401 }
            )
        }

        const data = JSON.parse(body)
        const { cobroId, estado, claveRastreo } = data

        if (!cobroId || !estado) {
            return NextResponse.json(
                { error: 'Datos incompletos' },
                { status: 400 }
            )
        }

        console.log('[Webhook CoDi] Procesando webhook:', {
            cobroId,
            estado: estado.toUpperCase(),
        })

        // Actualizar el cobro
        const cobroRef = db.collection('cobros').doc(cobroId)
        const updateData: any = {
            estado: estado.toUpperCase(),
        }

        if (estado.toUpperCase() === 'AUTORIZADO') {
            updateData.autorizadoEn = new Date().toISOString()
            updateData.claveRastreo = claveRastreo
        }

        await cobroRef.update(updateData)

        // Registrar evento
        await db.collection('eventos').add({
            entidad: 'cobro',
            entidadId: cobroId,
            tipo: `cobro_${estado.toLowerCase()}`,
            payload: {
                estado: estado.toUpperCase(),
                claveRastreo,
            },
            creadoEn: new Date().toISOString(),
        })

        console.log('[Webhook CoDi] Cobro actualizado:', cobroId)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('[Webhook CoDi] Error en POST /api/v1/webhooks/codi:', error)
        return NextResponse.json(
            { error: 'Error interno del servidor' },
            { status: 500 }
        )
    }
}
