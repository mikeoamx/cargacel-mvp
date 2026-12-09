import { describe, expect, it } from 'vitest'
import { transicion, validarMonto, type CobroEstado, type EventoCobro } from './cobro'
import type { EstadoCobro } from './tipos'

const inicio = new Date('2026-12-09T18:00:00Z')
const despues = (segundos: number) => new Date(inicio.getTime() + segundos * 1000)
const cobro = (cambios: Partial<CobroEstado> = {}): CobroEstado => ({
    estado: 'ENVIADO',
    canal: 'notificacion',
    creadoEn: inicio.toISOString(),
    ...cambios,
})
const EVENTOS: EventoCobro[] = [
    { tipo: 'enviar' },
    { tipo: 'mostrar_qr' },
    { tipo: 'iniciar_cargo' },
    { tipo: 'cancelar_cargo' },
    { tipo: 'autorizar', claveRastreo: 'SPEI1' },
    { tipo: 'rechazar' },
    { tipo: 'expirar' },
    { tipo: 'conciliar' },
]
const PERMITIDOS: Record<EstadoCobro, string[]> = {
    CREADO: ['enviar'],
    ENVIADO: ['mostrar_qr', 'iniciar_cargo', 'cancelar_cargo', 'autorizar', 'rechazar'],
    AUTORIZADO: ['conciliar'],
    RECHAZADO: [],
    EXPIRADO: [],
    CONCILIADO: [],
}

describe('transicion', () => {
    for (const estado of Object.keys(PERMITIDOS) as EstadoCobro[]) {
        for (const evento of EVENTOS) {
            const permitido = PERMITIDOS[estado].includes(evento.tipo)
            it(`${estado} + ${evento.tipo} → ${permitido ? 'ok' : 'error'}`, () => {
                expect(transicion(cobro({ estado }), evento, despues(5)).ok).toBe(permitido)
            })
        }
    }

    it('autorizar guarda la clave de rastreo y la hora', () => {
        const r = transicion(cobro(), { tipo: 'autorizar', claveRastreo: 'SPEI1' }, despues(20))
        expect(r.ok && r.cobro).toMatchObject({
            estado: 'AUTORIZADO',
            claveRastreo: 'SPEI1',
            autorizadoEn: despues(20).toISOString(),
        })
    })
    it('a los 119 s sigue vigente y a los 120 s expira', () => {
        expect(transicion(cobro(), { tipo: 'expirar' }, despues(119)).ok).toBe(false)
        expect(transicion(cobro(), { tipo: 'autorizar', claveRastreo: 'X' }, despues(119)).ok).toBe(true)
        expect(transicion(cobro(), { tipo: 'expirar' }, despues(120)).ok).toBe(true)
        expect(transicion(cobro(), { tipo: 'autorizar', claveRastreo: 'X' }, despues(120)).ok).toBe(false)
    })
    it('el QR cambia el canal de CoDi, pero no el de Tangem', () => {
        const codi = transicion(cobro(), { tipo: 'mostrar_qr' }, despues(50))
        const tangem = transicion(cobro({ canal: 'tangem' }), { tipo: 'mostrar_qr' }, despues(50))
        expect(codi.ok && codi.cobro.canal).toBe('qr')
        expect(tangem.ok && tangem.cobro.canal).toBe('tangem')
    })
    it('con un cargo en curso no se rechaza, no expira y no se cobra otra vez', () => {
        const c = cobro({ canal: 'tangem', cargoEnCurso: true })
        expect(transicion(c, { tipo: 'iniciar_cargo' }, despues(5)).ok).toBe(false)
        expect(transicion(c, { tipo: 'rechazar' }, despues(5)).ok).toBe(false)
        expect(transicion(c, { tipo: 'expirar' }, despues(130)).ok).toBe(false)
        expect(transicion(c, { tipo: 'autorizar', claveRastreo: 'VISA1' }, despues(130)).ok).toBe(true)
    })
})

describe('validarMonto', () => {
    it.each([1, 50000, 500000])('acepta %s centavos', (m) => expect(validarMonto(m, 500000)).toBeNull())
    it.each([0, -1, 1.5, NaN, Infinity, '500', null, 500001])('rechaza %s', (m) => {
        expect(validarMonto(m, 500000)).not.toBeNull()
    })
    it('el mensaje dice el límite', () => expect(validarMonto(500001, 500000)).toContain('$5,000.00'))
})
