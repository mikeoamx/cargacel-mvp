import { modoDemo, segundosParaQr, tangemActivo } from '@/lib/servidor/configuracion'
import Bomba from './Bomba'

export const dynamic = 'force-dynamic'

export default function BombaPage() {
    return <Bomba demo={modoDemo()} tangem={tangemActivo()} segundosQr={segundosParaQr()} />
}
