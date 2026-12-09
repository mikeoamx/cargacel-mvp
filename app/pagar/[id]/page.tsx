import { modoDemo, walletConnectProjectId } from '@/lib/servidor/configuracion'
import Pagar from './Pagar'

export const dynamic = 'force-dynamic'

export default function PagarPage({ params }: { params: { id: string } }) {
    return <Pagar id={params.id} demo={modoDemo()} walletConnectId={walletConnectProjectId()} />
}
