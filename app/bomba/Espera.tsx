'use client'

import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { mensajeDe, pedir, useEventos } from '@/app/_componentes/api'
import { Aviso, Girador, MensajeError } from '@/app/_componentes/ui'
import type { CobroVista } from '@/lib/dominio/tipos'
import { formatearCelular, formatearMonto } from '@/lib/dominio/utils'

interface Props {
    cobro: CobroVista & { url: string }
    segundosQr: number
    demo: boolean
    alTerminar: (cobro: CobroVista) => void
}

/** Espera a que el cliente autorice. Escucha el cobro en tiempo real. */
export default function Espera({ cobro, segundosQr, demo, alTerminar }: Props) {
    const { datos } = useEventos<CobroVista>(`/api/v1/cobros/${cobro.id}/eventos`)
    const [segundos, setSegundos] = useState(0)
    const [qr, setQr] = useState('')
    const [error, setError] = useState('')

    useEffect(() => {
        const inicio = Date.now()
        const reloj = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 500)
        return () => clearInterval(reloj)
    }, [])

    useEffect(() => {
        if (datos && datos.estado !== 'ENVIADO' && datos.estado !== 'CREADO') alTerminar(datos)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [datos])

    async function mostrarQr() {
        try {
            const { url } = await pedir<{ url: string }>(`/api/v1/cobros/${cobro.id}/qr`, {})
            setQr(await QRCode.toDataURL(url, { width: 480, margin: 1 }))
        } catch (e) {
            setError(mensajeDe(e))
        }
    }

    const cancelar = () =>
        pedir(`/api/v1/cobros/${cobro.id}/respuesta`, { accion: 'cancelar' }).catch((e) => setError(mensajeDe(e)))

    return (
        <>
            <Girador />
            <Aviso tono="espera" titulo="Esperando autorización">
                <p>
                    {formatearMonto(cobro.montoCentavos)} · bomba {cobro.bombaId} · {formatearCelular(cobro.celularUltimos4)}
                </p>
                <p>
                    Solicitud {cobro.canal === 'tangem' ? 'Tangem Pay' : 'CoDi'} enviada · {segundos} s
                </p>
            </Aviso>
            {qr ? (
                <div className="flex flex-col items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qr} alt="Código QR para que el cliente pague" width={240} height={240} />
                    <p className="text-sm text-gris">Pide al cliente que lo escanee · {cobro.referencia}</p>
                </div>
            ) : segundos >= segundosQr ? (
                <button className="btn btn-primary" onClick={mostrarQr}>
                    Mostrar QR
                </button>
            ) : null}
            {demo && (
                <a className="btn btn-secondary" href={`/pagar/${cobro.id}`} target="_blank" rel="noreferrer">
                    Abrir el celular del cliente (simulado)
                </a>
            )}
            <button className="btn btn-peligro" onClick={cancelar}>
                Cancelar cobro
            </button>
            <MensajeError>{error}</MensajeError>
        </>
    )
}
