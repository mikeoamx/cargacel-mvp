// Pruebas de verificación HMAC para webhooks

import { describe, it, expect } from 'vitest'
import { generarFirmaHMAC, verificarFirmaHMAC } from './hmac'

describe('Verificación HMAC de webhooks', () => {
    const secretPrueba = 'mi-secreto-super-seguro-123'
    const payloadPrueba = JSON.stringify({
        referencia: 'REF-123456',
        estado: 'AUTORIZADO',
        claveRastreo: 'SPEI-789',
        timestamp: '2024-01-15T10:30:00Z',
    })

    describe('generarFirmaHMAC', () => {
        it('debe generar una firma HMAC válida', () => {
            const firma = generarFirmaHMAC(payloadPrueba, secretPrueba)

            expect(firma).toBeDefined()
            expect(firma).toHaveLength(64) // SHA-256 produce 64 caracteres hex
            expect(firma).toMatch(/^[a-f0-9]{64}$/) // Solo caracteres hexadecimales
        })

        it('debe generar la misma firma para el mismo payload y secreto', () => {
            const firma1 = generarFirmaHMAC(payloadPrueba, secretPrueba)
            const firma2 = generarFirmaHMAC(payloadPrueba, secretPrueba)

            expect(firma1).toBe(firma2)
        })

        it('debe generar firmas diferentes para payloads diferentes', () => {
            const payload1 = JSON.stringify({ id: 1 })
            const payload2 = JSON.stringify({ id: 2 })

            const firma1 = generarFirmaHMAC(payload1, secretPrueba)
            const firma2 = generarFirmaHMAC(payload2, secretPrueba)

            expect(firma1).not.toBe(firma2)
        })

        it('debe generar firmas diferentes para secretos diferentes', () => {
            const firma1 = generarFirmaHMAC(payloadPrueba, 'secreto-1')
            const firma2 = generarFirmaHMAC(payloadPrueba, 'secreto-2')

            expect(firma1).not.toBe(firma2)
        })
    })

    describe('verificarFirmaHMAC', () => {
        it('debe verificar una firma válida correctamente', () => {
            const firma = generarFirmaHMAC(payloadPrueba, secretPrueba)
            const esValida = verificarFirmaHMAC(payloadPrueba, firma, secretPrueba)

            expect(esValida).toBe(true)
        })

        it('debe rechazar una firma inválida', () => {
            const firmaInvalida = 'firma-completamente-falsa-123456789abcdef0123456789abcdef0123456789abcdef'
            const esValida = verificarFirmaHMAC(
                payloadPrueba,
                firmaInvalida,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar una firma con secreto incorrecto', () => {
            const firma = generarFirmaHMAC(payloadPrueba, secretPrueba)
            const esValida = verificarFirmaHMAC(
                payloadPrueba,
                firma,
                'secreto-incorrecto'
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar una firma modificada (ataque de manipulación)', () => {
            const firma = generarFirmaHMAC(payloadPrueba, secretPrueba)
            // Cambiar un carácter de la firma
            const firmaModificada = firma.substring(0, 32) + 'x' + firma.substring(33)

            const esValida = verificarFirmaHMAC(
                payloadPrueba,
                firmaModificada,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar cuando el payload es modificado', () => {
            const firma = generarFirmaHMAC(payloadPrueba, secretPrueba)
            const payloadModificado = JSON.stringify({
                referencia: 'REF-HACKEADO',
                estado: 'AUTORIZADO',
                claveRastreo: 'SPEI-789',
                timestamp: '2024-01-15T10:30:00Z',
            })

            const esValida = verificarFirmaHMAC(
                payloadModificado,
                firma,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar firmas de longitud incorrecta', () => {
            const firmaCorta = 'abc123'
            const esValida = verificarFirmaHMAC(
                payloadPrueba,
                firmaCorta,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar firma vacía', () => {
            const esValida = verificarFirmaHMAC(payloadPrueba, '', secretPrueba)

            expect(esValida).toBe(false)
        })

        it('debe manejar payloads vacíos correctamente', () => {
            const payloadVacio = ''
            const firma = generarFirmaHMAC(payloadVacio, secretPrueba)
            const esValida = verificarFirmaHMAC(payloadVacio, firma, secretPrueba)

            expect(esValida).toBe(true)
        })
    })

    describe('Casos de integración con webhooks CoDi', () => {
        it('debe validar un webhook de autorización CoDi', () => {
            const webhookPayload = JSON.stringify({
                referencia: 'CODI-2024-001',
                estado: 'AUTORIZADO',
                claveRastreo: '20240115STP1234567890',
                montoCentavos: 50000,
                timestamp: '2024-01-15T10:35:42.123Z',
            })

            const firma = generarFirmaHMAC(webhookPayload, secretPrueba)
            const esValida = verificarFirmaHMAC(
                webhookPayload,
                firma,
                secretPrueba
            )

            expect(esValida).toBe(true)
        })

        it('debe rechazar un webhook con firma incorrecta (ataque)', () => {
            const webhookPayload = JSON.stringify({
                referencia: 'CODI-2024-001',
                estado: 'AUTORIZADO',
                claveRastreo: '20240115STP1234567890',
                montoCentavos: 50000,
                timestamp: '2024-01-15T10:35:42.123Z',
            })

            // Firma generada con un secreto diferente (simula un atacante)
            const firmaAtacante = generarFirmaHMAC(
                webhookPayload,
                'secreto-del-atacante'
            )

            const esValida = verificarFirmaHMAC(
                webhookPayload,
                firmaAtacante,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })

        it('debe rechazar un webhook con payload adulterado', () => {
            const webhookOriginal = JSON.stringify({
                referencia: 'CODI-2024-001',
                estado: 'AUTORIZADO',
                claveRastreo: '20240115STP1234567890',
                montoCentavos: 50000,
                timestamp: '2024-01-15T10:35:42.123Z',
            })

            const firma = generarFirmaHMAC(webhookOriginal, secretPrueba)

            // Atacante intenta cambiar el monto después de obtener la firma
            const webhookAdulterado = JSON.stringify({
                referencia: 'CODI-2024-001',
                estado: 'AUTORIZADO',
                claveRastreo: '20240115STP1234567890',
                montoCentavos: 1, // Cambió de 50000 a 1 centavo
                timestamp: '2024-01-15T10:35:42.123Z',
            })

            const esValida = verificarFirmaHMAC(
                webhookAdulterado,
                firma,
                secretPrueba
            )

            expect(esValida).toBe(false)
        })
    })
})
