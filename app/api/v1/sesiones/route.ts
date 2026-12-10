import { NextResponse } from 'next/server'
import type { Turno } from '@/lib/dominio/tipos'
import { obtenerDb } from '@/lib/firebase/admin'
import { revisarPin } from '@/lib/servidor/acceso'
import { ErrorApi, idValido, leerJson, pinDe, ruta } from '@/lib/servidor/api'
import { registrarEvento } from '@/lib/servidor/cobros'

export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const estacionId = idValido(cuerpo.estacionId, 'estacionId')
    const despachadorId = idValido(cuerpo.despachadorId, 'despachadorId')
    const bombaId = idValido(cuerpo.bombaId, 'bombaId')
    const pin = pinDe(cuerpo)

    const db = await obtenerDb()
    const estacion = db.collection('estaciones').doc(estacionId)
    const refDespachador = estacion.collection('despachadores').doc(despachadorId)

    // Los intentos fallidos también se guardan, así que el error se lanza fuera de la transacción.
    const resultado = await db.runTransaction(async (tx) => {
        const bomba = await tx.get(estacion.collection('bombas').doc(bombaId))
        const turnos = await tx.get(estacion.collection('turnos').where('despachadorId', '==', despachadorId))
        if (!bomba.exists || !bomba.data()!.activa) return { error: new ErrorApi(400, 'La bomba no está activa') }
        const acceso = await revisarPin(db, tx, refDespachador, pin, 'despachador', estacionId)
        if (acceso.error) return { error: acceso.error }

        // Si el despachador ya tiene un turno abierto (recargó la página), lo continúa.
        const previo = turnos.docs.find((d) => !(d.data() as Turno).fin)
        if (previo) {
            tx.update(previo.ref, { bombaId })
            return { turnoId: previo.id, nombre: acceso.nombre }
        }
        const turno = estacion.collection('turnos').doc()
        tx.create(turno, { despachadorId, despachadorNombre: acceso.nombre, bombaId, inicio: new Date().toISOString() })
        registrarEvento(db, tx, 'turno', turno.id, 'turno_iniciado', { estacionId, despachadorId, bombaId })
        return { turnoId: turno.id, nombre: acceso.nombre }
    })

    if (resultado.error) throw resultado.error
    return NextResponse.json({
        turnoId: resultado.turnoId,
        despachador: { id: despachadorId, nombre: resultado.nombre },
        bombaId,
    })
})
