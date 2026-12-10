import { NextRequest, NextResponse } from 'next/server'

export class ErrorApi extends Error {
    constructor(readonly status: number, mensaje: string) {
        super(mensaje)
    }
}

type Contexto = { params: Record<string, string> }
type Manejador = (request: NextRequest, contexto: Contexto) => Promise<Response>

/** Convierte los ErrorApi en respuestas JSON y oculta los detalles de cualquier otro error. */
export function ruta(manejador: Manejador) {
    return async (request: NextRequest, contexto: any): Promise<Response> => {
        try {
            return await manejador(request, contexto)
        } catch (error) {
            if (error instanceof ErrorApi) {
                return NextResponse.json({ error: error.message }, { status: error.status })
            }
            console.error(`Error en ${request.method} ${request.nextUrl.pathname}:`, error)
            return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
        }
    }
}

export async function leerJson(request: NextRequest): Promise<Record<string, any>> {
    const cuerpo = await request.json().catch(() => null)
    if (!cuerpo || typeof cuerpo !== 'object') throw new ErrorApi(400, 'El cuerpo debe ser JSON')
    return cuerpo
}

/** Id de documento seguro: sin diagonales, para que no pueda apuntar a otra ruta de Firestore. */
export function idValido(valor: unknown, campo: string): string {
    if (typeof valor !== 'string' || !/^[\w-]{1,128}$/.test(valor)) {
        throw new ErrorApi(400, `Falta o es inválido: ${campo}`)
    }
    return valor
}

export function pinDe(cuerpo: Record<string, any>): string {
    const pin = String(cuerpo.pin ?? '')
    if (!/^\d{4}$/.test(pin)) throw new ErrorApi(400, 'El PIN tiene 4 dígitos')
    return pin
}

/** URL pública de la app, para los enlaces y QR que abre el celular del cliente. */
export function urlBase(request: NextRequest): string {
    if (process.env.URL_PUBLICA) return process.env.URL_PUBLICA.replace(/\/$/, '')
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host
    const protocolo =
        request.headers.get('x-forwarded-proto')?.split(',')[0] ?? request.nextUrl.protocol.replace(':', '')
    return `${protocolo}://${host}`
}

// Vercel corta las conexiones a los 5 minutos. Se cierra antes y el navegador se reconecta solo.
const MAXIMO_SSE_MS = 4 * 60_000

/** Respuesta Server-Sent Events. `iniciar` recibe cómo enviar y regresa cómo limpiar. */
export function sse(request: NextRequest, iniciar: (enviar: (datos: unknown) => void) => () => void): Response {
    const texto = new TextEncoder()
    let terminar = () => {}
    const stream = new ReadableStream({
        start(control) {
            let abierto = true
            const escribir = (linea: string) => {
                if (abierto) control.enqueue(texto.encode(linea))
            }
            escribir('retry: 1000\n\n')
            const limpiar = iniciar((datos) => escribir(`data: ${JSON.stringify(datos)}\n\n`))
            const latido = setInterval(() => escribir(': sigo aquí\n\n'), 15_000)
            const limite = setTimeout(() => terminar(), MAXIMO_SSE_MS)
            terminar = () => {
                if (!abierto) return
                abierto = false
                clearInterval(latido)
                clearTimeout(limite)
                limpiar()
                try {
                    control.close()
                } catch {
                    // El navegador ya había cerrado la conexión.
                }
            }
            request.signal.addEventListener('abort', () => terminar())
        },
        cancel: () => terminar(),
    })
    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'X-Accel-Buffering': 'no',
        },
    })
}
