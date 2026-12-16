import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { StatusPesanan } from '@/generated/prisma/client'

// POST /api/payment/status — Sinkronisasi status pembayaran langsung ke Midtrans API (sangat berguna saat testing di localhost)
export async function POST(request: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) {
      return NextResponse.json(
        { success: false, message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi.' },
        { status: 500 }
      )
    }

    const { kodePesanan } = await request.json()
    if (!kodePesanan || typeof kodePesanan !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Kode pesanan wajib disertakan.' },
        { status: 400 }
      )
    }

    const cleanKode = kodePesanan.trim().toUpperCase()
    const authString = Buffer.from(`${serverKey}:`).toString('base64')

    const midtransRes = await fetch(
      `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(cleanKode)}/status`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Basic ${authString}`,
        },
        cache: 'no-store',
      }
    )

    const midtransData = await midtransRes.json()

    if (!midtransRes.ok) {
      return NextResponse.json(
        { success: false, message: midtransData.status_message || 'Status belum tersedia di Midtrans.' },
        { status: 400 }
      )
    }

    const txStatus = midtransData.transaction_status as string
    const fraudStatus = midtransData.fraud_status as string | undefined
    const paymentType = midtransData.payment_type as string | undefined

    let newStatus: StatusPesanan | null = null
    if (txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus !== 'challenge')) {
      newStatus = 'CONFIRMED'
    } else if (txStatus === 'cancel' || txStatus === 'deny' || txStatus === 'expire') {
      newStatus = 'CANCELLED'
    } else if (txStatus === 'pending') {
      newStatus = 'PENDING'
    }

    if (newStatus) {
      await prisma.pesanan.updateMany({
        where: { kodePesanan: cleanKode },
        data: {
          status: newStatus,
          ...(paymentType ? { paymentType } : {}),
        },
      })
    }

    return NextResponse.json({
      success: true,
      status: newStatus,
      paymentType: paymentType || null,
      transactionStatus: txStatus,
    })
  } catch (error) {
    console.error('[POST /api/payment/status]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memeriksa status pembayaran.' },
      { status: 500 }
    )
  }
}
