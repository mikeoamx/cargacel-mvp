import { describe, expect, it } from 'vitest'
import { calcularCorte, generarCsv, medianaSegundos, porcentajeAutorizacion } from './corte'
import { estaBloqueado, registrarIntento } from './pin'
import type { CobroVista, ContingenciaVista } from './tipos'

const c = (cambios: Partial<CobroVista>): CobroVista => ({
    id: '1',
    estacionId: 'e',
    estacionNombre: 'Gasolinera',
    bombaId: '2',
    despachadorId: 'd',
    montoCentavos: 10000,
    celularUltimos4: '5678',
    canal: 'notificacion',
    estado: 'AUTORIZADO',
    referencia: 'CC-1',
    creadoEn: '2026-12-09T18:00:00.000Z',
    autorizadoEn: '2026-12-09T18:00:10.000Z',
    facturado: false,
    ...cambios,
})

describe('corte', () => {
    const cobros = [
        c({ montoCentavos: 50000 }),
        c({ montoCentavos: 30000, canal: 'qr', estado: 'CONCILIADO', autorizadoEn: '2026-12-09T18:00:30.000Z' }),
        c({ montoCentavos: 45000, canal: 'tangem', autorizadoEn: '2026-12-09T18:00:40.000Z' }),
        c({ estado: 'RECHAZADO' }),
        c({ estado: 'EXPIRADO' }),
        c({ estado: 'ENVIADO' }),
    ]
    it('suma por canal y cuenta el resto', () => {
        const contingencia = { montoCentavos: 20000 } as ContingenciaVista
        expect(calcularCorte(cobros, [contingencia])).toEqual({
            autorizados: {
                cantidad: 3,
                totalCentavos: 125000,
                porCanal: { notificacion: 50000, qr: 30000, tangem: 45000 },
            },
            rechazados: 1,
            expirados: 1,
            enEspera: 1,
            contingencias: { cantidad: 1, totalCentavos: 20000 },
        })
    })
    it('porcentaje sobre los terminados, sin contar los que esperan', () => {
        expect(porcentajeAutorizacion(cobros)).toBe(60)
        expect(porcentajeAutorizacion([])).toBeNull()
    })
    it('mediana de segundos', () => {
        expect(medianaSegundos(cobros)).toBe(30)
        expect(medianaSegundos(cobros.slice(0, 2))).toBe(20)
        expect(medianaSegundos([])).toBeNull()
    })
    it('CSV con celular enmascarado', () => {
        const csv = generarCsv([cobros[0]])
        expect(csv).toContain('"****5678"')
        expect(csv).toContain('"500.00"')
    })
})

describe('PIN', () => {
    const ahora = new Date('2026-12-09T18:00:00Z')
    it('bloquea 5 minutos al tercer error seguido', () => {
        let e = { intentos: 0, bloqueadoHasta: null as string | null }
        e = registrarIntento(e, false, ahora)
        e = registrarIntento(e, false, ahora)
        expect(estaBloqueado(e, ahora)).toBe(false)
        e = registrarIntento(e, false, ahora)
        expect(estaBloqueado(e, ahora)).toBe(true)
        expect(estaBloqueado(e, new Date(ahora.getTime() + 5 * 60_000))).toBe(false)
    })
    it('un acierto reinicia la cuenta', () => {
        expect(registrarIntento({ intentos: 2, bloqueadoHasta: null }, true, ahora).intentos).toBe(0)
    })
})
