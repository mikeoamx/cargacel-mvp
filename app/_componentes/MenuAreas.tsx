'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { entrarAlArea, type Area } from './areas'

const AREAS: { area: Area; url: string; nombre: string; detalle: string }[] = [
    { area: 'inicio', url: '/', nombre: 'Inicio', detalle: 'Salir de esta área' },
    { area: 'bomba', url: '/bomba', nombre: 'Bombas', detalle: 'Despachador: cobrar' },
    { area: 'estacion', url: '/estacion', nombre: 'Portal de estación', detalle: 'Gerente: cobros y cortes' },
]

/** Botón de menú con el panel lateral izquierdo para cambiar de área. */
export default function MenuAreas({ actual }: { actual: Area }) {
    const panel = useRef<HTMLDialogElement>(null)
    const cerrar = () => panel.current?.close()

    useEffect(() => {
        // Con "atrás" el navegador puede mostrar la página guardada, con la sesión ya cerrada.
        const alVolver = (e: PageTransitionEvent) => e.persisted && window.location.reload()
        window.addEventListener('pageshow', alVolver)
        return () => window.removeEventListener('pageshow', alVolver)
    }, [])

    return (
        <>
            <button
                type="button"
                aria-label="Abrir menú"
                aria-haspopup="dialog"
                onClick={() => panel.current?.showModal()}
                className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-tinta hover:bg-zona"
            >
                <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
            <dialog
                ref={panel}
                aria-label="Menú"
                // El fondo oscuro es parte del <dialog>: un clic directo en él lo cierra.
                onClick={(e) => e.target === e.currentTarget && cerrar()}
                className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-white p-0 text-tinta shadow-2xl backdrop:bg-tinta/50"
            >
                <div className="flex h-full flex-col gap-4 p-4">
                    <div className="flex items-center justify-between">
                        <p className="font-display text-xl font-bold">CargaKey</p>
                        <button
                            type="button"
                            aria-label="Cerrar menú"
                            onClick={cerrar}
                            className="grid h-11 w-11 place-items-center rounded-xl text-2xl leading-none hover:bg-zona"
                        >
                            ×
                        </button>
                    </div>
                    <nav aria-label="Áreas" className="flex flex-col gap-1">
                        {AREAS.map((a) => (
                            <Link
                                key={a.area}
                                href={a.url}
                                onClick={cerrar}
                                aria-current={a.area === actual ? 'page' : undefined}
                                className="rounded-xl px-4 py-3 hover:bg-zona aria-[current=page]:bg-tinta aria-[current=page]:text-white"
                            >
                                <span className="block font-semibold">{a.nombre}</span>
                                <span className="block text-sm opacity-70">{a.detalle}</span>
                            </Link>
                        ))}
                    </nav>
                    <p className="mt-auto text-sm text-gris">Al cambiar de área se pide el PIN otra vez.</p>
                </div>
            </dialog>
        </>
    )
}

/** Para la portada: al llegar ahí se cierran las sesiones de las dos áreas. */
export function CerrarSesiones() {
    useEffect(() => entrarAlArea('inicio'), [])
    return null
}
