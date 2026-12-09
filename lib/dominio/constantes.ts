export const ESTACION_ID = 'gasolinera-texcoco'
export const LIMITE_COBRO_CENTAVOS = 500000
export const SEGUNDOS_EXPIRACION = 120
export const INTENTOS_PIN = 3
export const MINUTOS_BLOQUEO_PIN = 5
export const FALLOS_PARA_CONTINGENCIA = 2
export const CAUSAS_CONTINGENCIA = ['Sin conexión', 'Cliente sin CoDi', 'Falla del proveedor', 'Otra'] as const
export const REGIMENES = [
    '605 Sueldos y salarios',
    '612 Personas físicas con actividad empresarial',
    '626 RESICO',
    '601 General de ley personas morales',
    '616 Sin obligaciones fiscales',
] as const
