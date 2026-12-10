import type { ReactNode } from 'react'

export function Pantalla(props: { titulo: string; menu?: ReactNode; pastilla?: ReactNode; children: ReactNode }) {
    const { titulo, menu, pastilla, children } = props
    return (
        <main className="min-h-screen bg-zona/50 sm:py-8">
            <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white sm:min-h-0 sm:rounded-3xl sm:shadow-xl">
                <header className="flex items-center justify-between gap-2 border-b border-linea px-5 py-4">
                    <div className="flex items-center gap-2">
                        {menu}
                        <h1 className="text-lg">{titulo}</h1>
                    </div>
                    {pastilla}
                </header>
                <div className="flex flex-1 flex-col gap-4 p-5">{children}</div>
            </div>
        </main>
    )
}

const TONOS = {
    info: 'bg-zona text-tinta',
    espera: 'bg-espera-suave text-espera',
    ok: 'bg-ok-suave text-ok',
    mal: 'bg-mal-suave text-mal',
}

export function Aviso({ tono, titulo, children }: { tono: keyof typeof TONOS; titulo: string; children?: ReactNode }) {
    return (
        <div role="status" className={`flex flex-col items-center gap-1 rounded-2xl p-4 text-center ${TONOS[tono]}`}>
            <strong className="font-display text-2xl">{titulo}</strong>
            <div className="space-y-1 text-sm text-gris">{children}</div>
        </div>
    )
}

export function Girador() {
    return (
        <div
            aria-hidden
            className="mx-auto h-7 w-7 animate-spin rounded-full border-[3px] border-[#f2d79f] border-t-espera motion-reduce:animate-none"
        />
    )
}

export function MensajeError({ children }: { children: ReactNode }) {
    return children ? (
        <p role="alert" className="text-sm font-medium text-mal">
            {children}
        </p>
    ) : null
}

export const NOMBRE_CANAL = { notificacion: 'CoDi', qr: 'QR CoDi', tangem: 'Tangem Pay' } as const
