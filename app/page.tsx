import Link from 'next/link'
import { CerrarSesiones } from './_componentes/MenuAreas'

export default function Home() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-cobalto p-4">
            <CerrarSesiones />
            <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
                <h1 className="text-4xl">CargaKey</h1>
                <p className="mb-8 mt-1 text-gris">Paga la gasolina con tu número de celular</p>
                <div className="flex flex-col gap-3">
                    <Link href="/bomba" className="btn btn-primary">
                        App Bomba (despachador)
                    </Link>
                    <Link href="/estacion" className="btn btn-secondary">
                        Portal Estación (gerente)
                    </Link>
                </div>
                <p className="mt-8 rounded-xl bg-espera-suave p-4 text-sm text-espera">
                    Demo: CoDi, SPEI, el cargo Visa, el PAC y los SMS están simulados.
                </p>
            </div>
        </main>
    )
}
