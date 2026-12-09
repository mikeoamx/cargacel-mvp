import { NextResponse } from 'next/server'
import { ruta } from '@/lib/servidor/api'
import { procesarWebhookCodi } from '@/lib/servidor/webhook-codi'

export const POST = ruta(async (request) => {
    await procesarWebhookCodi(await request.text(), request.headers.get('x-codi-signature') ?? '')
    return NextResponse.json({ success: true })
})
