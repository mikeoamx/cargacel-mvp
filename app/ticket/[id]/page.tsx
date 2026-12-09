import Ticket from './Ticket'

export default function TicketPage({ params }: { params: { id: string } }) {
    return <Ticket id={params.id} />
}
