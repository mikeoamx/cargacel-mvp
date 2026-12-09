import { NextResponse } from 'next/server'
import { obtenerDb } from '@/lib/firebase/admin'
import { ErrorApi, idValido, ruta } from '@/lib/servidor/api'

export const dynamic = 'force-dynamic'

/** Lo que la App Bomba necesita antes de entrar: nombres y bombas, nunca los PIN. */
export const GET = ruta(async (_request, { params }) => {
    const db = await obtenerDb()
    const ref = db.collection('estaciones').doc(idValido(params.id, 'estación'))
    const [estacion, bombas, despachadores] = await Promise.all([
        ref.get(),
        ref.collection('bombas').get(),
        ref.collection('despachadores').get(),
    ])
    if (!estacion.exists) throw new ErrorApi(404, 'Estación no encontrada')
    return NextResponse.json({
        id: estacion.id,
        nombreComercial: estacion.data()!.nombreComercial,
        bombas: bombas.docs
            .filter((d) => d.data().activa)
            .map((d) => d.id)
            .sort((a, b) => Number(a) - Number(b)),
        despachadores: despachadores.docs.map((d) => ({ id: d.id, nombre: d.data().nombre })),
    })
})
