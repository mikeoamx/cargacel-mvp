import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase/admin'
import * as bcrypt from 'bcrypt'

export async function POST(request: NextRequest) {
    try {
        const { estacionId, pin, bombaId } = await request.json()

        if (!estacionId || !pin || !bombaId) {
            return NextResponse.json(
                { error: 'Faltan campos requeridos' },
                { status: 400 }
            )
        }

        // Buscar despachadores de la estación
        const despachadoresSnapshot = await db
            .collection('estaciones')
            .doc(estacionId)
            .collection('despachadores')
            .get()

        let despachadorAutenticado = null

        for (const doc of despachadoresSnapshot.docs) {
            const despachador = { id: doc.id, ...doc.data() }

            // Verificar si está bloqueado
            if (
                despachador.bloqueadoHasta &&
                new Date(despachador.bloqueadoHasta) > new Date()
            ) {
                continue
            }

            // Verificar PIN
            const pinValido = await bcrypt.compare(pin, despachador.pinHash)
            if (pinValido) {
                despachadorAutenticado = despachador
                break
            }
        }

        if (!despachadorAutenticado) {
            // Incrementar intentos y bloquear si es necesario
            // (implementación completa en otra tarea)
            return NextResponse.json(
                { error: 'PIN incorrecto' },
                { status: 401 }
            )
        }

        // Crear turno
        const turnoRef = await db
            .collection('estaciones')
            .doc(estacionId)
            .collection('turnos')
            .add({
                despachadorId: despachadorAutenticado.id,
                bombaId,
                inicio: new Date().toISOString(),
            })

        // Registrar evento
        await db.collection('eventos').add({
            entidad: 'turno',
            entidadId: turnoRef.id,
            tipo: 'turno_iniciado',
            payload: {
                estacionId,
                despachadorId: despachadorAutenticado.id,
                bombaId,
            },
            creadoEn: new Date().toISOString(),
        })

        return NextResponse.json({
            turnoId: turnoRef.id,
            despachador: {
                id: despachadorAutenticado.id,
                nombre: despachadorAutenticado.nombre,
            },
            bombaId,
        })
    } catch (error) {
        console.error('Error en POST /api/v1/sesiones:', error)
        return NextResponse.json(
            { error: 'Error interno del servidor' },
            { status: 500 }
        )
    }
}
