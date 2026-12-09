import Link from 'next/link'

export default function Home() {
    return (
        <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-cobalto to-blue-600">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8">
                <h1 className="text-4xl font-bold text-center mb-2 text-gray-900">
                    CargaCel
                </h1>
                <p className="text-center text-gray-600 mb-8">
                    Cobra gasolina con número de celular
                </p>

                <div className="space-y-4">
                    <Link href="/bomba" className="block">
                        <button className="w-full btn btn-primary">
                            App Bomba (Despachador)
                        </button>
                    </Link>

                    <Link href="/estacion" className="block">
                        <button className="w-full btn btn-secondary">
                            Portal Estación (Gerente)
                        </button>
                    </Link>
                </div>

                <div className="mt-8 p-4 bg-yellow-50 rounded-lg">
                    <p className="text-sm text-yellow-800">
                        <span className="font-semibold">Demo:</span> Todos los proveedores (CoDi, SPEI, PAC, SMS) están simulados para el hackathon.
                    </p>
                </div>
            </div>
        </main>
    )
}
