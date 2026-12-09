import { NextResponse } from 'next/server'
import * as bcrypt from 'bcrypt'
import { estaBloqueado, registrarIntento } from '@/lib/dominio/pin'
import type { Despachador, Turno } from '@/lib/dominio/tipos'
import { obtenerDb } from '@/lib/firebase/admin'
import { ErrorApi, idValido, leerJson, ruta } from '@/lib/servidor/api'
import { registrarEvento } from '@/lib/servidor/cobros'

export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const estacionId = idValido(cuerpo.estacionId, 'estacionId')
    const despachadorId = idValido(cuerpo.despachadorId, 'despachadorId')
    const bombaId = idValido(cuerpo.bombaId, 'bombaId')
    const pin = String(cuerpo.pin ?? '')
    if (!/^\d{4}$/.test(pin)) throw new ErrorApi(400, 'El PIN tiene 4 dígitos')

    const db = await obtenerDb()
    const estacion = db.collection('estaciones').doc(estacionId)
    const refDespachador = estacion.collection('despachadores').doc(despachadorId)

    // Los intentos fallidos también se guardan, así que el error se lanza fuera de la transacción.
    const resultado = await db.runTransaction(async (tx) => {
        const doc = await tx.get(refDespachador)
        const bomba = await tx.get(estacion.collection('bombas').doc(bombaId))
        if (!doc.exists) return { error: new ErrorApi(401, 'PIN incorrecto') }
        if (!bomba.exists || !bomba.data()!.activa) return { error: new ErrorApi(400, 'La bomba no está activa') }

        const despachador = doc.data() as Despachador
        const ahora = new Date()
        if (estaBloqueado(despachador, ahora)) {
            const minutos = Math.ceil((new Date(despachador.bloqueadoHasta!).getTime() - ahora.getTime()) / 60_000)
            return { error: new ErrorApi(423, `Demasiados intentos. Espera ${minutos} min`) }
        }
        const turnos = await tx.get(estacion.collection('turnos').where('despachadorId', '==', despachadorId))
        const pinValido = await bcrypt.compare(pin, despachador.pinHash)
        const intento = registrarIntento(despachador, pinValido, ahora)
        tx.update(refDespachador, { ...intento })
        if (!pinValido) {
            if (!intento.bloqueadoHasta) return { error: new ErrorApi(401, 'PIN incorrecto') }
            registrarEvento(db, tx, 'despachador', despachadorId, 'pin_bloqueado', { estacionId })
            return { error: new ErrorApi(423, 'Demasiados intentos. Espera 5 min') }
        }

        // Si el despachador ya tiene un turno abierto (recargó la página), lo continúa.
        const previo = turnos.docs.find((d) => !(d.data() as Turno).fin)
        if (previo) {
            tx.update(previo.ref, { bombaId })
            return { turnoId: previo.id, nombre: despachador.nombre }
        }
        const turno = estacion.collection('turnos').doc()
        tx.create(turno, { despachadorId, despachadorNombre: despachador.nombre, bombaId, inicio: ahora.toISOString() })
        registrarEvento(db, tx, 'turno', turno.id, 'turno_iniciado', { estacionId, despachadorId, bombaId })
        return { turnoId: turno.id, nombre: despachador.nombre }
    })

    if (resultado.error) throw resultado.error
    return NextResponse.json({
        turnoId: resultado.turnoId,
        despachador: { id: despachadorId, nombre: resultado.nombre },
        bombaId,
    })
})
