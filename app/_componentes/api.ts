'use client'

import { useEffect, useState } from 'react'

/** No se pudo llegar al servidor (a diferencia de un error que el servidor sí contestó). */
export class ErrorRed extends Error {}

export class ErrorServidor extends Error {
    constructor(readonly status: number, mensaje: string) {
        super(mensaje)
    }
}

export async function pedir<T>(url: string, cuerpo?: unknown): Promise<T> {
    let r: Response
    try {
        r = await fetch(url, {
            method: cuerpo === undefined ? 'GET' : 'POST',
            headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
            body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
            signal: AbortSignal.timeout(15_000),
        })
    } catch {
        throw new ErrorRed('Sin conexión')
    }
    const json = await r.json().catch(() => null)
    if (!r.ok) throw new ErrorServidor(r.status, json?.error ?? 'Algo salió mal. Intenta de nuevo')
    return json as T
}

export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : 'Algo salió mal')

/** Escucha un canal de eventos del servidor. Se reconecta solo si se cae la red. */
export function useEventos<T>(url: string | null): { datos: T | null; noExiste: boolean } {
    const [estado, setEstado] = useState<{ url: string | null; datos: T | null; noExiste: boolean }>({
        url: null,
        datos: null,
        noExiste: false,
    })
    useEffect(() => {
        if (!url) return
        const canal = new EventSource(url)
        canal.onmessage = (e) => setEstado({ url, datos: JSON.parse(e.data), noExiste: false })
        canal.onerror = () => {
            // CLOSED: el servidor contestó con un error y el navegador ya no reintenta.
            if (canal.readyState === EventSource.CLOSED) {
                setEstado((previo) => ({ url, datos: previo.url === url ? previo.datos : null, noExiste: true }))
            }
        }
        return () => canal.close()
    }, [url])
    return estado.url === url ? estado : { datos: null, noExiste: false }
}
