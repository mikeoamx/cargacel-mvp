import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase/admin'
import { codiProvider } from '@/lib/proveedores/codi'
import * as crypto from 'crypto'

export async function POST(request: NextRequest) {
    try {
        const {
            estacionId,
            bombaId,
            despachadorId,
            turnoId,
            montoCentavos,
            celular,
            canal = 'notificacion',
        } = await request.json()

        if (
            !estacionId ||
            !bombaId ||
            !despachadorId ||
            !turnoId ||
            !montoCentavos ||
            !celular
        ) {
            return NextResponse.json(
                { error: 'Faltan campos requeridos' },
                { status: 400 }
            )
        }

        // Verificar límite de cobro de la estación
        const estacionDoc = await db
            .collection('estaciones')
            .doc(estacionId)
            .get()
        const estacion = estacionDoc.data()

        if (montoCentavos > (estacion?.limiteCobroCentavos || 500000)) {
            return NextResponse.json(
                {
                    error: `El monto supera el límite de $${((estacion?.limiteCobroCentavos || 500000) / 100).toFixed(2)
                        }`,
                },
                { status: 400 }
            )
        }

        // Generar hash del celular (SHA-256)
        const celularHash = crypto
            .createHash('sha256')
            .update(celular)
            .digest('hex')
        const celularUltimos4 = celular.slice(-4)

        // Generar referencia única
        const referencia = `REF-${Date.now()}-${Math.random()
            .toString(36)
            .substring(2, 9)
            .toUpperCase()}`

        // Crear cobro en Firestore
        const cobroRef = await db.collection('cobros').add({
            estacionId,
            bombaId,
            despachadorId,
            turnoId,
            montoCentavos,
            celularHash,
            celularUltimos4,
            canal,
            estado: 'ENVIADO',
            referencia,
            facturado: false,
            creadoEn: new Date().toISOString(),
        })

        // Registrar evento
        await db.collection('eventos').add({
            entidad: 'cobro',
            entidadId: cobroRef.id,
            tipo: 'cobro_creado',
            payload: {
                montoCentavos,
                celularUltimos4,
                canal,
                referencia,
            },
            creadoEn: new Date().toISOString(),
        })

        // Enviar solicitud CoDi (simulado)
        await codiProvider.crearCobro({
            montoCentavos,
            celular,
            referencia,
        })

        return NextResponse.json({
            id: cobroRef.id,
            referencia,
            montoCentavos,
            celularUltimos4,
            estado: 'ENVIADO',
        })
    } catch (error) {
        console.error('Error en POST /api/v1/cobros:', error)
        return NextResponse.json(
            { error: 'Error interno del servidor' },
            { status: 500 }
        )
    }
}
