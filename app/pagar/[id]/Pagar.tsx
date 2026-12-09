'use client'

import Link from 'next/link'
import QRCode from 'qrcode'
import { useState } from 'react'
import { mensajeDe, pedir, useEventos } from '@/app/_componentes/api'
import { Aviso, MensajeError, Pantalla } from '@/app/_componentes/ui'
import type { CobroVista } from '@/lib/dominio/tipos'
import { formatearMonto } from '@/lib/dominio/utils'
import { firmarConAppTangem, firmarConTarjetaDemo, type Reto } from './tangem'

interface Props {
    id: string
    demo: boolean
    walletConnectId: string
}

export default function Pagar({ id, demo, walletConnectId }: Props) {
    const { datos: cobro, noExiste } = useEventos<CobroVista>(`/api/v1/cobros/${id}/eventos`)
    const [ocupado, setOcupado] = useState('')
    const [error, setError] = useState('')
    const [conexion, setConexion] = useState<{ uri: string; qr: string } | null>(null)

    async function hacer(nombre: string, accion: () => Promise<unknown>) {
        setOcupado(nombre)
        setError('')
        try {
            await accion()
        } catch (e) {
            setError(mensajeDe(e))
        } finally {
            setOcupado('')
            setConexion(null)
        }
    }

    const responder = (accion: string) => hacer(accion, () => pedir(`/api/v1/cobros/${id}/respuesta`, { accion }))
    const pedirReto = () => pedir<Reto>('/api/v1/tangem/retos', { cobroId: id })
    const autorizar = (extra: object = {}) => pedir('/api/v1/tangem/autorizaciones', { cobroId: id, ...extra })

    const tocarTarjetaDemo = () =>
        hacer('demo', async () => {
            const reto = await pedirReto()
            await autorizar({ retoId: reto.retoId, firma: await firmarConTarjetaDemo(reto) })
        })
    const firmarEnTangem = () =>
        hacer('tangem', async () => {
            const { reto, firma } = await firmarConAppTangem(walletConnectId, pedirReto, async (uri) =>
                setConexion(uri ? { uri, qr: await QRCode.toDataURL(uri, { width: 260, margin: 1 }) } : null)
            )
            await autorizar({ retoId: reto.retoId, firma })
        })

    if (noExiste && !cobro) {
        return (
            <Pantalla titulo="Solicitud de cobro">
                <Aviso tono="mal" titulo="No encontramos este cobro">
                    Pide al despachador que lo genere de nuevo.
                </Aviso>
            </Pantalla>
        )
    }
    if (!cobro) return <Pantalla titulo="Solicitud de cobro">Cargando…</Pantalla>

    const tangem = cobro.canal === 'tangem'
    const resumen = (
        <>
            <p>
                {cobro.estacionNombre} · bomba {cobro.bombaId}
            </p>
            <p className="font-mono text-xs">Ref {cobro.referencia}</p>
        </>
    )
    const marco = (contenido: React.ReactNode) => (
        <Pantalla titulo={tangem ? 'Pagar con Tangem' : 'Tu banco'} pastilla={<span className="badge-simulado">Simulado</span>}>
            {contenido}
        </Pantalla>
    )

    if (cobro.estado === 'AUTORIZADO' || cobro.estado === 'CONCILIADO') {
        return marco(
            <>
                <Aviso tono="ok" titulo="Pago hecho">
                    <p className="font-semibold">{formatearMonto(cobro.montoCentavos)}</p>
                    {resumen}
                    <p className="font-mono text-xs">{cobro.claveRastreo}</p>
                    {cobro.tangemMetodo && cobro.tangemMetodo !== 'confirmar' && (
                        <p>Firma de la tarjeta Tangem verificada{cobro.tangemMetodo === 'demo' && ' (tarjeta de demostración)'}</p>
                    )}
                </Aviso>
                <Link href={`/ticket/${id}`} className="btn btn-primary">
                    Ver ticket
                </Link>
            </>
        )
    }
    if (cobro.estado !== 'ENVIADO') {
        return marco(
            <Aviso tono="mal" titulo={cobro.estado === 'EXPIRADO' ? 'La solicitud expiró' : 'No se cobró'}>
                <p>{cobro.motivoRechazo ?? 'Pasó el tiempo para autorizar. Pide un cobro nuevo.'}</p>
                {resumen}
            </Aviso>
        )
    }

    return marco(
        <>
            <div className="flex flex-col items-center gap-1 rounded-2xl bg-zona p-5 text-center">
                <span className="text-sm text-gris">{tangem ? 'Autoriza tu pago' : 'Solicitud de cobro CoDi'}</span>
                <strong className="font-display text-4xl">{formatearMonto(cobro.montoCentavos)}</strong>
                <div className="text-sm text-gris">{resumen}</div>
            </div>

            {!tangem && (
                <button className="btn btn-primary" disabled={!!ocupado} onClick={() => responder('autorizar')}>
                    {ocupado === 'autorizar' ? 'Autorizando…' : 'Autorizar'}
                </button>
            )}

            {tangem && conexion && (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-linea p-4 text-center">
                    <p className="text-sm font-semibold">Conecta tu app Tangem</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={conexion.qr} alt="Código QR para conectar la app Tangem" width={220} height={220} />
                    <p className="text-sm text-gris">Escanéalo desde la app Tangem, o si la tienes en este celular:</p>
                    <a className="btn btn-oscuro" href={conexion.uri}>
                        Abrir la app Tangem
                    </a>
                    <button className="btn btn-secondary" onClick={() => navigator.clipboard?.writeText(conexion.uri)}>
                        Copiar enlace de conexión
                    </button>
                </div>
            )}
            {tangem && !conexion && (
                <>
                    <button
                        className="btn btn-oscuro"
                        disabled={!!ocupado}
                        onClick={() => hacer('confirmar', () => autorizar())}
                    >
                        {ocupado === 'confirmar' ? 'Cobrando…' : 'Confirmar pago'}
                    </button>
                    {walletConnectId && (
                        <button className="btn btn-primary" disabled={!!ocupado} onClick={firmarEnTangem}>
                            {ocupado === 'tangem' ? 'Firma en tu app Tangem…' : 'Firmar con mi tarjeta Tangem'}
                        </button>
                    )}
                    {demo && (
                        <button className="btn btn-secondary" disabled={!!ocupado} onClick={tocarTarjetaDemo}>
                            {ocupado === 'demo' ? 'Verificando firma…' : 'Tocar tarjeta Tangem (demostración)'}
                        </button>
                    )}
                </>
            )}

            <button className="btn btn-peligro" disabled={!!ocupado && !conexion} onClick={() => responder('rechazar')}>
                Rechazar
            </button>
            <MensajeError>{error}</MensajeError>

            <p className="text-center text-xs text-gris">
                {tangem
                    ? 'El cargo Visa es simulado. La gasolinera recibe pesos por su adquirente; no se mueve cripto. Una compra real en pesos paga el tipo de cambio Visa + 1.5 %.'
                    : 'Pantalla simulada de una app bancaria con CoDi.'}
            </p>
        </>
    )
}
