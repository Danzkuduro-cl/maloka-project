'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Loader2,
  X,
  AlertCircle,
  Users,
  Phone,
  Mail,
  Calendar,
  CreditCard,
  MessageSquareText,
} from 'lucide-react'

interface DetailItem {
  id: number
  jumlah: number
  subtotal: number | string
  layanan: {
    nama: string
    tipe: string
    harga: number | string
  }
}

interface Pesanan {
  id: number
  kodePesanan: string
  namaPemesan: string
  email: string
  telepon: string
  tanggalKunjungan: string
  jumlahOrang: number
  totalHarga: number | string
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  catatan?: string | null
  paymentType?: string | null
  createdAt: string
  updatedAt?: string
  detailPesanans: DetailItem[]
}

type PesananTabKey = 'ALL' | 'CONFIRMED' | 'PENDING' | 'CANCELLED'

const PESANAN_TABS: { value: PesananTabKey; label: string }[] = [
  { value: 'ALL', label: 'Semua Pesanan' },
  { value: 'CONFIRMED', label: 'Dikonfirmasi' },
  { value: 'PENDING', label: 'Menunggu Konfirmasi' },
  { value: 'CANCELLED', label: 'Dibatalkan' },
]

const TIPE_LABELS: Record<string, string> = {
  TIKET: 'Tiket Masuk',
  TOUR_GUIDE: 'Tour Guide',
  PENGINAPAN: 'Penginapan',
  TRANSPORTASI: 'Transportasi',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'WS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function formatRupiah(value: number | string): string {
  const num = Number(value) || 0
  return `Rp ${num.toLocaleString('id-ID')}`
}

