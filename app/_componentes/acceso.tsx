'use client'

/** Campos que comparten las entradas del despachador y del gerente. */
export function CampoPersona(props: {
    etiqueta: string
    personas: { id: string; nombre: string }[]
    valor: string
    alElegir: (id: string) => void
}) {
    return (
        <div>
            <label className="etiqueta" htmlFor="persona">
                {props.etiqueta}
            </label>
            <select id="persona" className="input" value={props.valor} onChange={(e) => props.alElegir(e.target.value)}>
                {props.personas.map((p) => (
                    <option key={p.id} value={p.id}>
                        {p.nombre}
                    </option>
                ))}
            </select>
        </div>
    )
}

export function CampoPin({ valor, alEscribir }: { valor: string; alEscribir: (pin: string) => void }) {
    return (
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
                value={valor}
                onChange={(e) => alEscribir(e.target.value.replace(/\D/g, ''))}
            />
        </div>
    )
}
