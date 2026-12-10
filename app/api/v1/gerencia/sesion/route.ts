import { NextResponse } from 'next/server'
import { obtenerDb } from '@/lib/firebase/admin'
import { COOKIE_GERENTE, crearSesionGerente, DURACION_GERENTE_S, revisarPin } from '@/lib/servidor/acceso'
import { idValido, leerJson, pinDe, ruta } from '@/lib/servidor/api'

const COOKIE = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/v1',
} as const

/** El gerente entra al portal con su PIN. */
export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const estacionId = idValido(cuerpo.estacionId, 'estacionId')
    const gerenteId = idValido(cuerpo.gerenteId, 'gerenteId')
    const pin = pinDe(cuerpo)

    const db = await obtenerDb()
    const ref = db.collection('estaciones').doc(estacionId).collection('gerentes').doc(gerenteId)
    const acceso = await db.runTransaction((tx) => revisarPin(db, tx, ref, pin, 'gerente', estacionId))
    if (acceso.error) throw acceso.error

    const respuesta = NextResponse.json({ nombre: acceso.nombre })
    respuesta.cookies.set(COOKIE_GERENTE, crearSesionGerente(estacionId, gerenteId), {
        ...COOKIE,
        maxAge: DURACION_GERENTE_S,
    })
    return respuesta
})

/** Salir del portal. */
export const DELETE = ruta(async () => {
    const respuesta = NextResponse.json({})
    respuesta.cookies.set(COOKIE_GERENTE, '', { ...COOKIE, maxAge: 0 })
    return respuesta
})
