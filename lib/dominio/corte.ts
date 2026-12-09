import type { CanalCobro, CobroVista, ContingenciaVista } from './tipos'

export interface Corte {
    autorizados: { cantidad: number; totalCentavos: number; porCanal: Record<CanalCobro, number> }
    rechazados: number
    expirados: number
    enEspera: number
    contingencias: { cantidad: number; totalCentavos: number }
}

const pagado = (c: CobroVista) => c.estado === 'AUTORIZADO' || c.estado === 'CONCILIADO'
const suma = (lista: { montoCentavos: number }[]) => lista.reduce((total, x) => total + x.montoCentavos, 0)

export function calcularCorte(cobros: CobroVista[], contingencias: ContingenciaVista[]): Corte {
    const ok = cobros.filter(pagado)
    const canal = (c: CanalCobro) => suma(ok.filter((x) => x.canal === c))
    const contar = (estado: string) => cobros.filter((c) => c.estado === estado).length
    return {
        autorizados: {
            cantidad: ok.length,
            totalCentavos: suma(ok),
            porCanal: { notificacion: canal('notificacion'), qr: canal('qr'), tangem: canal('tangem') },
        },
        rechazados: contar('RECHAZADO'),
        expirados: contar('EXPIRADO'),
        enEspera: contar('ENVIADO') + contar('CREADO'),
        contingencias: { cantidad: contingencias.length, totalCentavos: suma(contingencias) },
    }
}

/** Porcentaje de cobros terminados que se autorizaron; null si aún no termina ninguno. */
export function porcentajeAutorizacion(cobros: CobroVista[]): number | null {
    const corte = calcularCorte(cobros, [])
    const terminados = corte.autorizados.cantidad + corte.rechazados + corte.expirados
    return terminados ? Math.round((corte.autorizados.cantidad / terminados) * 100) : null
}

export function medianaSegundos(cobros: CobroVista[]): number | null {
    const tiempos = cobros
        .filter((c) => pagado(c) && c.autorizadoEn)
        .map((c) => (new Date(c.autorizadoEn!).getTime() - new Date(c.creadoEn).getTime()) / 1000)
        .sort((a, b) => a - b)
    if (!tiempos.length) return null
    const mitad = Math.floor(tiempos.length / 2)
    return Math.round(tiempos.length % 2 ? tiempos[mitad] : (tiempos[mitad - 1] + tiempos[mitad]) / 2)
}

export function generarCsv(cobros: CobroVista[]): string {
    const celda = (valor: unknown) => `"${String(valor ?? '').replace(/"/g, '""')}"`
    const filas = cobros.map((c) => [
        c.creadoEn,
        c.bombaId,
        `****${c.celularUltimos4}`,
        c.canal,
        c.estado,
        (c.montoCentavos / 100).toFixed(2),
        c.referencia,
        c.claveRastreo,
        c.facturado ? 'sí' : 'no',
    ])
    const encabezado = ['fecha', 'bomba', 'celular', 'canal', 'estado', 'monto', 'referencia', 'clave_rastreo', 'facturado']
    return [encabezado, ...filas].map((fila) => fila.map(celda).join(',')).join('\r\n')
}
