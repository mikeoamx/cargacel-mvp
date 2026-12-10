'use client'

import { useEffect, useMemo, useState } from 'react'
import MenuAreas from '@/app/_componentes/MenuAreas'
import { entrarAlArea, salirDelPortal, SESION_GERENTE } from '@/app/_componentes/areas'
import { ErrorServidor, mensajeDe, pedir, useEventos } from '@/app/_componentes/api'
import { MensajeError, NOMBRE_CANAL } from '@/app/_componentes/ui'
import { ESTACION_ID } from '@/lib/dominio/constantes'
import { calcularCorte, generarCsv, medianaSegundos, porcentajeAutorizacion, type Corte } from '@/lib/dominio/corte'
import type { CobroVista, ContingenciaVista, EstadoCobro, Turno } from '@/lib/dominio/tipos'
import { formatearCelular, formatearMonto } from '@/lib/dominio/utils'
import EntradaGerente from './EntradaGerente'

interface Datos {
    cobros: CobroVista[]
    contingencias: ContingenciaVista[]
    turnos: Turno[]
}

const COLOR: Record<EstadoCobro, string> = {
    CREADO: 'bg-espera-suave text-espera',
    ENVIADO: 'bg-espera-suave text-espera',
    AUTORIZADO: 'bg-ok-suave text-ok',
    CONCILIADO: 'bg-zona text-cobalto-oscuro',
    RECHAZADO: 'bg-mal-suave text-mal',
    EXPIRADO: 'bg-mal-suave text-mal',
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
const nombreTurno = (t: Turno) =>
    `${t.despachadorNombre ?? t.despachadorId} · ${hora(t.inicio)}${t.fin ? `–${hora(t.fin)}` : ' (abierto)'}`

function Indicador({ nombre, valor }: { nombre: string; valor: string | number }) {
    return (
        <div className="rounded-xl bg-zona p-4">
            <p className="text-sm text-gris">{nombre}</p>
            <p className="font-display text-2xl font-bold">{valor}</p>
        </div>
    )
}

function Tabla({ columnas, vacio, children }: { columnas: string[]; vacio: string | false; children: React.ReactNode }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-linea text-left text-gris">
                        {columnas.map((c) => (
                            <th key={c} className={`whitespace-nowrap px-2 py-2 font-semibold ${c === 'Monto' ? 'text-right' : ''}`}>
                                {c}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-linea">{children}</tbody>
            </table>
            {vacio && <p className="px-2 py-4 text-sm text-gris">{vacio}</p>}
        </div>
    )
}

/** Pide el PIN del gerente y, ya dentro, muestra el portal. */
export default function Estacion() {
    const [lista, setLista] = useState(false)
    const [gerente, setGerente] = useState<string | null>(null)
    const [mensaje, setMensaje] = useState('')

    useEffect(() => {
        entrarAlArea('estacion')
        setGerente(sessionStorage.getItem(SESION_GERENTE))
        setLista(true)
    }, [])

    if (!lista) return <main className="mx-auto max-w-6xl p-6">Cargando…</main>
    if (!gerente) {
        return (
            <EntradaGerente
                mensaje={mensaje}
                alEntrar={(nombre) => {
                    sessionStorage.setItem(SESION_GERENTE, nombre)
                    setMensaje('')
                    setGerente(nombre)
                }}
            />
        )
    }
    return (
        <Portal
            gerente={gerente}
            alSalir={(motivo) => {
                salirDelPortal()
                setMensaje(motivo)
                setGerente(null)
            }}
        />
    )
}

const SESION_VENCIDA = 'Tu sesión terminó. Entra de nuevo con tu PIN'

function Portal({ gerente, alSalir }: { gerente: string; alSalir: (motivo: string) => void }) {
    const { datos, noExiste } = useEventos<Datos>(`/api/v1/estaciones/${ESTACION_ID}/eventos`)
    const [elegido, setElegido] = useState('')
    const [corte, setCorte] = useState<(Corte & { fin: string | null; turnoId: string }) | null>(null)
    const [ocupado, setOcupado] = useState(false)
    const [error, setError] = useState('')

    const turno = datos?.turnos.find((t) => t.id === elegido) ?? datos?.turnos[0]
    const { cobros, contingencias } = useMemo(
        () => ({
            cobros: datos?.cobros.filter((c) => c.turnoId === turno?.id) ?? [],
            contingencias: datos?.contingencias.filter((c) => c.turnoId === turno?.id) ?? [],
        }),
        [datos, turno?.id]
    )

    // El servidor cortó el canal: la sesión venció o se cerró en otra pestaña.
    useEffect(() => {
        if (noExiste) alSalir(SESION_VENCIDA)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [noExiste])

    if (!datos) return <main className="mx-auto max-w-6xl p-6">Cargando…</main>

    async function pedirCorte(cerrar: boolean) {
        setOcupado(true)
        setError('')
        try {
            const url = `/api/v1/turnos/${turno!.id}/corte`
            setCorte({ ...(await pedir<Corte & { fin: string | null }>(url, cerrar ? {} : undefined)), turnoId: turno!.id })
        } catch (e) {
            if (e instanceof ErrorServidor && e.status === 401) return alSalir(SESION_VENCIDA)
            setError(mensajeDe(e))
        } finally {
            setOcupado(false)
        }
    }

    function exportar() {
        // El BOM hace que Excel lea bien los acentos.
        const archivo = new Blob(['﻿' + generarCsv(cobros)], { type: 'text/csv;charset=utf-8' })
        const enlace = document.createElement('a')
        enlace.href = URL.createObjectURL(archivo)
        enlace.download = `cargakey-${new Date().toISOString().slice(0, 10)}.csv`
        enlace.click()
        URL.revokeObjectURL(enlace.href)
    }

    const porcentaje = porcentajeAutorizacion(cobros)
    const mediana = medianaSegundos(cobros)
    const visible = corte?.turnoId === turno?.id ? corte : null

    return (
        <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                    <MenuAreas actual="estacion" />
                    <div>
                        <h1 className="text-2xl sm:text-3xl">CargaKey Estación</h1>
                        <p className="text-gris">Gasolinera Texcoco · {gerente}</p>
                    </div>
                </div>
                {turno && (
                    <div>
                        <label className="etiqueta" htmlFor="turno">
                            Turno
                        </label>
                        <select id="turno" className="input" value={turno.id} onChange={(e) => setElegido(e.target.value)}>
                            {datos.turnos.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {nombreTurno(t)}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </header>

            <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Indicador nombre="Cobrado" valor={formatearMonto(calcularCorte(cobros, []).autorizados.totalCentavos)} />
                <Indicador nombre="Autorización" valor={porcentaje === null ? '—' : `${porcentaje} %`} />
                <Indicador nombre="Mediana de cobro" valor={mediana === null ? '—' : `${mediana} s`} />
                <Indicador nombre="Contingencias" valor={contingencias.length} />
            </section>

            <section>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl">Cobros</h2>
                    <span className="badge-simulado">CoDi, SPEI y Visa simulados</span>
                </div>
                <Tabla
                    columnas={['Hora', 'Bomba', 'Celular', 'Canal', 'Estado', 'Clave de rastreo', 'Monto']}
                    vacio={!cobros.length && 'Aún no hay cobros en este turno.'}
                >
                    {cobros.map((c) => (
                        <tr key={c.id}>
                            <td className="px-2 py-2">{hora(c.creadoEn)}</td>
                            <td className="px-2 py-2">{c.bombaId}</td>
                            <td className="whitespace-nowrap px-2 py-2">{formatearCelular(c.celularUltimos4)}</td>
                            <td className="whitespace-nowrap px-2 py-2">
                                {NOMBRE_CANAL[c.canal]}
                                {c.facturado && ' · CFDI'}
                            </td>
                            <td className="px-2 py-2">
                                <span className={`pastilla ${COLOR[c.estado]}`}>{c.estado.toLowerCase()}</span>
                            </td>
                            <td className="px-2 py-2 font-mono text-xs">{c.claveRastreo ?? '—'}</td>
                            <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{formatearMonto(c.montoCentavos)}</td>
                        </tr>
                    ))}
                </Tabla>
            </section>

            <section>
                <h2 className="mb-2 text-xl">Bitácora de contingencias</h2>
                <Tabla
                    columnas={['Hora', 'Bomba', 'Causa', 'Medio', 'Sincronizada', 'Monto']}
                    vacio={!contingencias.length && 'Sin contingencias.'}
                >
                    {contingencias.map((c) => (
                        <tr key={c.id}>
                            <td className="px-2 py-2">{hora(c.ocurridaEn)}</td>
                            <td className="px-2 py-2">{c.bombaId}</td>
                            <td className="px-2 py-2">{c.causa}</td>
                            <td className="px-2 py-2">{c.medio}</td>
                            <td className="px-2 py-2">{c.sincronizadaEn ? hora(c.sincronizadaEn) : '—'}</td>
                            <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{formatearMonto(c.montoCentavos)}</td>
                        </tr>
                    ))}
                </Tabla>
            </section>

            {turno && (
                <section className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-3">
                        <button className="btn btn-primary sm:w-auto" disabled={ocupado} onClick={() => pedirCorte(false)}>
                            {turno.fin ? 'Ver corte de turno' : 'Generar corte de turno'}
                        </button>
                        <button className="btn btn-secondary sm:w-auto" disabled={!cobros.length} onClick={exportar}>
                            Exportar CSV
                        </button>
                    </div>
                    <MensajeError>{error}</MensajeError>
                    {visible && (
                        <div aria-live="polite" className="flex flex-col gap-3 rounded-2xl bg-zona p-5">
                            <h3 className="text-lg">Corte de turno{visible.fin && ` · cerrado a las ${hora(visible.fin)}`}</h3>
                            <dl className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
                                {[
                                    ['Autorizados', `${visible.autorizados.cantidad} por ${formatearMonto(visible.autorizados.totalCentavos)}`],
                                    ['CoDi', formatearMonto(visible.autorizados.porCanal.notificacion)],
                                    ['QR CoDi', formatearMonto(visible.autorizados.porCanal.qr)],
                                    ['Tangem Pay', formatearMonto(visible.autorizados.porCanal.tangem)],
                                    ['Rechazados o expirados', visible.rechazados + visible.expirados],
                                    ['Contingencias', `${visible.contingencias.cantidad} por ${formatearMonto(visible.contingencias.totalCentavos)}`],
                                ].map(([nombre, valor]) => (
                                    <div key={nombre} className="flex justify-between gap-4">
                                        <dt className="text-gris">{nombre}</dt>
                                        <dd className="font-semibold tabular-nums">{valor}</dd>
                                    </div>
                                ))}
                            </dl>
                            {visible.fin ? (
                                <p className="text-sm text-gris">Los cobros autorizados quedaron conciliados.</p>
                            ) : (
                                <div className="flex flex-wrap items-center gap-3">
                                    <button className="btn btn-oscuro sm:w-auto" disabled={ocupado} onClick={() => pedirCorte(true)}>
                                        Cerrar turno y conciliar
                                    </button>
                                    <p className="text-sm text-gris">El despachador tendrá que entrar de nuevo con su PIN.</p>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            )}
        </main>
    )
}
