import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getAdminSession } from '@/lib/session'
import AdminDashboardCharts, {
  type MonthlyTrendPoint,
  type CategoryDistributionItem,
} from '@/components/AdminDashboardCharts'
import {
  ArrowRight,
  TrendingUp,
  Search,
  Bell,
  AlertTriangle,
} from 'lucide-react'

const BULAN_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

const CHART_COLORS = [
  '#0E3B4C',
  '#1389A8',
  '#1AA3C6',
  '#4EB8D4',
  '#7FD6EE',
  '#CDEAF2',
]

export default async function AdminDashboardOverviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const searchQuery = (resolvedSearchParams.q || '').trim()

  const [
    session,
    totalPesanan,
    totalDestinasi,
    pendingCount,
    allConfirmedOrders,
    recentOrders,
    allOrdersForTrend,
    kategoriStats,
  ] = await Promise.all([
    getAdminSession(),
    prisma.pesanan.count(),
    prisma.destinasi.count(),
    prisma.pesanan.count({ where: { status: 'PENDING' } }),
    prisma.pesanan.findMany({
      where: { status: 'CONFIRMED' },
      select: { totalHarga: true },
    }),
    prisma.pesanan.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        detailPesanans: {
          include: { layanan: { select: { nama: true } } },
        },
      },
    }),
    // Query read-only tambahan untuk agregasi grafik tren bulanan aktual
    prisma.pesanan.findMany({
      select: {
        createdAt: true,
        totalHarga: true,
        status: true,
      },
    }),
    // Query read-only tambahan untuk agregasi donut top kategori destinasi aktual
    prisma.kategori.findMany({
      select: {
        id: true,
        nama: true,
        _count: { select: { destinasis: true } },
      },
      orderBy: {
        destinasis: { _count: 'desc' },
      },
    }),
  ])

  // Total pendapatan dari pesanan yang terkonfirmasi
  const totalOmset = allConfirmedOrders.reduce(
    (sum, o) => sum + (Number(o.totalHarga) || 0),
    0
  )

  // Agregasi tren booking bulanan untuk tahun berjalan (data aktual, tanpa angka fiktif)
  const tahunAktif = new Date().getFullYear()
  const monthlyTrend: MonthlyTrendPoint[] = BULAN_LABELS.map((bulan) => ({
    bulan,
    totalBooking: 0,
    terkonfirmasi: 0,
    omsetTerkonfirmasi: 0,
  }))

  for (const order of allOrdersForTrend) {
    const orderDate = new Date(order.createdAt)
    if (orderDate.getFullYear() === tahunAktif) {
      const monthIdx = orderDate.getMonth()
      monthlyTrend[monthIdx].totalBooking += 1
      if (order.status === 'CONFIRMED') {
        monthlyTrend[monthIdx].terkonfirmasi += 1
        monthlyTrend[monthIdx].omsetTerkonfirmasi += Number(order.totalHarga) || 0
      }
    }
  }

  // Agregasi distribusi kategori destinasi aktual (largest-remainder agar total tepat 100%)
  const activeCategories = kategoriStats.filter((k) => k._count.destinasis > 0)
  const totalDestinasiKategori = activeCategories.reduce(
    (sum, k) => sum + k._count.destinasis,
    0
  )
  const rawPercents = activeCategories.map((k) =>
    totalDestinasiKategori > 0
      ? (k._count.destinasis / totalDestinasiKategori) * 100
      : 0
  )
  const roundedPercents = rawPercents.map((p) => Math.floor(p))
  if (totalDestinasiKategori > 0) {
    let remainder = 100 - roundedPercents.reduce((sum, p) => sum + p, 0)
    const orderByFraction = rawPercents
      .map((p, idx) => ({ idx, frac: p - Math.floor(p) }))
      .sort((a, b) => b.frac - a.frac)
    for (let i = 0; i < orderByFraction.length && remainder > 0; i++) {
      roundedPercents[orderByFraction[i].idx] += 1
      remainder -= 1
    }
  }
  const kategoriDistribusi: CategoryDistributionItem[] = activeCategories.map(
    (k, index) => ({
      id: k.id,
      nama: k.nama,
      jumlah: k._count.destinasis,
      persen: roundedPercents[index] ?? 0,
      warna: CHART_COLORS[index % CHART_COLORS.length],
    })
  )

  // Filter ringan pada daftar recentOrders jika ada query ?q=
  const filteredRecentOrders = searchQuery
    ? recentOrders.filter((pesanan) => {
        const keyword = searchQuery.toLowerCase()
        const layananText = pesanan.detailPesanans
          .map((d) => d.layanan.nama)
          .join(' ')
          .toLowerCase()
        return (
          pesanan.kodePesanan.toLowerCase().includes(keyword) ||
          pesanan.namaPemesan.toLowerCase().includes(keyword) ||
          pesanan.telepon.toLowerCase().includes(keyword) ||
          layananText.includes(keyword)
        )
      })
    : recentOrders

  const adminNama = session?.nama || 'Admin'
  const adminInitials =
    adminNama
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'A'

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold rounded-full bg-green-100 text-green-800">
            Dikonfirmasi
          </span>
        )
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold rounded-full bg-red-100 text-red-800">
            Dibatalkan
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold rounded-full bg-yellow-100 text-yellow-800">
            Menunggu
          </span>
        )
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Atas Dashboard */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-biru-sangat-tua tracking-tight">
            Ringkasan Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          {/* Ikon Notifikasi menuju pesanan pending */}
          <Link
            href="/admin/dashboard/pesanan"
            aria-label={
              pendingCount > 0
                ? `${pendingCount} pesanan menunggu konfirmasi`
                : 'Notifikasi pesanan'
            }
            title={
              pendingCount > 0
                ? `${pendingCount} pesanan perlu diproses`
                : 'Tidak ada pesanan menunggu'
            }
            className="relative w-10 h-10 rounded-xl bg-white border border-border hover:border-tosca/50 flex items-center justify-center text-biru-tua transition-all shadow-[0_2px_10px_rgba(14,59,76,0.06)] hover:shadow-[0_4px_14px_rgba(14,59,76,0.1)] shrink-0"
          >
            <Bell className="w-4 h-4" />
            {pendingCount > 0 && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </Link>

          {/* Profil Admin */}
          <div className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-white border border-border shadow-[0_2px_10px_rgba(14,59,76,0.06)] shrink-0">
            <div className="w-8 h-8 rounded-full bg-linear-to-tr from-biru-tua to-tosca text-white text-xs font-bold flex items-center justify-center shrink-0">
              {adminInitials}
            </div>
            <div className="leading-tight hidden sm:block max-w-40">
              <span className="text-xs font-bold text-biru-sangat-tua block truncate">
                {adminNama}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Baris 1: 4 Kartu Metrik Utama (rata tengah & seimbang) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Omset Terkonfirmasi */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.13)] transition-all flex flex-col items-center justify-center text-center gap-2 min-h-34">
          <span className="text-xs text-teks-sekunder font-semibold">
            Omset Terkonfirmasi
          </span>
          <span className="text-xl sm:text-2xl font-black text-biru-sangat-tua tabular-nums tracking-tight leading-tight">
            Rp {totalOmset.toLocaleString('id-ID')}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <TrendingUp className="w-3 h-3" />
              Aktif
            </span>
            <span className="text-[11px] text-teks-sekunder">Dari pesanan aktif</span>
          </div>
        </div>

        {/* Total Booking */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.13)] transition-all flex flex-col items-center justify-center text-center gap-2 min-h-34">
          <span className="text-xs text-teks-sekunder font-semibold">
            Total Booking
          </span>
          <span className="text-xl sm:text-2xl font-black text-biru-sangat-tua tabular-nums tracking-tight leading-tight">
            {totalPesanan.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] text-teks-sekunder pt-0.5">
            Pesanan terdaftar
          </span>
        </div>

        {/* Perlu Diproses */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.13)] transition-all flex flex-col items-center justify-center text-center gap-2 min-h-34">
          <span className="text-xs text-teks-sekunder font-semibold">
            Perlu Diproses
          </span>
          <span className="text-xl sm:text-2xl font-black text-biru-sangat-tua tabular-nums tracking-tight leading-tight">
            {pendingCount.toLocaleString('id-ID')}
          </span>
          <div className="pt-0.5">
            {pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                <AlertTriangle className="w-3 h-3" />
                Segera konfirmasi
              </span>
            ) : (
              <span className="text-[11px] text-teks-sekunder">
                Status Menunggu (Pending)
              </span>
            )}
          </div>
        </div>

        {/* Destinasi Aktif */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.13)] transition-all flex flex-col items-center justify-center text-center gap-2 min-h-34">
          <span className="text-xs text-teks-sekunder font-semibold">
            Destinasi Aktif
          </span>
          <span className="text-xl sm:text-2xl font-black text-biru-sangat-tua tabular-nums tracking-tight leading-tight">
            {totalDestinasi.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] text-teks-sekunder pt-0.5">
            Lokasi wisata Magelang
          </span>
        </div>
      </section>

      {/* Baris 2: Analitik 2 Kolom (Tren Booking Bulanan + Top Kategori Destinasi) */}
      <AdminDashboardCharts
        monthlyTrend={monthlyTrend}
        tahunAktif={tahunAktif}
        kategoriDistribusi={kategoriDistribusi}
        totalDestinasiKategori={totalDestinasiKategori}
      />

      {/* Baris 3: Pesanan Masuk Terbaru */}
      <section className="bg-white rounded-2xl border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-biru-sangat-tua">
              Pesanan Masuk Terbaru
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form action="/admin/dashboard" method="GET" className="relative">
              <Search className="w-3.5 h-3.5 text-placeholder absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Cari pesanan..."
                aria-label="Filter tabel pesanan terbaru"
                className="h-9 w-48 sm:w-52 pl-8 pr-3 rounded-xl bg-biru-muda/30 border border-border text-xs text-teks-isi placeholder:text-placeholder focus:bg-white focus:outline-hidden focus:border-tosca transition-colors"
              />
            </form>

            {searchQuery && (
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center h-9 px-4 rounded-full bg-white border border-border text-teks-isi hover:bg-biru-muda/50 active:scale-95 text-xs font-semibold transition-all shrink-0"
              >
                Reset
              </Link>
            )}

            <Link
              href="/admin/dashboard/pesanan"
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-tosca hover:bg-tosca-tua active:scale-95 text-white text-xs font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(19,137,168,0.36)] transition-all shrink-0"
            >
              <span>Semua Pesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-biru-muda/40 border-b border-border text-teks-sekunder text-[11px] uppercase tracking-wider font-semibold">
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Kode Pesanan</th>
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Nama Pemesan</th>
                <th className="py-3 px-5 sm:px-6">Layanan</th>
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Kunjungan</th>
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Total Harga</th>
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-teks-isi">
              {filteredRecentOrders.length > 0 ? (
                filteredRecentOrders.map((pesanan) => (
                  <tr
                    key={pesanan.id}
                    className="hover:bg-biru-muda/25 transition-colors"
                  >
                    <td className="py-4 px-5 sm:px-6 font-mono font-bold text-tosca-tua whitespace-nowrap">
                      {pesanan.kodePesanan}
                    </td>
                    <td className="py-4 px-5 sm:px-6 whitespace-nowrap">
                      <span className="font-semibold text-biru-sangat-tua block">
                        {pesanan.namaPemesan}
                      </span>
                      <span className="text-xs text-teks-sekunder block tabular-nums">
                        {pesanan.telepon}
                      </span>
                    </td>
                    <td className="py-4 px-5 sm:px-6 max-w-xs truncate">
                      {pesanan.detailPesanans.map((d) => d.layanan.nama).join(', ') || '-'}
                    </td>
                    <td className="py-4 px-5 sm:px-6 whitespace-nowrap tabular-nums">
                      {new Date(pesanan.tanggalKunjungan).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-4 px-5 sm:px-6 font-extrabold text-biru-sangat-tua whitespace-nowrap tabular-nums">
                      Rp {Number(pesanan.totalHarga).toLocaleString('id-ID')}
                    </td>
                    <td className="py-4 px-5 sm:px-6 whitespace-nowrap">
                      {getStatusBadge(pesanan.status)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-6 text-center text-xs sm:text-sm text-teks-sekunder"
                  >
                    {searchQuery
                      ? `Tidak ada pesanan terbaru yang cocok dengan kata kunci "${searchQuery}".`
                      : 'Belum ada pesanan yang masuk.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
