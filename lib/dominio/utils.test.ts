import { describe, it, expect } from 'vitest'
import {
    formatearCelular,
    formatearMonto,
    validarCelular,
    validarRFC,
    validarCP,
    generarReferencia,
} from './utils'
import { hashCelular } from './celular'

describe('hashCelular', () => {
    it('genera hash y extrae últimos 4 dígitos', () => {
        const result = hashCelular('5551234567')
        expect(result.hash).toHaveLength(64) // SHA-256
        expect(result.ultimos4).toBe('4567')
    })

    it('limpia caracteres no numéricos', () => {
        const result = hashCelular('(555) 123-4567')
        expect(result.ultimos4).toBe('4567')
    })
})

describe('formatearCelular', () => {
    it('formatea con asteriscos', () => {
        expect(formatearCelular('1234')).toBe('55 •••• 1234')
    })
})

describe('formatearMonto', () => {
    it('formatea centavos a pesos mexicanos', () => {
        expect(formatearMonto(123456)).toBe('$1,234.56')
        expect(formatearMonto(50000)).toBe('$500.00')
    })
})

describe('validarCelular', () => {
    it('acepta 10 dígitos', () => {
        expect(validarCelular('5551234567')).toBe(true)
    })

    it('rechaza números incorrectos', () => {
        expect(validarCelular('555123')).toBe(false)
        expect(validarCelular('55512345678')).toBe(false)
    })

    it('acepta con formato', () => {
        expect(validarCelular('(555) 123-4567')).toBe(true)
    })
})

describe('validarRFC', () => {
    it('acepta RFCs válidos', () => {
        expect(validarRFC('XAXX010101000')).toBe(true)
        expect(validarRFC('XAXX010101')).toBe(false)
    })
})

describe('validarCP', () => {
    it('acepta códigos postales de 5 dígitos', () => {
        expect(validarCP('01234')).toBe(true)
        expect(validarCP('123')).toBe(false)
    })
})

describe('generarReferencia', () => {
    it('genera referencia única con formato CC-', () => {
        const ref = generarReferencia()
        expect(ref).toMatch(/^CC-[A-Z0-9]+-[A-Z0-9]+$/)
    })

    it('genera referencias diferentes', () => {
        const ref1 = generarReferencia()
        const ref2 = generarReferencia()
        expect(ref1).not.toBe(ref2)
    })
})
