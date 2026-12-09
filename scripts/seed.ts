#!/usr/bin/env tsx
import * as dotenv from 'dotenv'
import { resolve } from 'path'
import * as bcrypt from 'bcrypt'

// Cargar variables de entorno
dotenv.config({ path: resolve(process.cwd(), '.env.local') })

import { db } from '../lib/firebase/admin'

async function seed() {
    console.log('🌱 Iniciando seed de datos...')

    try {
        // 1. Crear estación "Gasolinera Texcoco"
        const estacionId = 'gasolinera-texcoco'
        const estacionRef = db.collection('estaciones').doc(estacionId)

        await estacionRef.set({
            nombreComercial: 'Gasolinera Texcoco',
            limiteCobroCentavos: 500000, // $5,000 MXN
            clabe: '012180001234567890', // CLABE simulada
            codiValidada: true,
            creadaEn: new Date().toISOString(),
        })
        console.log('✅ Estación creada:', estacionId)

        // 2. Crear bombas 1-4
        const bombas = [1, 2, 3, 4]
        for (const numero of bombas) {
            await estacionRef.collection('bombas').doc(numero.toString()).set({
                numero,
                activa: true,
                creadaEn: new Date().toISOString(),
            })
            console.log(`✅ Bomba ${numero} creada`)
        }

        // 3. Crear despachador "Luis" con PIN 1234
        const pinHash = await bcrypt.hash('1234', 10)
        const despachadorId = 'desp-luis'

        await estacionRef.collection('despachadores').doc(despachadorId).set({
            nombre: 'Luis',
            pinHash,
            intentos: 0,
            bloqueadoHasta: null,
            creadoEn: new Date().toISOString(),
        })
        console.log('✅ Despachador "Luis" creado con PIN 1234 (hash)')

        // 4. Crear evento de seed
        await db.collection('eventos').add({
            entidad: 'sistema',
            entidadId: 'seed',
            tipo: 'seed_completado',
            payload: {
                estacionId,
                bombas: bombas.length,
                despachadores: 1,
            },
            creadoEn: new Date().toISOString(),
        })
        console.log('✅ Evento de seed registrado')

        console.log('\n🎉 Seed completado exitosamente!')
        console.log('\nDatos creados:')
        console.log(`- Estación: Gasolinera Texcoco (${estacionId})`)
        console.log('- Bombas: 1, 2, 3, 4')
        console.log('- Despachador: Luis (PIN: 1234)')

    } catch (error) {
        console.error('❌ Error en seed:', error)
        process.exit(1)
    }
}

// Ejecutar seed
seed()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('❌ Error fatal:', error)
        process.exit(1)
    })
