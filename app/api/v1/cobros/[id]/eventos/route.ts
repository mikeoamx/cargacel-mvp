import { SEGUNDOS_EXPIRACION } from '@/lib/dominio/constantes'
import type { Cobro } from '@/lib/dominio/tipos'
import { idValido, ruta, sse } from '@/lib/servidor/api'
import { expirarSiVencido, leerCobro, vistaCobro } from '@/lib/servidor/cobros'

export const dynamic = 'force-dynamic'

/** Tiempo real de un cobro, para la bomba y el celular del cliente. */
export const GET = ruta(async (request, { params }) => {
    const id = idValido(params.id, 'cobro')
    const { ref, cobro } = await leerCobro(id)
    return sse(request, (enviar) => {
        const alFallar = (error: Error) => console.error(`[Cobro ${id}] Se cortó el tiempo real:`, error)
        const baja = ref.onSnapshot((doc) => enviar(vistaCobro(id, doc.data() as Cobro)), alFallar)
        const restante = new Date(cobro.creadoEn).getTime() + SEGUNDOS_EXPIRACION * 1000 - Date.now()
        const reloj = setTimeout(
            () => void leerCobro(id).then((c) => expirarSiVencido(id, c.cobro)).catch(alFallar),
            Math.max(0, restante) + 250
        )
        return () => {
            baja()
            clearTimeout(reloj)
        }
    })
})
