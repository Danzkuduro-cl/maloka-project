import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { StatusPesanan } from '@/generated/prisma/client'

function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): StatusPesanan | null {
  if (transactionStatus === 'capture') {
    if (fraudStatus === 'challenge') return 'PENDING'
    if (fraudStatus === 'accept' || !fraudStatus) return 'CONFIRMED'
  } else if (transactionStatus === 'settlement') {
    return 'CONFIRMED'
  } else if (
    transactionStatus === 'cancel' ||
    transactionStatus === 'deny' ||
    transactionStatus === 'expire'
  ) {
    return 'CANCELLED'
  } else if (transactionStatus === 'pending') {
    return 'PENDING'
  }
  return null
}

// POST /api/payment/webhook — Menerima notifikasi otomatis status pembayaran dari Midtrans
export async function POST(request: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) {
      return NextResponse.json(
        { success: false, message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi.' },
        { status: 500 }
      )
    }

    const body = await request.json()
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: transactionStatus,
      fraud_status: fraudStatus,
      payment_type: paymentType,
    } = body

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json(
        { success: false, message: 'Payload webhook Midtrans tidak lengkap.' },
        { status: 400 }
      )
    }

    // Verifikasi keaslian tanda tangan digital SHA-512 dari Midtrans
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex')

    if (signatureKey !== expectedSignature) {
      return NextResponse.json(
        { success: false, message: 'Invalid signature key.' },
        { status: 403 }
      )
    }

    const newStatus = mapMidtransStatus(transactionStatus, fraudStatus)

    if (newStatus) {
      await prisma.pesanan.updateMany({
        where: { kodePesanan: String(orderId) },
        data: {
          status: newStatus,
          ...(paymentType ? { paymentType: String(paymentType) } : {}),
        },
      })
    }

    return NextResponse.json({ success: true, message: 'Webhook processed.' })
  } catch (error) {
    console.error('[POST /api/payment/webhook]', error)
    return NextResponse.json(
      { success: false, message: 'Gagal memproses notifikasi Midtrans.' },
      { status: 500 }
    )
  }
}
