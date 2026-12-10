'use client'

import { useCallback, useEffect, useState } from 'react'
import MenuAreas from '@/app/_componentes/MenuAreas'
import { entrarAlArea, SESION_BOMBA } from '@/app/_componentes/areas'
import { ErrorRed, ErrorServidor, mensajeDe, pedir } from '@/app/_componentes/api'
import { Aviso, NOMBRE_CANAL, Pantalla } from '@/app/_componentes/ui'
import { CAUSAS_CONTINGENCIA, ESTACION_ID, FALLOS_PARA_CONTINGENCIA, LIMITE_COBRO_CENTAVOS } from '@/lib/dominio/constantes'
import { validarMonto } from '@/lib/dominio/cobro'
import type { CobroVista } from '@/lib/dominio/tipos'
import { formatearMonto, pesosACentavos, validarCelular } from '@/lib/dominio/utils'
import { guardarLocal, leerPendientes, nuevoId, sincronizar } from './contingencias'
import Entrada, { SelectorBomba, type Sesion } from './Entrada'
import Espera from './Espera'

type Vista = 'captura' | 'confirmar' | 'espera' | 'ok' | 'fallo' | 'contingencia'
type CobroNuevo = CobroVista & { url: string }

interface Props {
    demo: boolean
    tangem: boolean
    segundosQr: number
}

