import * as bcrypt from 'bcrypt'
import type { Firestore } from 'firebase-admin/firestore'
import { ESTACION_ID, LIMITE_COBRO_CENTAVOS } from '../dominio/constantes'

/** Datos del demo: Gasolinera Texcoco, bombas 1–4, despachador Luis y gerente Juan (PIN 1234). */
export async function sembrar(db: Firestore): Promise<void> {
    const ahora = new Date().toISOString()
    const estacion = db.collection('estaciones').doc(ESTACION_ID)

    await estacion.set({
        nombreComercial: 'Gasolinera Texcoco',
        limiteCobroCentavos: LIMITE_COBRO_CENTAVOS,
        clabe: '012180001234567890', // simulada
        codiValidada: true,
        creadaEn: ahora,
    })
    for (const numero of [1, 2, 3, 4]) {
        await estacion.collection('bombas').doc(String(numero)).set({ numero, activa: true, creadaEn: ahora })
    }
    const acceso = { pinHash: await bcrypt.hash('1234', 10), intentos: 0, bloqueadoHasta: null, creadoEn: ahora }
    await estacion.collection('despachadores').doc('desp-luis').set({ nombre: 'Luis', ...acceso })
    await estacion.collection('gerentes').doc('ger-juan').set({ nombre: 'Juan', ...acceso })
    await db.collection('eventos').add({
        entidad: 'sistema',
        entidadId: 'seed',
        tipo: 'seed_completado',
        payload: { estacionId: ESTACION_ID },
        creadoEn: ahora,
    })
}