function formatTanggalKunjungan(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatWaktuPemesanan(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const diffMs = Date.now() - d.getTime()
  const diffMinutes = Math.floor(diffMs / 60_000)

  if (diffMinutes >= 0 && diffMinutes < 1) return 'Baru saja'
  if (diffMinutes >= 1 && diffMinutes < 60) return `${diffMinutes} mnt lalu`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours >= 1 && diffHours < 24) return `${diffHours} jam lalu`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays >= 1 && diffDays < 7) return `${diffDays} hari lalu`

  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTimeLengkap(iso?: string): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminPesananPage() {
  const [pesanans, setPesanans] = useState<Pesanan[]>([])

  const [activeTab, setActiveTab] = useState<PesananTabKey>('ALL')

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [successMsg, setSuccessMsg] = useState('')
  const [actionError, setActionError] = useState('')

  // Modal state
  const [detailPesanan, setDetailPesanan] = useState<Pesanan | null>(null)
  const [reasonPesanan, setReasonPesanan] = useState<Pesanan | null>(null)

  const fetchAllOrders = async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true)
      setLoadError('')
      const resPes = await fetch('/api/admin/pesanan')
      const dataPes = await resPes.json()

      if (!resPes.ok || !dataPes.success) {
        setLoadError(dataPes.message || 'Gagal memuat daftar pesanan.')
      } else {
        setPesanans(dataPes.data)
      }
    } catch (err) {
      console.error(err)
      setLoadError('Terjadi kesalahan jaringan saat memuat data pesanan.')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        setLoadError('')
        const resPes = await fetch('/api/admin/pesanan')
        const dataPes = await resPes.json()
        if (cancelled) return

        if (!resPes.ok || !dataPes.success) {
          setLoadError(dataPes.message || 'Gagal memuat daftar pesanan.')
        } else {
          setPesanans(dataPes.data)
        }
      } catch (err) {
        console.error(err)
        if (!cancelled) {
          setLoadError('Terjadi kesalahan jaringan saat memuat data pesanan.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const filteredPesanans = useMemo(() => {
    switch (activeTab) {
      case 'CONFIRMED':
        return pesanans.filter((p) => p.status === 'CONFIRMED')
      case 'PENDING':
        return pesanans.filter((p) => p.status === 'PENDING')
      case 'CANCELLED':
        return pesanans.filter((p) => p.status === 'CANCELLED')
      default:
        return pesanans
    }
  }, [pesanans, activeTab])

  const handleTabChange = (tab: PesananTabKey) => {
    setActiveTab(tab)
  }

  const handleUpdateStatus = async (
    pesanan: Pesanan,
    status: 'CONFIRMED' | 'CANCELLED'
  ) => {
    if (
      status === 'CANCELLED' &&
      !confirm(
        `Batalkan pesanan "${pesanan.kodePesanan}" atas nama ${pesanan.namaPemesan}?`
      )
    ) {
      return
    }

    try {
      setUpdatingId(pesanan.id)
      setActionError('')
      setSuccessMsg('')
      const res = await fetch(`/api/admin/pesanan/${pesanan.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setActionError(data.message || 'Gagal memperbarui status pesanan.')
        return
      }

      const updatedAt = data.data?.updatedAt ?? new Date().toISOString()
      setPesanans((prev) =>
        prev.map((p) => (p.id === pesanan.id ? { ...p, status, updatedAt } : p))
      )
      setDetailPesanan((prev) =>
        prev && prev.id === pesanan.id ? { ...prev, status, updatedAt } : prev
      )
      setSuccessMsg(
        status === 'CONFIRMED'
          ? `Pesanan ${pesanan.kodePesanan} berhasil dikonfirmasi.`
          : `Pesanan ${pesanan.kodePesanan} berhasil dibatalkan.`
      )
    } catch (err) {
      console.error(err)
      setActionError('Terjadi kesalahan jaringan saat memperbarui status pesanan.')
    } finally {
      setUpdatingId(null)
    }
  }

  const renderStatusBadge = (status: Pesanan['status']) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E6F7F9] text-[#00796B] border border-[#009688]/25 whitespace-nowrap">
            Dikonfirmasi
          </span>
        )
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FEF2F2] text-red-600 border border-red-200/80 whitespace-nowrap">
            Dibatalkan
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FEF5E6] text-[#9A6005] border border-[#F9A524]/35 whitespace-nowrap">
            Menunggu Konfirmasi
          </span>
        )
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Halaman — identik dengan Kelola Layanan */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E384C] tracking-tight">
            Kelola Pesanan Wisata
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Bubble Profil Admin — identik dengan halaman Kelola Layanan */}
          <div className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-white border border-border shadow-[0_2px_10px_rgba(14,59,76,0.06)] shrink-0">
            <div className="w-8 h-8 rounded-full bg-linear-to-tr from-[#0E384C] to-[#1AA3C6] text-white text-xs font-bold flex items-center justify-center shrink-0">
              AM
            </div>
            <div className="leading-tight hidden sm:block max-w-40">
              <span className="text-xs font-bold text-[#0E384C] block truncate">
                Administrator Maloka
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigasi Tab Status Pesanan (lebar ringkas sesuai panjang 4 tab) */}
      <div className="max-w-full">
        <nav
          aria-label="Tab Status Pesanan"
          className="inline-flex max-w-full bg-white rounded-2xl border border-[#E5F5F8] p-1.5 shadow-[0_4px_16px_rgba(14,59,76,0.06)] items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
          {PESANAN_TABS.map((tab) => {
            const isActive = activeTab === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleTabChange(tab.value)}
                className={`h-9 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#1AA3C6] text-white shadow-xs'
                    : 'text-[#4A5568] hover:text-[#0E384C] hover:bg-[#E6F7F9]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Notifikasi Sukses */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-[#E6F7F9] border border-[#009688]/30 text-[#0E384C] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 shadow-[0_2px_10px_rgba(14,59,76,0.05)]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#009688] shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            aria-label="Tutup notifikasi"
            className="text-[#4A5568] hover:text-[#0E384C] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Notifikasi Error Aksi */}
      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="Tutup pesan error"
            className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Notifikasi Error Muat Data */}
      {loadError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAllOrders(true)}
            className="px-3 py-1 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Container Tabel Daftar Pesanan */}
      <div className="bg-white rounded-2xl border border-[#E5F5F8] shadow-[0_4px_18px_rgba(14,59,76,0.06)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[15.5%]" />
              <col className="w-[17%]" />
              <col className="w-[25.5%]" />
              <col className="w-[9.5%]" />
              <col className="w-[14.5%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[#E5F5F8] bg-[#F8FCFE] text-[11px] font-bold text-[#4A5568] uppercase tracking-wider">
                <th className="py-3.5 pl-5 pr-3 whitespace-nowrap">Kode &amp; Pemesan</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Kontak</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Kunjungan &amp; Layanan</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Total Harga</th>
                <th className="py-3.5 pl-3 pr-3 whitespace-nowrap">Status</th>
                <th className="py-3.5 pl-3 pr-5 whitespace-nowrap">
                  Aksi / Tindakan
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E5F5F8]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2.5 text-[#1AA3C6]" />
                    <p className="text-xs sm:text-sm font-medium text-[#4A5568]">
                      Memuat data pesanan dari Supabase...
                    </p>
                  </td>
                </tr>
              ) : filteredPesanans.length > 0 ? (
                filteredPesanans.map((p) => {
                  const isBusy = updatingId === p.id
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[#F0F9FF]/45 transition-colors align-middle"
                    >
                      {/* Kode & Pemesan (ruang lebih lega, tanpa bulatan/avatar inisial) */}
                      <td className="py-4 pl-5 pr-3 align-top">
                        <span className="font-extrabold text-[#166D86] text-[15px] tabular-nums leading-snug block whitespace-nowrap">
                          {p.kodePesanan}
                        </span>
                        <span className="font-bold text-[#0E384C] text-sm block leading-snug mt-1 break-words">
                          {p.namaPemesan}
                        </span>
                        <span className="text-xs text-[#64748B] block leading-snug mt-1">
                          {formatWaktuPemesanan(p.createdAt)}
                        </span>
                      </td>

                      {/* Kontak (ruang lebih lega agar telepon & email jelas terbaca) */}
                      <td className="py-4 px-3 align-top">
                        <span className="font-bold text-[#0E384C] text-sm tabular-nums block whitespace-nowrap">
                          {p.telepon}
                        </span>
                        <span className="text-xs text-[#4A5568] block mt-1 leading-snug break-words">
                          {p.email}
                        </span>
                      </td>

                      {/* Kunjungan & Rincian Layanan / Paket (struktur tetap, hierarki & alignment dirapikan) */}
                      <td className="py-4 px-3 align-top">
                        <dl className="flex flex-col gap-1.5 text-xs leading-snug">
                          <div className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-1.5 items-baseline">
                            <dt className="text-[#64748B] font-medium whitespace-nowrap">
                              Tanggal Kunjungan:
                            </dt>
                            <dd className="text-[#0E384C] font-bold">
                              {formatTanggalKunjungan(p.tanggalKunjungan)}
                            </dd>
                          </div>
                          <div className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-1.5 items-baseline">
                            <dt className="text-[#64748B] font-medium whitespace-nowrap">
                              Jumlah Pengunjung:
                            </dt>
                            <dd className="text-[#0E384C] font-semibold tabular-nums">
                              {p.jumlahOrang} Orang
                            </dd>
                          </div>

                          {p.detailPesanans.map((d) => (
                            <div key={d.id} className="flex flex-col gap-1.5">
                              <div className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-1.5 items-baseline">
                                <dt className="text-[#64748B] font-medium whitespace-nowrap">
                                  Layanan/Paket:
                                </dt>
                                <dd className="text-[#0E384C] font-bold leading-snug break-words">
                                  {d.layanan.nama}
                                </dd>
                              </div>
                              <div className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-1.5 items-baseline">
                                <dt className="text-[#64748B] font-medium whitespace-nowrap">
                                  Jumlah Pesanan:
                                </dt>
                                <dd className="text-[#0E384C] font-semibold tabular-nums">
                                  {d.jumlah}
                                </dd>
                              </div>
                            </div>
                          ))}

                          {p.catatan?.trim() && (
                            <div className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-1.5 items-baseline">
                              <dt className="text-[#64748B] font-medium whitespace-nowrap">
                                Keterangan:
                              </dt>
                              <dd className="text-[#4A5568] leading-snug break-words">
                                {p.catatan.trim()}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </td>

                      {/* Total Harga */}
                      <td className="py-4 px-3 whitespace-nowrap align-top">
                        <span className="font-extrabold text-[#0E384C] text-sm tabular-nums">
                          {formatRupiah(p.totalHarga)}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 pl-3 pr-3 whitespace-nowrap align-top">
                        {renderStatusBadge(p.status)}
                      </td>

                      {/* Aksi / Tindakan — dirapatkan dengan kolom Status agar tidak ada jarak kosong berlebih */}
                      <td className="py-4 pl-3 pr-5 whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-2">
                          {p.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleUpdateStatus(p, 'CONFIRMED')
                                }}
                                disabled={isBusy}
                                title="Konfirmasi Pesanan"
                                aria-label={`Konfirmasi pesanan ${p.kodePesanan}`}
                                className="h-9 px-3.5 rounded-lg bg-[#E6F5FA] hover:bg-[#1AA3C6] text-[#166D86] hover:text-white text-xs font-semibold inline-flex items-center justify-center transition-colors duration-200 disabled:opacity-50 cursor-pointer shrink-0"
                              >
                                {isBusy ? 'Memproses...' : 'Konfirmasi'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleUpdateStatus(p, 'CANCELLED')
                                }}
                                disabled={isBusy}
                                title="Batalkan Pesanan"
                                aria-label={`Batalkan pesanan ${p.kodePesanan}`}
                                className="h-9 px-3.5 rounded-lg bg-[#FEF2F2] hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold inline-flex items-center justify-center transition-colors duration-200 disabled:opacity-50 cursor-pointer shrink-0"
                              >
                                Batalkan
                              </button>
                            </>
                          )}

                          {p.status === 'CONFIRMED' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setDetailPesanan(p)
                              }}
                              title="Lihat Detail Pesanan"
                              aria-label={`Lihat detail pesanan ${p.kodePesanan}`}
                              className="h-9 px-3.5 rounded-lg bg-white hover:bg-[#F0F9FF] text-[#0E384C] hover:text-[#166D86] border border-[#DCE7EB] hover:border-[#1AA3C6]/50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>Detail</span>
                            </button>
                          )}

                          {p.status === 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setReasonPesanan(p)
                              }}
                              title="Lihat Alasan Pembatalan"
                              aria-label={`Lihat alasan pembatalan ${p.kodePesanan}`}
                              className="h-9 px-3.5 rounded-lg bg-white hover:bg-[#F0F9FF] text-[#0E384C] hover:text-[#166D86] border border-[#DCE7EB] hover:border-[#1AA3C6]/50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer shrink-0"
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>Lihat Alasan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 px-6 text-center">
                    <p className="text-sm font-bold text-[#0E384C]">
                      Tidak ada pesanan pada filter ini
                    </p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Pilih tab lain untuk melihat daftar pesanan wisata yang tersedia.
                    </p>
                    {activeTab !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('ALL')}
                        className="mt-4 inline-flex items-center h-9 px-4 rounded-lg bg-[#1AA3C6] hover:bg-[#1DA7C4] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Tampilkan Semua Pesanan
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETAIL PESANAN */}
      {detailPesanan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail Pesanan ${detailPesanan.kodePesanan}`}
          className="fixed inset-0 z-50 bg-[#0E384C]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setDetailPesanan(null)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full shadow-2xl border border-[#E5F5F8] max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5F5F8] flex items-center justify-between gap-4 shrink-0 bg-white">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#0E384C] tracking-tight">
                  Detail Pesanan
                </h3>
                <p className="text-xs font-mono font-bold text-[#1AA3C6] mt-0.5">
                  {detailPesanan.kodePesanan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPesanan(null)}
                aria-label="Tutup detail pesanan"
                className="w-9 h-9 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F0F9FF] text-[#4A5568] hover:text-[#0E384C] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {/* Identitas & Status */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F0F9FF] border border-[#E5F5F8] text-[#166D86] text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(detailPesanan.namaPemesan)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#0E384C] truncate">
                      {detailPesanan.namaPemesan}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Dipesan pada {formatDateTimeLengkap(detailPesanan.createdAt)}
                    </p>
                  </div>
                </div>
                {renderStatusBadge(detailPesanan.status)}
              </div>

              {/* Informasi Kontak & Kunjungan */}
              <div className="rounded-2xl bg-[#F0F9FF] border border-[#E5F5F8] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#0E384C]">
                  <Phone className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                  <span className="font-semibold tabular-nums">{detailPesanan.telepon}</span>
                </div>
                <div className="flex items-center gap-2 text-[#0E384C] min-w-0">
                  <Mail className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                  <span className="font-medium truncate">{detailPesanan.email}</span>
                </div>
                <div className="flex items-center gap-2 text-[#0E384C]">
                  <Calendar className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                  <span className="font-semibold">
                    {formatTanggalKunjungan(detailPesanan.tanggalKunjungan)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#0E384C]">
                  <Users className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                  <span className="font-semibold">{detailPesanan.jumlahOrang} Orang</span>
                </div>
                {detailPesanan.paymentType && (
                  <div className="flex items-center gap-2 text-[#0E384C] sm:col-span-2">
                    <CreditCard className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                    <span className="text-[#4A5568]">Metode Bayar:</span>
                    <span className="font-bold uppercase">
                      {detailPesanan.paymentType.replace(/_/g, ' ')}
                    </span>
                  </div>
                )}
              </div>

              {/* Rincian Layanan & Paket */}
              <div>
                <h4 className="text-xs font-bold text-[#0E384C] mb-2">
                  Rincian Layanan &amp; Paket
                </h4>
                <div className="rounded-2xl border border-[#E5F5F8] divide-y divide-[#E5F5F8] overflow-hidden">
                  {detailPesanan.detailPesanans.map((d) => (
                    <div
                      key={d.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0E384C]">
                          {d.jumlah}x {d.layanan.nama}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          {TIPE_LABELS[d.layanan.tipe] ?? d.layanan.tipe} &middot;{' '}
                          {formatRupiah(d.layanan.harga)} / unit
                        </p>
                      </div>
                      <span className="font-bold text-[#0E384C] tabular-nums whitespace-nowrap">
                        {formatRupiah(d.subtotal)}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-3 bg-[#F8FCFE] flex items-center justify-between gap-3 text-sm">
                    <span className="font-bold text-[#0E384C]">Total Harga</span>
                    <span className="font-black text-[#166D86] tabular-nums">
                      {formatRupiah(detailPesanan.totalHarga)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Catatan Pesanan */}
              {detailPesanan.catatan && (
                <div>
                  <h4 className="text-xs font-bold text-[#0E384C] mb-1.5">Catatan Pesanan</h4>
                  <p className="text-xs text-[#4A5568] bg-[#F8FCFE] border border-[#E5F5F8] rounded-xl p-3 leading-relaxed">
                    {detailPesanan.catatan}
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDetailPesanan(null)}
                className="h-10 px-5 rounded-xl bg-[#1AA3C6] hover:bg-[#1DA7C4] text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIHAT ALASAN PEMBATALAN */}
      {reasonPesanan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Alasan Pembatalan ${reasonPesanan.kodePesanan}`}
          className="fixed inset-0 z-50 bg-[#0E384C]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setReasonPesanan(null)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-[#E5F5F8] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 border-b border-[#E5F5F8] flex items-center justify-between gap-4 bg-white">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#0E384C] tracking-tight">
                  Alasan Pembatalan
                </h3>
                <p className="text-xs font-mono font-bold text-[#1AA3C6] mt-0.5">
                  {reasonPesanan.kodePesanan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReasonPesanan(null)}
                aria-label="Tutup modal alasan"
                className="w-9 h-9 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F0F9FF] text-[#4A5568] hover:text-[#0E384C] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 sm:px-6 py-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0E384C] truncate">
                    {reasonPesanan.namaPemesan}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Diperbarui: {formatDateTimeLengkap(reasonPesanan.updatedAt ?? reasonPesanan.createdAt)}
                  </p>
                </div>
                {renderStatusBadge(reasonPesanan.status)}
              </div>

              <div className="rounded-2xl bg-[#FEF2F2]/70 border border-red-100 p-4 flex items-start gap-2.5 text-xs text-[#4A5568]">
                <MessageSquareText className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {reasonPesanan.catatan?.trim()
                    ? reasonPesanan.catatan
                    : 'Tidak ada catatan alasan pembatalan yang tersimpan untuk pesanan ini.'}
                </p>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = reasonPesanan
                  setReasonPesanan(null)
                  setDetailPesanan(target)
                }}
                className="h-9 px-4 rounded-lg bg-white hover:bg-[#F0F9FF] text-[#0E384C] border border-[#DCE7EB] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Lihat Detail</span>
              </button>
              <button
                type="button"
                onClick={() => setReasonPesanan(null)}
                className="h-9 px-4 rounded-lg bg-[#1AA3C6] hover:bg-[#1DA7C4] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