export default function Bomba({ demo, tangem, segundosQr }: Props) {
    const [lista, setLista] = useState(false)
    const [sesion, setSesion] = useState<Sesion | null>(null)
    const [vista, setVista] = useState<Vista>('captura')
    const [monto, setMonto] = useState('')
    const [celular, setCelular] = useState('')
    const [cobro, setCobro] = useState<CobroNuevo | CobroVista | null>(null)
    const [fallos, setFallos] = useState(0)
    const [mensaje, setMensaje] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [hayRed, setHayRed] = useState(true)
    const [simularCorte, setSimularCorte] = useState(false)
    const [pendientes, setPendientes] = useState(0)
    const [causa, setCausa] = useState<string>(CAUSAS_CONTINGENCIA[0])
    const [medio, setMedio] = useState('efectivo')

    const enLinea = hayRed && !simularCorte

    const guardarSesion = useCallback((nueva: Sesion | null) => {
        setSesion(nueva)
        if (nueva) sessionStorage.setItem(SESION_BOMBA, JSON.stringify(nueva))
        else sessionStorage.removeItem(SESION_BOMBA)
    }, [])

    useEffect(() => {
        entrarAlArea('bomba')
        const previa = sessionStorage.getItem(SESION_BOMBA)
        if (previa) setSesion(JSON.parse(previa))
        setHayRed(navigator.onLine)
        setLista(true)
        const cambio = () => setHayRed(navigator.onLine)
        window.addEventListener('online', cambio)
        window.addEventListener('offline', cambio)
        return () => {
            window.removeEventListener('online', cambio)
            window.removeEventListener('offline', cambio)
        }
    }, [])

    // Al abrir la app y cada vez que vuelve la red, manda las contingencias guardadas.
    const revisarPendientes = useCallback(async (conRed: boolean) => {
        try {
            setPendientes(conRed ? await sincronizar() : (await leerPendientes()).length)
        } catch {
            setPendientes((await leerPendientes().catch(() => [])).length)
        }
    }, [])
    useEffect(() => void revisarPendientes(enLinea), [enLinea, revisarPendientes])

    function fallar(motivo: string, causaProbable: string) {
        const total = fallos + 1
        setFallos(total)
        setMensaje(motivo)
        setCausa(causaProbable)
        setVista(total >= FALLOS_PARA_CONTINGENCIA ? 'contingencia' : 'fallo')
    }

    function revisarCaptura(evento: React.FormEvent) {
        evento.preventDefault()
        const error =
            validarMonto(pesosACentavos(monto), LIMITE_COBRO_CENTAVOS) ??
            (validarCelular(celular) ? null : 'El celular debe tener 10 dígitos')
        setMensaje(error ?? '')
        if (!error) setVista('confirmar')
    }

    async function cobrar(canal: 'notificacion' | 'tangem') {
        if (!enLinea) return fallar('Sin conexión: no se pudo enviar el cobro', 'Sin conexión')
        setOcupado(true)
        setMensaje('')
        try {
            const nuevo = await pedir<CobroNuevo>('/api/v1/cobros', {
                estacionId: ESTACION_ID,
                turnoId: sesion!.turnoId,
                bombaId: sesion!.bombaId,
                montoCentavos: pesosACentavos(monto),
                celular,
                canal,
            })
            setCobro(nuevo)
            setVista('espera')
        } catch (e) {
            if (e instanceof ErrorServidor && e.status === 401) {
                setMensaje(e.message)
                setVista('captura')
                guardarSesion(null)
            } else if (e instanceof ErrorRed) {
                fallar('Sin conexión: no se pudo enviar el cobro', 'Sin conexión')
            } else if (e instanceof ErrorServidor && e.status >= 500) {
                fallar(e.message, 'Falla del proveedor')
            } else {
                setMensaje(mensajeDe(e))
                setVista('captura')
            }
        } finally {
            setOcupado(false)
        }
    }

    function terminar(final: CobroVista) {
        setCobro(final)
        if (final.estado === 'AUTORIZADO' || final.estado === 'CONCILIADO') {
            setFallos(0)
            setVista('ok')
        } else if (final.motivoRechazo === 'Cancelado en la bomba') {
            setMensaje('Cobro cancelado')
            setVista('captura')
        } else if (final.estado === 'EXPIRADO') {
            fallar('La solicitud expiró sin respuesta', 'Cliente sin CoDi')
        } else {
            fallar('El cliente rechazó el cobro', 'Otra')
        }
    }

    async function guardarContingencia(evento: React.FormEvent) {
        evento.preventDefault()
        const montoCentavos = pesosACentavos(monto)
        if (!(montoCentavos > 0)) return setMensaje('Escribe un monto válido')
        try {
            await guardarLocal({
                id: nuevoId(),
                estacionId: ESTACION_ID,
                turnoId: sesion!.turnoId,
                bombaId: sesion!.bombaId,
                causa,
                medio,
                montoCentavos,
                ocurridaEn: new Date().toISOString(),
            })
        } catch {
            return setMensaje('No se pudo guardar en este celular. Intenta de nuevo')
        }
        setMensaje(enLinea ? 'Contingencia registrada' : 'Contingencia guardada en el celular; se enviará al volver la conexión')
        nuevoCobro()
        await revisarPendientes(enLinea)
    }

    function nuevoCobro() {
        setFallos(0)
        setMonto('')
        setCelular('')
        setCobro(null)
        setVista('captura')
    }

    if (!lista) return <Pantalla titulo="CargaKey Bomba" menu={<MenuAreas actual="bomba" />}>Cargando…</Pantalla>
    if (!sesion) {
        return (
            <Entrada
                mensaje={mensaje}
                alEntrar={(s) => {
                    setMensaje('')
                    guardarSesion(s)
                }}
            />
        )
    }

    const digitos = celular.replace(/\D/g, '')
    const numero = `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`
    const textoTicket =
        cobro && `CargaKey: Pagaste ${formatearMonto(cobro.montoCentavos)} en ${cobro.estacionNombre}, bomba ${cobro.bombaId}. Factura: `

    const campoMonto = (
        <div>
            <label className="etiqueta" htmlFor="monto">
                Monto en pesos
            </label>
            <input
                id="monto"
                className="input h-16 text-center font-display text-3xl font-bold"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
            />
        </div>
    )

    return (
        <Pantalla
            titulo="CargaKey Bomba"
            menu={<MenuAreas actual="bomba" />}
            pastilla={
                <span className={`pastilla ${enLinea ? 'bg-zona text-cobalto-oscuro' : 'bg-mal-suave text-mal'}`}>
                    {enLinea ? 'En línea' : 'Sin conexión'}
                    {pendientes > 0 && ` · ${pendientes} por enviar`}
                </span>
            }
        >
            {vista === 'captura' && (
                <form onSubmit={revisarCaptura} className="flex flex-col gap-4">
                    <SelectorBomba
                        bombas={sesion.estacion.bombas}
                        valor={sesion.bombaId}
                        alElegir={(bombaId) => guardarSesion({ ...sesion, bombaId })}
                    />
                    {campoMonto}
                    <div>
                        <label className="etiqueta" htmlFor="celular">
                            Celular del cliente
                        </label>
                        <input
                            id="celular"
                            className="input text-lg"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={14}
                            placeholder="10 dígitos"
                            value={celular}
                            onChange={(e) => setCelular(e.target.value)}
                        />
                    </div>
                    {mensaje && (
                        <p role="status" className="text-sm font-medium text-gris">
                            {mensaje}
                        </p>
                    )}
                    <button className="btn btn-primary">Continuar</button>
                </form>
            )}

            {vista === 'confirmar' && (
                <>
                    <div className="rounded-2xl bg-zona p-5 text-center">
                        <p className="text-sm text-gris">Confirma con el cliente</p>
                        <p className="font-display text-3xl font-bold">{numero}</p>
                        <p className="mt-1 text-gris">
                            {formatearMonto(pesosACentavos(monto))} · bomba {sesion.bombaId}
                        </p>
                    </div>
                    <button className="btn btn-primary" disabled={ocupado} onClick={() => cobrar('notificacion')}>
                        Cobrar con CoDi
                    </button>
                    {tangem && (
                        <button className="btn btn-oscuro" disabled={ocupado} onClick={() => cobrar('tangem')}>
                            Tangem Pay (fase 2)
                        </button>
                    )}
                    <button className="btn btn-secondary" disabled={ocupado} onClick={() => setVista('captura')}>
                        Corregir
                    </button>
                </>
            )}

            {vista === 'espera' && cobro && (
                <Espera key={cobro.id} cobro={cobro as CobroNuevo} segundosQr={segundosQr} demo={demo} alTerminar={terminar} />
            )}

            {vista === 'ok' && cobro && (
                <>
                    <Aviso tono="ok" titulo="Autorizado">
                        <p>
                            {formatearMonto(cobro.montoCentavos)} · bomba {cobro.bombaId} · {NOMBRE_CANAL[cobro.canal]}
                        </p>
                        <p className="font-mono text-xs">{cobro.claveRastreo}</p>
                        {cobro.tangemMetodo && cobro.tangemMetodo !== 'confirmar' && <p>Tarjeta Tangem verificada</p>}
                    </Aviso>
                    <p className="text-center text-sm text-gris">
                        Ticket enviado por SMS <span className="badge-simulado">Simulado</span>
                    </p>
                    <button className="btn btn-primary" onClick={nuevoCobro}>
                        Nuevo cobro
                    </button>
                    <a
                        className="btn btn-secondary"
                        target="_blank"
                        rel="noreferrer"
                        href={`https://wa.me/52${digitos}?text=${encodeURIComponent(`${textoTicket}${window.location.origin}/factura/${cobro.id}`)}`}
                    >
                        Enviar ticket por WhatsApp
                    </a>
                </>
            )}

            {vista === 'fallo' && (
                <>
                    <Aviso tono="mal" titulo="No se cobró">
                        <p>{mensaje}</p>
                    </Aviso>
                    <button className="btn btn-primary" onClick={() => setVista('confirmar')}>
                        Intentar de nuevo
                    </button>
                    <button className="btn btn-peligro" onClick={() => setVista('contingencia')}>
                        Registrar contingencia
                    </button>
                </>
            )}

            {vista === 'contingencia' && (
                <form onSubmit={guardarContingencia} className="flex flex-col gap-4">
                    <Aviso tono="mal" titulo="Registrar contingencia">
                        <p>{mensaje}</p>
                    </Aviso>
                    <div>
                        <label className="etiqueta" htmlFor="causa">
                            Causa
                        </label>
                        <select id="causa" className="input" value={causa} onChange={(e) => setCausa(e.target.value)}>
                            {CAUSAS_CONTINGENCIA.map((c) => (
                                <option key={c}>{c}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="etiqueta" htmlFor="medio">
                            Medio usado
                        </label>
                        <select id="medio" className="input" value={medio} onChange={(e) => setMedio(e.target.value)}>
                            <option value="efectivo">Efectivo</option>
                            <option value="tarjeta">Tarjeta</option>
                            <option value="cheque">Cheque</option>
                        </select>
                    </div>
                    {campoMonto}
                    <button className="btn btn-primary">Guardar en bitácora</button>
                    <button type="button" className="btn btn-secondary" onClick={nuevoCobro}>
                        Cancelar
                    </button>
                </form>
            )}

            <footer className="mt-auto flex items-center justify-between gap-2 border-t border-linea pt-3 text-sm text-gris">
                <span>
                    {sesion.despachador.nombre} · bomba {sesion.bombaId}
                </span>
                {demo && (
                    <label className="flex cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={simularCorte} onChange={(e) => setSimularCorte(e.target.checked)} />
                        Simular sin conexión
                    </label>
                )}
            </footer>
        </Pantalla>
    )
}
