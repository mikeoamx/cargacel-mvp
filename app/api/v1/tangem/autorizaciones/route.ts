import { NextResponse } from 'next/server'
import type { FirmaTangem } from '@/lib/proveedores/tangem'
import { ErrorApi, idValido, leerJson, ruta } from '@/lib/servidor/api'
import { leerCobro, vistaCobro } from '@/lib/servidor/cobros'
import { cobrarConTangem } from '@/lib/servidor/tangem'

function leerFirma(f: any): FirmaTangem {
    const textos = (...campos: string[]) => campos.every((c) => typeof f[c] === 'string' && f[c].length <= 200)
    if (f.metodo === 'walletconnect' && textos('direccion', 'firma')) {
        return { metodo: 'walletconnect', direccion: f.direccion, firma: f.firma }
    }
    if ((f.metodo === 'sdk' || f.metodo === 'demo') && textos('curva', 'llavePublica', 'firma')) {
        return { metodo: f.metodo, curva: f.curva, llavePublica: f.llavePublica, firma: f.firma }
    }
    throw new ErrorApi(400, 'Firma incompleta')
}

/** Paso 2: cobra con Tangem Pay. `firma` es opcional (2º factor con la tarjeta). */
export const POST = ruta(async (request) => {
    const cuerpo = await leerJson(request)
    const cobroId = idValido(cuerpo.cobroId, 'cobroId')
    const firma = cuerpo.firma ? leerFirma(cuerpo.firma) : undefined
    await cobrarConTangem(cobroId, firma && idValido(cuerpo.retoId, 'retoId'), firma)
    return NextResponse.json(vistaCobro(cobroId, (await leerCobro(cobroId)).cobro))
})
