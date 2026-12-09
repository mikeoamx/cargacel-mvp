export default function PagarPage({ params }: { params: { id: string } }) {
    return (
        <main className="min-h-screen p-4 bg-gray-50">
            <div className="max-w-md mx-auto">
                <h1 className="text-2xl font-bold mb-4">Solicitud de Cobro</h1>
                <p className="text-gray-600">
                    Simulación de pantalla CoDi del cliente.
                </p>
                <p className="text-sm text-gray-500 mt-2">ID: {params.id}</p>
                <div className="mt-4 badge-simulado">Simulado</div>
            </div>
        </main>
    )
}
