// Recorre la API completa contra la base en memoria, igual que el guion del demo.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { secp256k1 } from '@noble/curves/secp256k1.js'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'
import { obtenerDb } from '@/lib/firebase/admin'
import { generarFirmaHMAC } from '@/lib/proveedores/hmac'
import { tarjetaProvider } from '@/lib/proveedores/tarjeta'
import { POST as sesiones } from '@/app/api/v1/sesiones/route'
import { POST as entrarPortal, DELETE as salirPortal } from '@/app/api/v1/gerencia/sesion/route'
import { GET as eventosEstacion } from '@/app/api/v1/estaciones/[id]/eventos/route'
import { GET as estacion } from '@/app/api/v1/estaciones/[id]/route'
import { POST as crearCobro } from '@/app/api/v1/cobros/route'
import { GET as verCobro } from '@/app/api/v1/cobros/[id]/route'
import { POST as qr } from '@/app/api/v1/cobros/[id]/qr/route'
import { POST as respuesta } from '@/app/api/v1/cobros/[id]/respuesta/route'
import { POST as webhook } from '@/app/api/v1/webhooks/codi/route'
import { POST as contingencias } from '@/app/api/v1/contingencias/route'
import { GET as verCorte, POST as hacerCorte } from '@/app/api/v1/turnos/[id]/corte/route'
import { GET as datosFiscales, POST as facturar } from '@/app/api/v1/facturas/route'
import { POST as pedirReto } from '@/app/api/v1/tangem/retos/route'
import { POST as autorizarTangem } from '@/app/api/v1/tangem/autorizaciones/route'

const estacionId = 'gasolinera-texcoco'
type Ruta = (r: NextRequest, c: any) => Promise<Response>

async function llamar(ruta: Ruta, { cuerpo, id = '', query = '', headers = {} }: any = {}) {
    const request = new NextRequest(`http://localhost:3000/api${query}`, {
        method: cuerpo === undefined ? 'GET' : 'POST',
        body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
        headers,
    })
    const r = await ruta(request, { params: { id } })
    return { status: r.status, json: await r.json() }
}

const entrar = (pin = '1234') =>
    llamar(sesiones, { cuerpo: { estacionId, despachadorId: 'desp-luis', bombaId: '2', pin } })
const loginGerente = (pin = '1234') =>
    entrarPortal(
        new NextRequest('http://localhost:3000/api', {
            method: 'POST',
            body: JSON.stringify({ estacionId, gerenteId: 'ger-juan', pin }),
        }),
        {}
    )
/** Cabecera con la sesión de Juan. */
const gerente = async () => ({ cookie: (await loginGerente()).headers.get('set-cookie')!.split(';')[0] })
async function cobrar(canal = 'notificacion', montoCentavos = 50000, celular = '5512345678') {
    const { json } = await entrar()
    return llamar(crearCobro, {
        cuerpo: { estacionId, turnoId: json.turnoId, bombaId: '2', montoCentavos, celular, canal },
    })
}
const estado = async (id: string) => (await llamar(verCobro, { id })).json.estado
const eventos = async (entidadId: string) =>
    (await (await obtenerDb()).collection('eventos').where('entidadId', '==', entidadId).get()).docs.map((d) => d.data().tipo)
const envejecer = async (id: string, segundos: number) =>
    (await obtenerDb()).collection('cobros').doc(id).update({ creadoEn: new Date(Date.now() - segundos * 1000).toISOString() })

beforeEach(() => {
    ;(globalThis as any).__cargakeyDb = undefined
    vi.stubEnv('FIREBASE_PROJECT_ID', '')
    vi.stubEnv('CODI_WEBHOOK_SECRET', 'secreto-de-prueba')
    vi.stubEnv('DEMO_MODE', 'true')
    vi.stubEnv('TANGEM_DEMO', 'true')
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    return () => {
        vi.restoreAllMocks()
        vi.unstubAllEnvs()
    }
})

