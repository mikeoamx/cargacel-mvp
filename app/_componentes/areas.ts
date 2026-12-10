'use client'

// Cada pestaña recuerda solo el área en la que está. Al pasar a otra, la sesión anterior se cierra
// y hay que volver a escribir el PIN.
export const SESION_BOMBA = 'cargakey-sesion'
export const SESION_GERENTE = 'cargakey-gerente'

export type Area = 'inicio' | 'bomba' | 'estacion'

export function salirDelPortal() {
    if (!sessionStorage.getItem(SESION_GERENTE)) return
    sessionStorage.removeItem(SESION_GERENTE)
    void fetch('/api/v1/gerencia/sesion', { method: 'DELETE', keepalive: true }).catch(() => {})
}

/** Se llama al abrir cada área, antes de leer su sesión. */
export function entrarAlArea(area: Area) {
    if (area !== 'bomba') sessionStorage.removeItem(SESION_BOMBA)
    if (area !== 'estacion') salirDelPortal()
}
