'use client'

// Contingencias guardadas en el celular (IndexedDB) hasta que el servidor las confirme.
import { pedir } from '@/app/_componentes/api'

export interface ContingenciaLocal {
    id: string
    estacionId: string
    turnoId: string
    bombaId: string
    causa: string
    medio: string
    montoCentavos: number
    ocurridaEn: string
}

function abrir(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const r = indexedDB.open('cargakey', 1)
        r.onupgradeneeded = () => r.result.createObjectStore('contingencias', { keyPath: 'id' })
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
    })
}

async function usar<T>(modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await abrir()
    try {
        return await new Promise<T>((resolve, reject) => {
            const tx = db.transaction('contingencias', modo)
            const r = accion(tx.objectStore('contingencias'))
            tx.oncomplete = () => resolve(r.result)
            tx.onerror = () => reject(tx.error)
            tx.onabort = () => reject(tx.error)
        })
    } finally {
        db.close()
    }
}

export const guardarLocal = (c: ContingenciaLocal) => usar('readwrite', (a) => a.put(c))
export const leerPendientes = () => usar<ContingenciaLocal[]>('readonly', (a) => a.getAll())

// crypto.randomUUID no existe cuando se abre por http desde otro celular de la red.
export function nuevoId(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Manda lo pendiente y borra solo lo que el servidor confirmó. Regresa cuántas quedan. */
export async function sincronizar(): Promise<number> {
    const pendientes = await leerPendientes()
    if (!pendientes.length) return 0
    const { guardadas } = await pedir<{ guardadas: string[] }>('/api/v1/contingencias', {
        contingencias: pendientes.slice(0, 100),
    })
    for (const id of guardadas) await usar('readwrite', (a) => a.delete(id))
    return pendientes.length - guardadas.length
}