describe('sesión del despachador', () => {
    it('entra con 1234 y continúa el mismo turno al recargar', async () => {
        const a = await entrar()
        const b = await entrar()
        expect(a.status).toBe(200)
        expect(b.json.turnoId).toBe(a.json.turnoId)
    })
    it('tres PIN incorrectos bloquean, aunque el cuarto sea correcto', async () => {
        expect((await entrar('0000')).status).toBe(401)
        expect((await entrar('0000')).status).toBe(401)
        expect((await entrar('0000')).status).toBe(423)
        expect((await entrar('1234')).status).toBe(423)
    })
    it('la estación no expone los PIN', async () => {
        const { json } = await llamar(estacion, { id: estacionId })
        expect(json.bombas).toEqual(['1', '2', '3', '4'])
        expect(JSON.stringify(json)).not.toContain('pinHash')
    })
})

describe('cobro CoDi', () => {
    it('el cliente autoriza y queda la clave SPEI y la bitácora', async () => {
        const { status, json } = await cobrar()
        expect(status).toBe(201)
        expect(json.estado).toBe('ENVIADO')
        expect(json.url).toBe(`http://localhost:3000/pagar/${json.id}`)
        const r = await llamar(respuesta, { id: json.id, cuerpo: { accion: 'autorizar' } })
        expect(r.json.estado).toBe('AUTORIZADO')
        expect(r.json.claveRastreo).toMatch(/^SPEI/)
        expect(await eventos(json.id)).toEqual(['cobro_creado', 'cobro_enviar', 'cobro_autorizar'])
    })
    it('nunca expone el hash del celular ni el turno', async () => {
        const { json } = await cobrar()
        const visto = JSON.stringify((await llamar(verCobro, { id: json.id })).json)
        expect(visto).not.toContain('celularHash')
        expect(visto).not.toContain('turnoId')
        expect(visto).not.toContain('5512345678')
    })
    it('rechazar', async () => {
        const { json } = await cobrar()
        await llamar(respuesta, { id: json.id, cuerpo: { accion: 'rechazar' } })
        expect(await estado(json.id)).toBe('RECHAZADO')
    })
    it('QR cambia el canal y conserva la referencia', async () => {
        const { json } = await cobrar()
        const r = await llamar(qr, { id: json.id, cuerpo: {} })
        expect(r.json).toMatchObject({ canal: 'qr', referencia: json.referencia })
    })
    it('a los 120 s expira y ya no se puede autorizar', async () => {
        const { json } = await cobrar()
        await envejecer(json.id, 121)
        expect((await llamar(respuesta, { id: json.id, cuerpo: { accion: 'autorizar' } })).status).toBe(409)
        expect(await estado(json.id)).toBe('EXPIRADO')
    })
    it('valida monto, celular y turno', async () => {
        expect((await cobrar('notificacion', 500001)).status).toBe(400)
        expect((await cobrar('notificacion', 0)).status).toBe(400)
        expect((await cobrar('notificacion', 50000, '123')).status).toBe(400)
        const cuerpo = { estacionId, turnoId: 'x', bombaId: '2', montoCentavos: 1, celular: '5512345678' }
        expect((await llamar(crearCobro, { cuerpo })).status).toBe(401)
    })
})

describe('webhook CoDi', () => {
    const avisar = (aviso: object, secreto = 'secreto-de-prueba') => {
        const cuerpo = JSON.stringify(aviso)
        return llamar(webhook, { cuerpo, headers: { 'x-codi-signature': generarFirmaHMAC(cuerpo, secreto) } })
    }
    it('rechaza una firma inválida sin tocar el cobro', async () => {
        const { json } = await cobrar()
        const r = await avisar({ cobroId: json.id, estado: 'AUTORIZADO', claveRastreo: 'X' }, 'otro')
        expect(r.status).toBe(401)
        expect(await estado(json.id)).toBe('ENVIADO')
    })
    it('es idempotente y no acepta otro monto ni estados inventados', async () => {
        const { json } = await cobrar()
        const aviso = { cobroId: json.id, estado: 'AUTORIZADO', claveRastreo: 'SPEI1', montoCentavos: 50000 }
        expect((await avisar({ ...aviso, montoCentavos: 1 })).status).toBe(409)
        expect((await avisar({ ...aviso, estado: 'CONCILIADO' })).status).toBe(400)
        expect((await avisar(aviso)).status).toBe(200)
        expect((await avisar(aviso)).status).toBe(200)
        expect((await eventos(json.id)).filter((t) => t === 'cobro_autorizar')).toHaveLength(1)
    })
    it('no autoriza cobros de Tangem', async () => {
        const { json } = await cobrar('tangem')
        expect((await avisar({ cobroId: json.id, estado: 'AUTORIZADO', claveRastreo: 'X' })).status).toBe(409)
    })
})

