'use client'

import { useEffect, useState } from 'react'
import { mensajeDe, pedir } from '@/app/_componentes/api'
import { Aviso, MensajeError, Pantalla } from '@/app/_componentes/ui'
import { REGIMENES } from '@/lib/dominio/constantes'
import { validarCP, validarRFC } from '@/lib/dominio/utils'

interface Recordados {
    datos: { rfc: string; regimen: string; cp: string } | null
    facturado: boolean
}

export default function Factura({ id }: { id: string }) {
    const [estado, setEstado] = useState<'cargando' | 'forma' | 'listo' | 'error'>('cargando')
    const [rfc, setRfc] = useState('')
    const [regimen, setRegimen] = useState<string>(REGIMENES[0])
    const [cp, setCp] = useState('')
    const [uuid, setUuid] = useState('')
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)

    useEffect(() => {
        pedir<Recordados>(`/api/v1/facturas?cobroId=${encodeURIComponent(id)}`)
            .then(({ datos, facturado }) => {
                if (datos) {
                    setRfc(datos.rfc)
                    setRegimen(datos.regimen)
                    setCp(datos.cp)
                }
                setEstado(facturado ? 'listo' : 'forma')
            })
            .catch((e) => {
                setError(mensajeDe(e))
                setEstado('error')
            })
    }, [id])

    async function facturar(evento: React.FormEvent) {
        evento.preventDefault()
        if (!validarRFC(rfc)) return setError('Revisa el RFC (12 o 13 caracteres)')
        if (!validarCP(cp)) return setError('El código postal tiene 5 dígitos')
        setOcupado(true)
        setError('')
        try {
            const r = await pedir<{ uuid: string }>('/api/v1/facturas', { cobroId: id, rfc, regimen, cp })
            setUuid(r.uuid)
            setEstado('listo')
        } catch (e) {
            setError(mensajeDe(e))
        } finally {
            setOcupado(false)
        }
    }

    return (
        <Pantalla titulo="Facturar" pastilla={<span className="badge-simulado">CFDI simulado</span>}>
            {estado === 'cargando' && 'Cargando…'}
            {estado === 'error' && <Aviso tono="mal" titulo="No se puede facturar">{error}</Aviso>}
            {estado === 'listo' && (
                <Aviso tono="ok" titulo="Factura generada">
                    <p>A nombre de {rfc.trim().toUpperCase()}</p>
                    {uuid && <p className="break-all font-mono text-xs">{uuid}</p>}
                    <p>Tus datos se recuerdan para la próxima.</p>
                </Aviso>
            )}
            {estado === 'forma' && (
                <form onSubmit={facturar} className="flex flex-col gap-4">
                    <div>
                        <label className="etiqueta" htmlFor="rfc">
                            RFC
                        </label>
                        <input
                            id="rfc"
                            className="input uppercase"
                            autoComplete="off"
                            maxLength={13}
                            placeholder="PEPJ800101AB1"
                            value={rfc}
                            onChange={(e) => setRfc(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="etiqueta" htmlFor="regimen">
                            Régimen fiscal
                        </label>
                        <select id="regimen" className="input" value={regimen} onChange={(e) => setRegimen(e.target.value)}>
                            {REGIMENES.map((r) => (
                                <option key={r}>{r}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="etiqueta" htmlFor="cp">
                            Código postal
                        </label>
                        <input
                            id="cp"
                            className="input"
                            inputMode="numeric"
                            maxLength={5}
                            placeholder="56100"
                            value={cp}
                            onChange={(e) => setCp(e.target.value.replace(/\D/g, ''))}
                        />
                    </div>
                    <MensajeError>{error}</MensajeError>
                    <button className="btn btn-primary" disabled={ocupado}>
                        {ocupado ? 'Generando…' : 'Generar factura'}
                    </button>
                </form>
            )}
        </Pantalla>
    )
}
