import type { Cobro, Contingencia, Turno } from '@/lib/dominio/tipos'
import { obtenerDb } from '@/lib/firebase/admin'
import { exigirGerente } from '@/lib/servidor/acceso'
import { idValido, ruta, sse } from '@/lib/servidor/api'
import { expirarSiVencido, vistaCobro } from '@/lib/servidor/cobros'

export const dynamic = 'force-dynamic'

// Medianoche de hoy en el centro de México (UTC−6, sin horario de verano).
function inicioDelDia(): string {
    const hoyEnMexico = new Date(Date.now() - 6 * 3600_000).toISOString().slice(0, 10)
    return `${hoyEnMexico}T06:00:00.000Z`
}

/** Tiempo real del portal: cobros, contingencias y turnos de hoy. */
export const GET = ruta(async (request, { params }) => {
    const estacionId = idValido(params.id, 'estación')
    exigirGerente(request, estacionId)
    const db = await obtenerDb()

    return sse(request, (enviar) => {
        let cobros: { id: string; datos: Cobro }[] | null = null
        let contingencias: Contingencia[] | null = null
        let turnos: Turno[] | null = null
        let pendiente: NodeJS.Timeout | undefined

        const armar = () => {
            const desde = inicioDelDia()
            const abiertos = new Set(turnos!.filter((t) => !t.fin).map((t) => t.id))
            const vigente = (turnoId: string, fecha: string) => fecha >= desde || abiertos.has(turnoId)
            return {
                cobros: cobros!
                    .filter((c) => vigente(c.datos.turnoId, c.datos.creadoEn))
                    .map((c) => ({ ...vistaCobro(c.id, c.datos), turnoId: c.datos.turnoId }))
                    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)),
                contingencias: contingencias!
                    .filter((c) => vigente(c.turnoId, c.ocurridaEn))
                    .sort((a, b) => b.ocurridaEn.localeCompare(a.ocurridaEn)),
                turnos: turnos!
                    .filter((t) => !t.fin || t.inicio >= desde)
                    .sort((a, b) => b.inicio.localeCompare(a.inicio)),
            }
        }
        // Junta los cambios que llegan casi a la vez en un solo envío.
        const publicar = () => {
            if (!cobros || !contingencias || !turnos || pendiente) return
            pendiente = setTimeout(() => {
                pendiente = undefined
                enviar(armar())
            }, 100)
        }
        const alFallar = (error: Error) => console.error('[Portal] Se cortó el tiempo real:', error)

        // Solo se filtra por estación para no exigir índices compuestos en Firestore.
        const bajas = [
            db.collection('cobros').where('estacionId', '==', estacionId).onSnapshot((s) => {
                cobros = s.docs.map((d) => ({ id: d.id, datos: d.data() as Cobro }))
                publicar()
            }, alFallar),
            db.collection('contingencias').where('estacionId', '==', estacionId).onSnapshot((s) => {
                contingencias = s.docs.map((d) => ({ ...(d.data() as Contingencia), id: d.id }))
                publicar()
            }, alFallar),
            db.collection('estaciones').doc(estacionId).collection('turnos').onSnapshot((s) => {
                turnos = s.docs.map((d) => ({ ...(d.data() as Turno), id: d.id }))
                publicar()
            }, alFallar),
        ]
        const reloj = setInterval(() => {
            cobros?.forEach((c) => void expirarSiVencido(c.id, c.datos).catch(alFallar))
        }, 5000)

        return () => {
            bajas.forEach((baja) => baja())
            clearInterval(reloj)
            clearTimeout(pendiente)
        }
    })
})
