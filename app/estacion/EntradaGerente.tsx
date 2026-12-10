'use client'

import { useEffect, useState } from 'react'
import MenuAreas from '@/app/_componentes/MenuAreas'
import { CampoPersona, CampoPin } from '@/app/_componentes/acceso'
import { mensajeDe, pedir } from '@/app/_componentes/api'
import { MensajeError, Pantalla } from '@/app/_componentes/ui'
import { ESTACION_ID } from '@/lib/dominio/constantes'

interface Estacion {
    nombreComercial: string
    gerentes: { id: string; nombre: string }[]
}

/** Acceso del gerente al portal, con su PIN. */
export default function EntradaGerente({ mensaje, alEntrar }: { mensaje: string; alEntrar: (nombre: string) => void }) {
    const [estacion, setEstacion] = useState<Estacion | null>(null)
    const [gerenteId, setGerenteId] = useState('')
    const [pin, setPin] = useState('')
    const [error, setError] = useState(mensaje)
    const [ocupado, setOcupado] = useState(false)

    useEffect(() => {
        pedir<Estacion>(`/api/v1/estaciones/${ESTACION_ID}`)
            .then((e) => {
                setEstacion(e)
                setGerenteId(e.gerentes[0]?.id ?? '')
            })
            .catch((e) => setError(mensajeDe(e)))
    }, [])

    async function entrar(evento: React.FormEvent) {
        evento.preventDefault()
        setOcupado(true)
        setError('')
        try {
            const { nombre } = await pedir<{ nombre: string }>('/api/v1/gerencia/sesion', {
                estacionId: ESTACION_ID,
                gerenteId,
                pin,
            })
            alEntrar(nombre)
        } catch (e) {
            setPin('')
            setError(mensajeDe(e))
            setOcupado(false)
        }
    }

    return (
        <Pantalla titulo="CargaKey Estación" menu={<MenuAreas actual="estacion" />}>
            {!estacion ? (
                <>
                    {!error && <p className="text-gris">Cargando…</p>}
                    <MensajeError>{error}</MensajeError>
                </>
            ) : (
                <form onSubmit={entrar} className="flex flex-col gap-4">
                    <p className="text-gris">{estacion.nombreComercial}</p>
                    <CampoPersona etiqueta="Gerente" personas={estacion.gerentes} valor={gerenteId} alElegir={setGerenteId} />
                    <CampoPin valor={pin} alEscribir={setPin} />
                    <MensajeError>{error}</MensajeError>
                    <button className="btn btn-primary" disabled={ocupado || pin.length !== 4}>
                        {ocupado ? 'Entrando…' : 'Entrar al portal'}
                    </button>
                </form>
            )}
        </Pantalla>
    )
}
