import { NextResponse } from 'next/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { serverClient } from '@/sanity/lib/server-client'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = String(searchParams.get('id') || '')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    // Consultar órdenes excluyendo borradores (drafts) para evitar duplicados
    const query = `*[_type == "order" && !(_id in path("drafts.**")) && payment.paymentId == $pid]{
      _id,
      _rev,
      orderNumber,
      status,
      payment,
      contact,
      services[]{
        type,
        title,
        date,
        time,
        passengers,
        pickupAddress,
        dropoffAddress,
        flightNumber,
        luggage23kg,
        luggage10kg,
        ninos,
        ninosMenores9,
        isNightTime,
        totalPrice,
        notes,
        payFullNow,
        depositPercent
      },
      notifications,
      metadata,
      addons{boatTickets,boatTicketsPrice}
    }`
    let orders = await serverClient.fetch(query, { pid: id })

    // Fallback: si solo existe borrador (caso excepcional)
    if (!orders || orders.length === 0) {
      const draftQuery = `*[_type == "order" && payment.paymentId == $pid][0..0]{
        _id,
        _rev,
        orderNumber,
        status,
        payment,
        contact,
        services[]{
          type,
          title,
          date,
          time,
          passengers,
          pickupAddress,
          dropoffAddress,
          flightNumber,
          luggage23kg,
          luggage10kg,
          ninos,
          ninosMenores9,
          isNightTime,
          totalPrice,
          notes,
          payFullNow,
          depositPercent
        },
        notifications,
        metadata,
        addons{boatTickets,boatTicketsPrice}
      }`
      orders = await serverClient.fetch(draftQuery, { pid: id })
    }

    if (!orders || !Array.isArray(orders) || orders.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Deduplicar estrictamente por orderNumber
    const uniqueOrders = Array.from(
      new Map(orders.map((o: any) => [o.orderNumber || o._id, o])).values()
    )

    return NextResponse.json({ orders: uniqueOrders })
  } catch (e: any) {
    console.error('[Orders][by-payment] Error', e)
    return NextResponse.json({ error: e?.message || 'Error' }, { status: 500 })
  }
}
