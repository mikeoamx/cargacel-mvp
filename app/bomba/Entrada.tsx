'use client'

import { useEffect, useState } from 'react'
import { mensajeDe, pedir } from '@/app/_componentes/api'
import { MensajeError, Pantalla } from '@/app/_componentes/ui'
import { ESTACION_ID } from '@/lib/dominio/constantes'

export interface Estacion {
    nombreComercial: string
    bombas: string[]
    despachadores: { id: string; nombre: string }[]
}

export interface Sesion {
    turnoId: string
    despachador: { id: string; nombre: string }
    bombaId: string
    estacion: Estacion
}

export function SelectorBomba(props: { bombas: string[]; valor: string; alElegir: (bomba: string) => void }) {
    return (
        <div>
            <span className="etiqueta">Bomba</span>
            <div className="grid grid-cols-4 gap-2">
                {props.bombas.map((b) => (
                    <button
                        key={b}
                        type="button"
                        aria-pressed={props.valor === b}
                        onClick={() => props.alElegir(b)}
                        className="h-12 rounded-xl border-[1.5px] border-linea font-semibold aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-white"
                    >
                        {b}
                    </button>
                ))}
            </div>
        </div>
    )
}

/** Inicio de turno: despachador, bomba y PIN. */
export default function Entrada({ mensaje, alEntrar }: { mensaje: string; alEntrar: (sesion: Sesion) => void }) {
    const [estacion, setEstacion] = useState<Estacion | null>(null)
    const [despachadorId, setDespachadorId] = useState('')
    const [bombaId, setBombaId] = useState('')
    const [pin, setPin] = useState('')
    const [error, setError] = useState(mensaje)
    const [ocupado, setOcupado] = useState(false)

    useEffect(() => {
        pedir<Estacion>(`/api/v1/estaciones/${ESTACION_ID}`)
            .then((e) => {
                setEstacion(e)
                setDespachadorId(e.despachadores[0]?.id ?? '')
                setBombaId(e.bombas[0] ?? '')
            })
            .catch((e) => setError(mensajeDe(e)))
    }, [])

    async function entrar(evento: React.FormEvent) {
        evento.preventDefault()
        setOcupado(true)
        setError('')
        try {
            const sesion = await pedir<Omit<Sesion, 'estacion'>>('/api/v1/sesiones', {
                estacionId: ESTACION_ID,
                despachadorId,
                bombaId,
                pin,
            })
            alEntrar({ ...sesion, estacion: estacion! })
        } catch (e) {
            setPin('')
            setError(mensajeDe(e))
            setOcupado(false)
        }
    }

    return (
        <Pantalla titulo="CargaKey Bomba">
            {!estacion ? (
                <>
                    {!error && <p className="text-gris">Cargando…</p>}
                    <MensajeError>{error}</MensajeError>
                </>
            ) : (
                <form onSubmit={entrar} className="flex flex-col gap-4">
                    <p className="text-gris">{estacion.nombreComercial}</p>
                    <div>
                        <label className="etiqueta" htmlFor="despachador">
                            Despachador
                        </label>
                        <select
                            id="despachador"
                            className="input"
                            value={despachadorId}
                            onChange={(e) => setDespachadorId(e.target.value)}
                        >
                            {estacion.despachadores.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    <SelectorBomba bombas={estacion.bombas} valor={bombaId} alElegir={setBombaId} />
                    <div>
                        <label className="etiqueta" htmlFor="pin">
                            PIN
                        </label>
                        <input
                            id="pin"
                            className="input text-center font-display text-2xl tracking-[0.5em]"
                            type="password"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={4}
                            value={pin}
                            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                        />
                    </div>
                    <MensajeError>{error}</MensajeError>
                    <button className="btn btn-primary" disabled={ocupado || pin.length !== 4}>
                        {ocupado ? 'Entrando…' : 'Abrir turno'}
                    </button>
                </form>
            )}
        </Pantalla>
    )
}
