// Tipos del dominio

export type EstadoCobro =
    | 'CREADO'
    | 'ENVIADO'
    | 'AUTORIZADO'
    | 'RECHAZADO'
    | 'EXPIRADO'
    | 'CONCILIADO'

export type CanalCobro = 'notificacion' | 'qr' | 'tangem'

export type MedioContingencia = 'efectivo' | 'tarjeta' | 'cheque'

export interface Cobro {
    id: string
    estacionId: string
    bombaId: string
    despachadorId: string
    turnoId: string
    montoCentavos: number
    celularHash: string
    celularUltimos4: string
    canal: CanalCobro
    estado: EstadoCobro
    referencia: string
    claveRastreo?: string
    creadoEn: string
    autorizadoEn?: string
    facturado: boolean
}

export interface Estacion {
    id: string
    nombreComercial: string
    limiteCobroCentavos: number
    clabe: string
    codiValidada: boolean
    creadaEn: string
}

export interface Bomba {
    numero: number
    activa: boolean
    creadaEn: string
}

export interface Despachador {
    id: string
    nombre: string
    pinHash: string
    intentos: number
    bloqueadoHasta: string | null
    creadoEn: string
}

export interface Turno {
    id: string
    despachadorId: string
    bombaId: string
    inicio: string
    fin?: string
}

export interface Contingencia {
    id: string
    estacionId: string
    bombaId: string
    despachadorId: string
    causa: string
    medio: MedioContingencia
    montoCentavos: number
    ocurridaEn: string
    sincronizadaEn?: string
}

export interface ClienteFiscal {
    celularHash: string
    rfc: string
    regimen: string
    cp: string
}

export interface Evento {
    id: string
    entidad: string
    entidadId: string
    tipo: string
    payload: Record<string, any>
    creadoEn: string
}
