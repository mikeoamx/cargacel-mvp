import { afterEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { sse } from '@/lib/servidor/api'

afterEach(() => {
    vi.useRealTimers()
})

it('cierra la conexión antes de los 5 minutos y limpia, para que el navegador se reconecte', async () => {
    vi.useFakeTimers()
    const limpiar = vi.fn()
    const r = sse(new NextRequest('http://localhost/x'), (enviar) => {
        enviar({ a: 1 })
        return limpiar
    })
    const lector = r.body!.getReader()
    const texto = new TextDecoder()
    expect(texto.decode((await lector.read()).value)).toBe('retry: 1000\n\n')
    expect(texto.decode((await lector.read()).value)).toBe('data: {"a":1}\n\n')
    await vi.advanceTimersByTimeAsync(5 * 60_000 - 1)
    expect(limpiar).toHaveBeenCalledTimes(1)
    let fin = await lector.read()
    while (!fin.done) fin = await lector.read()
    expect(fin.done).toBe(true)
})