describe('Tangem Pay', () => {
    const tarjeta = secp256k1.utils.randomSecretKey()
    const firmar = (hash: string, llave = tarjeta, metodo = 'sdk') => ({
        metodo,
        curva: 'secp256k1',
        llavePublica: bytesToHex(secp256k1.getPublicKey(llave)),
        firma: bytesToHex(secp256k1.sign(hexToBytes(hash), llave, { prehash: false })),
    })
    const reto = async (cobroId: string) => (await llamar(pedirReto, { cuerpo: { cobroId } })).json
    const pagar = (cuerpo: object) => llamar(autorizarTangem, { cuerpo })

    it('confirmar sin tarjeta', async () => {
        const { json } = await cobrar('tangem', 45000)
        const r = await pagar({ cobroId: json.id })
        expect(r.json).toMatchObject({ estado: 'AUTORIZADO', canal: 'tangem', tangemMetodo: 'confirmar' })
        expect(r.json.claveRastreo).toMatch(/^VISA-/)
    })
    it('tocar la tarjeta: reto → firma → autorizado', async () => {
        const { json } = await cobrar('tangem', 45000)
        const { retoId, hash, mensaje } = await reto(json.id)
        expect(mensaje).toContain('$450.00')
        const r = await pagar({ cobroId: json.id, retoId, firma: firmar(hash) })
        expect(r.json).toMatchObject({ estado: 'AUTORIZADO', tangemMetodo: 'sdk' })
    })
    it('rechaza una firma falsa y el cobro sigue esperando', async () => {
        const { json } = await cobrar('tangem')
        const { retoId } = await reto(json.id)
        const r = await pagar({ cobroId: json.id, retoId, firma: firmar('00'.repeat(32)) })
        expect(r.status).toBe(401)
        expect(await estado(json.id)).toBe('ENVIADO')
    })
    it('el reto de un cobro no sirve para otro', async () => {
        const a = (await cobrar('tangem')).json
        const b = (await cobrar('tangem')).json
        const { retoId, hash } = await reto(a.id)
        expect((await pagar({ cobroId: b.id, retoId, firma: firmar(hash) })).status).toBe(404)
    })
    it('un reto vencido no sirve', async () => {
        const { json } = await cobrar('tangem')
        const { retoId, hash } = await reto(json.id)
        await (await obtenerDb()).collection('retosTangem').doc(retoId).update({ expiraEn: '2020-01-01T00:00:00Z' })
        expect((await pagar({ cobroId: json.id, retoId, firma: firmar(hash) })).status).toBe(409)
    })
    it('el celular queda ligado a su tarjeta: otra tarjeta no pasa', async () => {
        const a = (await cobrar('tangem')).json
        const ra = await reto(a.id)
        await pagar({ cobroId: a.id, retoId: ra.retoId, firma: firmar(ra.hash) })
        const b = (await cobrar('tangem')).json
        const rb = await reto(b.id)
        const ajena = firmar(rb.hash, secp256k1.utils.randomSecretKey())
        expect((await pagar({ cobroId: b.id, retoId: rb.retoId, firma: ajena })).status).toBe(403)
        expect((await pagar({ cobroId: b.id, retoId: rb.retoId, firma: firmar(rb.hash) })).status).toBe(200)
    })
    it('dos toques a la vez hacen un solo cargo', async () => {
        const cargo = vi.spyOn(tarjetaProvider, 'cobrarToken')
        const { json } = await cobrar('tangem')
        const r = await Promise.all([pagar({ cobroId: json.id }), pagar({ cobroId: json.id })])
        expect(r.map((x) => x.status).sort()).toEqual([200, 409])
        expect(cargo).toHaveBeenCalledTimes(1)
    })
    it('si la tarjeta falla, el cobro se puede reintentar', async () => {
        vi.spyOn(tarjetaProvider, 'cobrarToken').mockRejectedValueOnce(new Error('caído'))
        const { json } = await cobrar('tangem')
        expect((await pagar({ cobroId: json.id })).status).toBe(502)
        expect((await pagar({ cobroId: json.id })).status).toBe(200)
    })
    it('apagado con TANGEM_DEMO=false, y la tarjeta demo con DEMO_MODE=false', async () => {
        const { json } = await cobrar('tangem')
        const { retoId, hash } = await reto(json.id)
        vi.stubEnv('DEMO_MODE', 'false')
        expect((await pagar({ cobroId: json.id, retoId, firma: firmar(hash, tarjeta, 'demo') })).status).toBe(403)
        vi.stubEnv('TANGEM_DEMO', 'false')
        expect((await pagar({ cobroId: json.id })).status).toBe(403)
        expect((await cobrar('tangem')).status).toBe(403)
    })
    it('no se puede pagar un cobro CoDi por la API de Tangem', async () => {
        const { json } = await cobrar()
        expect((await pagar({ cobroId: json.id })).status).toBe(409)
    })
})

