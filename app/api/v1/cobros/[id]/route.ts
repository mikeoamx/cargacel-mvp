import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase/admin'

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const cobroDoc = await db.collection('cobros').doc(params.id).get()

        if (!cobroDoc.exists) {
            return NextResponse.json(
                { error: 'Cobro no encontrado' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            id: cobroDoc.id,
            ...cobroDoc.data(),
        })
    } catch (error) {
        console.error(`Error en GET /api/v1/cobros/${params.id}:`, error)
        return NextResponse.json(
            { error: 'Error interno del servidor' },
            { status: 500 }
        )
    }
}
