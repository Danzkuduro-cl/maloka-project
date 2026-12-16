import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const MIDTRANS_SNAP_URL = 'https://app.sandbox.midtrans.com/snap/v1/transactions'

// POST /api/payment/token — Membuat atau mengambil Snap Token Midtrans untuk sebuah pesanan
export async function POST(request: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    if (!serverKey) {
      return NextResponse.json(
        { success: false, message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di server.' },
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

    const pesanan = await prisma.pesanan.findUnique({
      where: { kodePesanan: kodePesanan.trim().toUpperCase() },
      include: {
        detailPesanans: {
          include: {
            layanan: {
              select: { id: true, nama: true, harga: true },
            },
          },
        },
      },
    })

    if (!pesanan) {
      return NextResponse.json(
        { success: false, message: 'Pesanan tidak ditemukan.' },
        { status: 404 }
      )
    }

    if (pesanan.status === 'CONFIRMED') {
      return NextResponse.json(
        { success: false, message: 'Pesanan ini sudah dibayar dan dikonfirmasi.' },
        { status: 400 }
      )
    }

    if (pesanan.status === 'CANCELLED') {
      return NextResponse.json(
        { success: false, message: 'Pesanan ini sudah dibatalkan.' },
        { status: 400 }
      )
    }

    // Jika snapToken sudah pernah dibuat sebelumnya, gunakan kembali token yang sama
    if (pesanan.snapToken) {
      return NextResponse.json({
        success: true,
        token: pesanan.snapToken,
      })
    }

    const itemDetails = pesanan.detailPesanans.map((d) => ({
      id: String(d.layananId),
      price: Math.round(Number(d.layanan.harga)),
      quantity: d.jumlah,
      name: d.layanan.nama.slice(0, 50),
    }))

    const grossAmount =
      itemDetails.length > 0
        ? itemDetails.reduce((sum, item) => sum + item.price * item.quantity, 0)
        : Math.round(Number(pesanan.totalHarga))

    const payload = {
      transaction_details: {
        order_id: pesanan.kodePesanan,
        gross_amount: grossAmount,
      },
      customer_details: {
        first_name: pesanan.namaPemesan,
        email: pesanan.email,
        phone: pesanan.telepon,
      },
      ...(itemDetails.length > 0 ? { item_details: itemDetails } : {}),
    }

    const authString = Buffer.from(`${serverKey}:`).toString('base64')
    const midtransRes = await fetch(MIDTRANS_SNAP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${authString}`,
      },
      body: JSON.stringify(payload),
    })

    const midtransData = await midtransRes.json()

    if (!midtransRes.ok || !midtransData.token) {
      console.error('[Midtrans Snap Error]', midtransData)
      return NextResponse.json(
        {
          success: false,
          message:
            midtransData.error_messages?.[0] ||
            'Gagal membuat sesi pembayaran Midtrans. Periksa Server Key Sandbox.',
        },
        { status: 502 }
      )
    }

    await prisma.pesanan.update({
      where: { id: pesanan.id },
      data: { snapToken: midtransData.token },
    })

    return NextResponse.json({
      success: true,
      token: midtransData.token,
      redirectUrl: midtransData.redirect_url,
    })
  } catch (error) {
    console.error('[POST /api/payment/token]', error)
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan saat menyiapkan pembayaran.' },
      { status: 500 }
    )
  }
}