describe('contingencias', () => {
    it('acepta lotes, no duplica al reenviar y reporta las inválidas', async () => {
        const { turnoId } = (await entrar()).json
        const buena = {
            id: 'c-1',
            estacionId,
            turnoId,
            bombaId: '2',
            causa: 'Sin conexión',
            medio: 'efectivo',
            montoCentavos: 30000,
            ocurridaEn: '2026-12-09T18:00:00Z',
        }
        const lote = { contingencias: [buena, { ...buena, id: 'c-2', medio: 'cripto' }] }
        await llamar(contingencias, { cuerpo: lote })
        const r = await llamar(contingencias, { cuerpo: lote })
        expect(r.json.guardadas).toEqual(['c-1'])
        expect(r.json.rechazadas).toEqual([{ id: 'c-2', error: 'Medio inválido' }])
        expect((await (await obtenerDb()).collection('contingencias').get()).size).toBe(1)
        expect(await eventos('c-1')).toEqual(['contingencia_registrada'])
    })
})

describe('corte de turno', () => {
    it('espera a los cobros pendientes, concilia y cierra el turno', async () => {
        const { turnoId } = (await entrar()).json
        const a = (await cobrar()).json
        await llamar(respuesta, { id: a.id, cuerpo: { accion: 'autorizar' } })
        const b = (await cobrar('tangem', 45000)).json
        expect((await llamar(hacerCorte, { id: turnoId, cuerpo: {}, headers: await gerente() })).status).toBe(409)
        await llamar(autorizarTangem, { cuerpo: { cobroId: b.id } })

        const previa = (await llamar(verCorte, { id: turnoId, headers: await gerente() })).json
        expect(previa.fin).toBeNull()
        expect(await estado(a.id)).toBe('AUTORIZADO')

        const r = await llamar(hacerCorte, { id: turnoId, cuerpo: {}, headers: await gerente() })
        expect(r.json.autorizados.porCanal).toEqual({ notificacion: 50000, qr: 0, tangem: 45000 })
        expect(await estado(a.id)).toBe('CONCILIADO')
        const cuerpo = { estacionId, turnoId, bombaId: '2', montoCentavos: 100, celular: '5512345678' }
        expect((await llamar(crearCobro, { cuerpo })).status).toBe(401)
        expect((await llamar(hacerCorte, { id: turnoId, cuerpo: {}, headers: await gerente() })).json).toEqual(r.json)
    })
})

