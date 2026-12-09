'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useEventos } from '@/app/_componentes/api'
import { Aviso, NOMBRE_CANAL, Pantalla } from '@/app/_componentes/ui'
import type { CobroVista } from '@/lib/dominio/tipos'
import { formatearCelular, formatearMonto } from '@/lib/dominio/utils'

export default function Ticket({ id }: { id: string }) {
    const { datos: cobro, noExiste } = useEventos<CobroVista>(`/api/v1/cobros/${id}/eventos`)
    const [origen, setOrigen] = useState('')
    useEffect(() => setOrigen(window.location.origin), [])

    if (noExiste && !cobro) {
        return (
            <Pantalla titulo="Ticket">
                <Aviso tono="mal" titulo="No encontramos este ticket" />
            </Pantalla>
        )
    }
    if (!cobro) return <Pantalla titulo="Ticket">Cargando…</Pantalla>
    if (cobro.estado !== 'AUTORIZADO' && cobro.estado !== 'CONCILIADO') {
        return (
            <Pantalla titulo="Ticket">
                <Aviso tono="espera" titulo="Este cobro no está pagado" />
            </Pantalla>
        )
    }

    const texto = `CargaKey: Pagaste ${formatearMonto(cobro.montoCentavos)} en ${cobro.estacionNombre}, bomba ${cobro.bombaId}. Factura: ${origen}/factura/${id}`
    const filas = [
        ['Estación', cobro.estacionNombre],
        ['Bomba', cobro.bombaId],
        ['Fecha', new Date(cobro.autorizadoEn!).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })],
        ['Celular', formatearCelular(cobro.celularUltimos4)],
        ['Medio', NOMBRE_CANAL[cobro.canal]],
        ['Referencia', cobro.referencia],
        [cobro.canal === 'tangem' ? 'Autorización Visa' : 'Clave de rastreo', cobro.claveRastreo],
    ]
    return (
        <Pantalla titulo="Ticket" pastilla={<span className="badge-simulado">Simulado</span>}>
            <Aviso tono="ok" titulo={formatearMonto(cobro.montoCentavos)}>
                Pago hecho
            </Aviso>
            <dl className="divide-y divide-linea text-sm">
                {filas.map(([nombre, valor]) => (
                    <div key={nombre} className="flex justify-between gap-4 py-2">
                        <dt className="text-gris">{nombre}</dt>
                        <dd className="break-all text-right font-medium">{valor}</dd>
                    </div>
                ))}
            </dl>
            <Link className="btn btn-primary" href={`/factura/${id}`}>
                {cobro.facturado ? 'Ver factura' : 'Facturar'}
            </Link>
            <a className="btn btn-secondary" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texto)}`}>
                Compartir por WhatsApp
            </a>
            <p className="text-xs text-gris">
                Aviso de privacidad: CargaKey no guarda tu número completo, solo los últimos 4 dígitos y un
                identificador. Se usa para tu ticket y tu factura.
            </p>
        </Pantalla>
    )
}
