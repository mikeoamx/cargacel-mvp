import Factura from './Factura'

export default function FacturaPage({ params }: { params: { id: string } }) {
    return <Factura id={params.id} />
}