describe('factura', () => {
    const fiscal = { rfc: 'PEPJ800101AB1', regimen: '612 Personas físicas con actividad empresarial', cp: '56100' }
    it('timbra una vez y recuerda los datos del celular', async () => {
        const { json } = await cobrar()
        expect((await llamar(facturar, { cuerpo: { cobroId: json.id, ...fiscal } })).status).toBe(409)
        await llamar(respuesta, { id: json.id, cuerpo: { accion: 'autorizar' } })
        const r = await llamar(facturar, { cuerpo: { cobroId: json.id, ...fiscal } })
        expect(r.status).toBe(201)
        expect((await llamar(facturar, { cuerpo: { cobroId: json.id, ...fiscal } })).status).toBe(409)
        const otro = (await cobrar()).json
        await llamar(respuesta, { id: otro.id, cuerpo: { accion: 'autorizar' } })
        expect((await llamar(datosFiscales, { query: `?cobroId=${otro.id}` })).json.datos).toEqual(fiscal)
    })
    it('valida RFC, régimen y CP', async () => {
        const { json } = await cobrar()
        for (const malo of [{ rfc: 'XX' }, { regimen: 'x' }, { cp: '1' }]) {
            expect((await llamar(facturar, { cuerpo: { cobroId: json.id, ...fiscal, ...malo } })).status).toBe(400)
        }
    })
})

describe('portal de estación', () => {
    it('sin sesión de gerente no deja ver ni cerrar turnos', async () => {
        const turnoId = (await entrar()).json.turnoId
        expect((await llamar(eventosEstacion, { id: estacionId })).status).toBe(401)
        expect((await llamar(verCorte, { id: turnoId })).status).toBe(401)
        expect((await llamar(hacerCorte, { id: turnoId, cuerpo: {} })).status).toBe(401)
    })

    it('Juan entra con su PIN, en una cookie que el navegador no puede leer', async () => {
        const r = await loginGerente()
        expect(r.status).toBe(200)
        expect(await r.json()).toEqual({ nombre: 'Juan' })
        expect(r.headers.get('set-cookie')).toMatch(/HttpOnly/i)
        expect(r.headers.get('set-cookie')).toMatch(/SameSite=strict/i)
        const turnoId = (await entrar()).json.turnoId
        expect((await llamar(verCorte, { id: turnoId, headers: await gerente() })).status).toBe(200)
    })

    it('bloquea a Juan al tercer PIN incorrecto, aunque luego escriba el bueno', async () => {
        for (const esperado of [401, 401, 423]) expect((await loginGerente('0000')).status).toBe(esperado)
        expect((await loginGerente()).status).toBe(423)
        expect((await entrar()).status).toBe(200) // Luis no se bloquea
    })

    it('el PIN de Luis no abre el portal', async () => {
        const r = await llamar(entrarPortal, { cuerpo: { estacionId, gerenteId: 'desp-luis', pin: '1234' } })
        expect(r.status).toBe(401)
    })

    it('rechaza sesiones alteradas, de otra estación o vencidas', async () => {
        const turnoId = (await entrar()).json.turnoId
        const ver = async (cookie: string, query = '') => (await llamar(verCorte, { id: turnoId, query, headers: { cookie } })).status
        const { cookie } = await gerente()
        const [est, quien, vence, firma] = cookie.replace('cargakey-gerente=', '').split('.')
        expect(await ver(`cargakey-gerente=${est}.${quien}.${Number(vence) + 1}.${firma}`)).toBe(401)
        expect(await ver('cargakey-gerente=a.b.9999999999999.')).toBe(401)
        expect(await ver(cookie, '?estacionId=otra-estacion')).toBe(401)
        vi.spyOn(Date, 'now').mockReturnValue(Number(vence) + 1)
        expect(await ver(cookie)).toBe(401)
    })

    it('al salir borra la sesión', async () => {
        const r = await salirPortal(new NextRequest('http://localhost:3000/api', { method: 'DELETE' }), {})
        expect(r.headers.get('set-cookie')).toMatch(/cargakey-gerente=;.*Max-Age=0/i)
    })
})
