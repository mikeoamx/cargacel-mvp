#!/usr/bin/env tsx
import * as dotenv from 'dotenv'
import { resolve } from 'path'
import { obtenerDb } from '../lib/firebase/admin'
import { sembrar } from '../lib/datos/semilla'

dotenv.config({ path: resolve(process.cwd(), '.env.local') })

async function main() {
    if (!process.env.FIREBASE_PROJECT_ID) {
        console.log('No hay credenciales de Firebase en .env.local: no hace falta seed,')
        console.log('en modo local la app carga los datos del demo al arrancar.')
        return
    }
    await sembrar(await obtenerDb())
    console.log('Seed listo: Gasolinera Texcoco, bombas 1–4, despachador Luis y gerente Juan (PIN 1234)')
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('Error en seed:', error)
        process.exit(1)
    })
