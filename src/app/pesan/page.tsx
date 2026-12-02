
import { prisma } from '@/lib/prisma'
import BookingForm from '@/components/BookingForm'

export default async function PesanPage({
  searchParams,
}: {
  searchParams: Promise<{ layananId?: string }>
}) {
  const { layananId } = await searchParams
  const initialLayananId = layananId ? parseInt(layananId) : undefined

  // Ambil semua layanan yang tersedia dari database
  const layanans = await prisma.layanan.findMany({
    include: {
      destinasi: {
        select: { nama: true },
      },
    },
    orderBy: [{ tipe: 'asc' }, { harga: 'asc' }],
  })

  // Format Decimal menjadi Number agar serializable ke Client Component
  const formattedLayanans = layanans.map((l) => ({
    id: l.id,
    tipe: l.tipe,
    nama: l.nama,
    harga: Number(l.harga),
    deskripsi: l.deskripsi,
    destinasi: l.destinasi ? { nama: l.destinasi.nama } : null,
  }))

  return (
    <div className="min-h-screen bg-white pt-20 pb-8 lg:pt-24 lg:pb-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* PAGE HEADER */}
        <div className="mb-8">
          <h1
            className="text-[30px] font-extrabold leading-tight tracking-tight text-[#103D4C]"
            style={{
              textShadow: '0px 3px 6px rgba(14, 59, 76, 0.45)',
            }}
          >
            Form Pemesanan Wisata Magelang
          </h1>
        </div>

        {/* BOOKING FORM */}
        <BookingForm
          layananList={formattedLayanans}
          initialLayananId={initialLayananId}
        />
      </div>
    </div>
  )
}
