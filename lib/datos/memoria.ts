// Base de datos en memoria con el subconjunto de Firestore que usa CargaKey.
// Permite correr el demo y las pruebas sin cuenta de Firebase. Los datos se pierden al reiniciar.
import { randomBytes } from 'crypto'

type Datos = Record<string, any>

const sinUndefined = (datos: Datos): Datos =>
    structuredClone(Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined)))

class SnapshotDoc {
    constructor(readonly ref: RefDoc, private readonly datos: Datos | undefined) {}
    get id() {
        return this.ref.id
    }
    get exists() {
        return this.datos !== undefined
    }
    data() {
        return this.datos && structuredClone(this.datos)
    }
}

class SnapshotConsulta {
    constructor(readonly docs: SnapshotDoc[]) {}
    get empty() {
        return this.docs.length === 0
    }
    get size() {
        return this.docs.length
    }
}

class RefDoc {
    constructor(private readonly base: BaseMemoria, readonly ruta: string) {}
    get id() {
        return this.ruta.slice(this.ruta.lastIndexOf('/') + 1)
    }
    collection(nombre: string) {
        return new RefColeccion(this.base, `${this.ruta}/${nombre}`)
    }
    leer() {
        return new SnapshotDoc(this, this.base.documentos.get(this.ruta))
    }
    async get() {
        return this.leer()
    }
    async set(datos: Datos) {
        this.base.escribir(this.ruta, datos)
    }
    async create(datos: Datos) {
        if (this.base.documentos.has(this.ruta)) throw new Error(`Ya existe ${this.ruta}`)
        this.base.escribir(this.ruta, datos)
    }
    async update(datos: Datos) {
        const previo = this.base.documentos.get(this.ruta)
        if (!previo) throw new Error(`No existe ${this.ruta}`)
        this.base.escribir(this.ruta, { ...previo, ...datos })
    }
    onSnapshot(alCambiar: (s: SnapshotDoc) => void) {
        return this.base.suscribir(() => alCambiar(this.leer()))
    }
}

class Consulta {
    constructor(
        protected readonly base: BaseMemoria,
        protected readonly ruta: string,
        private readonly filtros: [string, unknown][] = []
    ) {}
    where(campo: string, operador: '==', valor: unknown) {
        if (operador !== '==') throw new Error(`Operador no soportado en memoria: ${operador}`)
        return new Consulta(this.base, this.ruta, [...this.filtros, [campo, valor]])
    }
    leer() {
        const prefijo = `${this.ruta}/`
        const docs = [...this.base.documentos.entries()]
            .filter(([ruta]) => ruta.startsWith(prefijo) && !ruta.slice(prefijo.length).includes('/'))
            .filter(([, d]) => this.filtros.every(([campo, valor]) => d[campo] === valor))
            .map(([ruta, d]) => new SnapshotDoc(new RefDoc(this.base, ruta), d))
        return new SnapshotConsulta(docs)
    }
    async get() {
        return this.leer()
    }
    onSnapshot(alCambiar: (s: SnapshotConsulta) => void) {
        return this.base.suscribir(() => alCambiar(this.leer()))
    }
}

class RefColeccion extends Consulta {
    doc(id = randomBytes(15).toString('base64url')) {
        return new RefDoc(this.base, `${this.ruta}/${id}`)
    }
    async add(datos: Datos) {
        const ref = this.doc()
        await ref.set(datos)
        return ref
    }
}

class Transaccion {
    readonly escrituras: (() => Promise<void>)[] = []
    get(origen: RefDoc | Consulta) {
        return origen.get()
    }
    set(ref: RefDoc, datos: Datos) {
        this.escrituras.push(() => ref.set(datos))
    }
    create(ref: RefDoc, datos: Datos) {
        this.escrituras.push(() => ref.create(datos))
    }
    update(ref: RefDoc, datos: Datos) {
        this.escrituras.push(() => ref.update(datos))
    }
}

export class BaseMemoria {
    readonly documentos = new Map<string, Datos>()
    private readonly oyentes = new Set<() => void>()
    private cola: Promise<unknown> = Promise.resolve()

    collection(nombre: string) {
        return new RefColeccion(this, nombre)
    }
    escribir(ruta: string, datos: Datos) {
        this.documentos.set(ruta, sinUndefined(datos))
        this.oyentes.forEach((oyente) => oyente())
    }
    suscribir(oyente: () => void) {
        this.oyentes.add(oyente)
        oyente()
        return () => void this.oyentes.delete(oyente)
    }
    /** Las transacciones corren de una en una, así que nunca chocan. */
    runTransaction<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T> {
        const turno = this.cola.then(async () => {
            const tx = new Transaccion()
            const resultado = await fn(tx)
            for (const escribir of tx.escrituras) await escribir()
            return resultado
        })
        this.cola = turno.catch(() => undefined)
        return turno
    }
}
