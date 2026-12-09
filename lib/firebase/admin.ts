import * as admin from 'firebase-admin'
import { BaseMemoria } from '../datos/memoria'
import { sembrar } from '../datos/semilla'

type Firestore = admin.firestore.Firestore

// En globalThis para que todas las rutas (y las recargas de `next dev`) compartan la misma base.
const g = globalThis as typeof globalThis & { __cargakeyDb?: Promise<Firestore> }

async function conectar(): Promise<Firestore> {
    const projectId = process.env.FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    const tieneLlave = projectId && clientEmail && privateKey

    // K_SERVICE: corriendo en Firebase App Hosting, que ya trae sus credenciales.
    if (tieneLlave || process.env.K_SERVICE) {
        if (!admin.apps.length) {
            admin.initializeApp(
                tieneLlave ? { credential: admin.credential.cert({ projectId, clientEmail, privateKey }) } : undefined
            )
            admin.firestore().settings({ ignoreUndefinedProperties: true })
        }
        return admin.firestore()
    }

    if (process.env.NODE_ENV === 'production' && process.env.MODO_LOCAL !== 'true') {
        throw new Error('Faltan las variables FIREBASE_* (o MODO_LOCAL=true para usar datos en memoria)')
    }
    console.warn('[CargaKey] Sin Firebase: usando datos en memoria (se pierden al reiniciar)')
    const memoria = new BaseMemoria() as unknown as Firestore
    await sembrar(memoria)
    return memoria
}

/** Firestore real si hay credenciales; si no, una base en memoria con los datos del demo. */
export function obtenerDb(): Promise<Firestore> {
    g.__cargakeyDb ??= conectar().catch((error) => {
        g.__cargakeyDb = undefined
        throw error
    })
    return g.__cargakeyDb
}
