'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Ticket,
  Globe,
  MapPin,
  Eye,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'

type TipeLayananType = 'TIKET' | 'TOUR_GUIDE' | 'PENGINAPAN' | 'TRANSPORTASI'

const LAYANAN_TABS: { value: 'ALL' | TipeLayananType; label: string }[] = [
  { value: 'ALL', label: 'Semua Layanan' },
  { value: 'TIKET', label: 'Tiket Masuk' },
  { value: 'TOUR_GUIDE', label: 'Tour Guide' },
  { value: 'PENGINAPAN', label: 'Penginapan' },
  { value: 'TRANSPORTASI', label: 'Transportasi' },
]

interface DestinasiOption {
  id: number
  nama: string
  lokasi: string
  fotoUrl?: string | null
  jamBuka?: string
  jamTutup?: string
  isPopuler?: boolean
  kategoriId?: number
  kategori?: {
    id: number
    nama: string
    slug?: string
  }
}

interface LayananItem {
  id: number
  nama: string
  tipe: TipeLayananType
  harga: number | string
  deskripsi?: string | null
  destinasiId?: number | null
  destinasi?: {
    id: number
    nama: string
    lokasi: string
  } | null
  _count?: {
    detailPesanans: number
  }
}

const TIPE_LABELS: Record<TipeLayananType, string> = {
  TIKET: 'Tiket Masuk',
  TOUR_GUIDE: 'Tour Guide',
  PENGINAPAN: 'Penginapan',
  TRANSPORTASI: 'Transportasi',
}

const TIPE_LOGOS: Record<TipeLayananType, string> = {
  TIKET: '/tiket-masuk.jpg',
  TOUR_GUIDE: '/tour-guide.jpg',
  PENGINAPAN: '/penginapan.jpg',
  TRANSPORTASI: '/transportasi.jpg',
}

const TIPE_STYLES: Record<
  TipeLayananType,
  { bg: string; text: string; dot: string }
> = {
  TIKET: { bg: '#E6F7F9', text: '#00796B', dot: '#009688' },
  TOUR_GUIDE: { bg: '#E6F4FC', text: '#0067A8', dot: '#0084D1' },
  PENGINAPAN: { bg: '#FEF5E6', text: '#9A6005', dot: '#F9A524' },
  TRANSPORTASI: { bg: '#E5F5F8', text: '#166D86', dot: '#1AA3C6' },
}

// Cache memori ringan sisi klien agar perpindahan kembali ke halaman Layanan terasa instan
// dan menghindari fetch berulang dalam 30 detik (tanpa mengubah API/backend).
const CACHE_TTL_MS = 30_000
let layananClientCache: {
  layanans: LayananItem[]
  destinasis: DestinasiOption[]
  fetchedAt: number
} | null = null

export default function AdminLayananPage() {
  const [layanans, setLayanans] = useState<LayananItem[]>(
    () => layananClientCache?.layanans ?? []
  )
  const [destinasis, setDestinasis] = useState<DestinasiOption[]>(
    () => layananClientCache?.destinasis ?? []
  )
  const [loading, setLoading] = useState(() => !layananClientCache)
  const [loadError, setLoadError] = useState('')

  // Filter Tab Jenis Layanan Asli
  const [activeTipe, setActiveTipe] = useState<'ALL' | TipeLayananType>('ALL')

  // Modal Tambah / Edit State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Modal Detail State
  const [detailItem, setDetailItem] = useState<LayananItem | null>(null)

  // Form Fields
  const [nama, setNama] = useState('')
  const [tipe, setTipe] = useState<TipeLayananType>('TIKET')
  const [harga, setHarga] = useState('')
  const [destinasiId, setDestinasiId] = useState('')
  const [deskripsi, setDeskripsi] = useState('')

  const fetchData = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true)
      setLoadError('')
      const [resLay, resDest] = await Promise.all([
        fetch('/api/admin/layanan'),
        fetch('/api/admin/destinasi'),
      ])
      const [dataLay, dataDest] = await Promise.all([resLay.json(), resDest.json()])

      let nextLayanans = layananClientCache?.layanans ?? []
      let nextDestinasis = layananClientCache?.destinasis ?? []

      if (!resLay.ok || !dataLay.success) {
        if (showSpinner) {
          setLoadError(dataLay.message || 'Gagal memuat daftar layanan.')
        }
      } else {
        nextLayanans = dataLay.data
        setLayanans(dataLay.data)
      }
      if (resDest.ok && dataDest.success) {
        nextDestinasis = dataDest.data
        setDestinasis(dataDest.data)
      }
      if (resLay.ok && dataLay.success) {
        layananClientCache = {
          layanans: nextLayanans,
          destinasis: nextDestinasis,
          fetchedAt: Date.now(),
        }
      }
    } catch (err) {
      console.error(err)
      if (showSpinner) {
        setLoadError('Terjadi kesalahan jaringan saat memuat data layanan.')
      }
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const hasCache = Boolean(layananClientCache)
    if (layananClientCache && Date.now() - layananClientCache.fetchedAt < CACHE_TTL_MS) {
      return
    }

    async function load() {
      try {
        if (!hasCache) setLoading(true)
        setLoadError('')
        const [resLay, resDest] = await Promise.all([
          fetch('/api/admin/layanan'),
          fetch('/api/admin/destinasi'),
        ])
        const [dataLay, dataDest] = await Promise.all([resLay.json(), resDest.json()])
        if (cancelled) return

        let nextLayanans = layananClientCache?.layanans ?? []
        let nextDestinasis = layananClientCache?.destinasis ?? []

        if (!resLay.ok || !dataLay.success) {
          if (!hasCache) {
            setLoadError(dataLay.message || 'Gagal memuat daftar layanan.')
          }
        } else {
          nextLayanans = dataLay.data
          setLayanans(dataLay.data)
        }
        if (resDest.ok && dataDest.success) {
          nextDestinasis = dataDest.data
          setDestinasis(dataDest.data)
        }
        if (resLay.ok && dataLay.success) {
          layananClientCache = {
            layanans: nextLayanans,
            destinasis: nextDestinasis,
            fetchedAt: Date.now(),
          }
        }
      } catch (err) {
        console.error(err)
        if (!cancelled && !hasCache) {
          setLoadError('Terjadi kesalahan jaringan saat memuat data layanan.')
        }
      } finally {
        if (!cancelled && !hasCache) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  // Peta destinasi untuk membaca foto, kategori, jam operasional, dan status populer asli
  const destinasiMap = useMemo(() => {
    const map = new Map<number, DestinasiOption>()
    for (const d of destinasis) {
      map.set(d.id, d)
    }
    return map
  }, [destinasis])

  const openCreateModal = () => {
    setEditingId(null)
    setErrorMsg('')
    setNama('')
    setTipe('TIKET')
    setHarga('')
    setDestinasiId('')
    setDeskripsi('')
    setIsModalOpen(true)
  }

  const openEditModal = (item: LayananItem) => {
    setEditingId(item.id)
    setErrorMsg('')
    setNama(item.nama)
    setTipe(item.tipe)
    setHarga(String(Number(item.harga) || 0))
    setDestinasiId(item.destinasiId ? String(item.destinasiId) : '')
    setDeskripsi(item.deskripsi ?? '')
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setSubmitting(true)

    try {
      const isEditing = editingId !== null
      const url = isEditing ? `/api/admin/layanan/${editingId}` : '/api/admin/layanan'
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          tipe,
          harga: parseFloat(harga) || 0,
          destinasiId: destinasiId ? parseInt(destinasiId) : null,
          deskripsi,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing ? 'Gagal memperbarui layanan.' : 'Gagal menambahkan layanan.')
        )
      }

      setSuccessMsg(
        isEditing
          ? `Layanan "${nama}" berhasil diperbarui!`
          : `Layanan "${nama}" berhasil ditambahkan!`
      )
      setIsModalOpen(false)
      setEditingId(null)
      fetchData(false)
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message)
      } else {
        setErrorMsg('Terjadi kesalahan.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (item: LayananItem) => {
    if (!confirm(`Hapus layanan "${item.nama}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/layanan/${item.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (data.success) {
        setLayanans((prev) => {
          const next = prev.filter((l) => l.id !== item.id)
          if (layananClientCache) {
            layananClientCache = { ...layananClientCache, layanans: next }
          }
          return next
        })
        if (detailItem?.id === item.id) setDetailItem(null)
        setSuccessMsg(`Layanan "${item.nama}" berhasil dihapus.`)
      } else {
        alert(data.message || 'Gagal menghapus layanan.')
      }
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan saat menghapus layanan.')
    }
  }

  const filteredLayanans = useMemo(() => {
    if (activeTipe === 'ALL') return layanans
    return layanans.filter((item) => item.tipe === activeTipe)
  }, [layanans, activeTipe])

  const hasActiveFilter = activeTipe !== 'ALL'
  const allRequiredFilled = Boolean(nama.trim() && tipe && harga !== '')

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Halaman */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E384C] tracking-tight">
            Kelola Layanan &amp; Paket Wisata
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Layanan</span>
          </button>

          {/* Bubble Profil Admin — identik dengan halaman admin lainnya */}
          <div className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-white border border-border shadow-[0_2px_10px_rgba(14,59,76,0.06)] shrink-0">
            <div className="w-8 h-8 rounded-full bg-linear-to-tr from-[#0E384C] to-tosca text-white text-xs font-bold flex items-center justify-center shrink-0">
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

      {/* Navigasi Tab Jenis Layanan Asli */}
      <div className="max-w-full">
        <nav
          aria-label="Tab Jenis Layanan"
          className="inline-flex max-w-full bg-white rounded-2xl border border-[#E5F5F8] p-1.5 shadow-[0_4px_16px_rgba(14,59,76,0.06)] items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
          {LAYANAN_TABS.map((tab) => {
            const isActive = activeTipe === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTipe(tab.value)}
                className={`h-9 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-tosca text-white shadow-xs'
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
            onClick={() => fetchData(true)}
            className="px-3 py-1 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Grid Card Layanan & Paket Wisata (3 Kolom Desktop) */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E5F5F8] shadow-[0_6px_22px_rgba(14,59,76,0.09)] py-20 text-center">
          <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2.5 text-tosca" />
          <p className="text-xs sm:text-sm font-medium text-[#4A5568]">
            Memuat data layanan dari Supabase...
          </p>
        </div>
      ) : filteredLayanans.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredLayanans.map((item) => {
            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#E5F5F8] shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.12)] transition-shadow duration-200 p-4 sm:p-5 flex flex-col justify-between gap-4 h-full"
              >
                {/* Konten Utama Ringkas: Logo Kategori Kiri + Nama, ExternalLink & Deskripsi Kanan */}
                <div className="flex items-start gap-3.5">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                    <Image
                      src={TIPE_LOGOS[item.tipe]}
                      alt={TIPE_LABELS[item.tipe]}
                      fill
                      unoptimized
                      loading="eager"
                      sizes="80px"
                      className="object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        title={item.nama}
                        className="text-[15px] font-bold text-[#0E384C] leading-snug line-clamp-2 min-w-0 flex-1"
                      >
                        {item.nama}
                      </h3>
                      {/* Ikon ExternalLink persegi sedikit membulat di pojok kanan atas card, sejajar dengan judul */}
                      {item.destinasi && (
                        <Link
                          href={`/wisata/${item.destinasi.id}`}
                          prefetch={true}
                          onClick={(e) => e.stopPropagation()}
                          title={`Buka halaman ${item.destinasi.nama}`}
                          aria-label={`Buka halaman ${item.destinasi.nama}`}
                          className="w-7 h-7 rounded-lg bg-[#F0F9FF] border border-[#E5F5F8] hover:bg-tosca text-[#166D86] hover:text-white flex items-center justify-center transition-colors shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-[#4A5568] leading-relaxed line-clamp-3">
                      {item.deskripsi || (
                        <span className="italic hover:bg-toscatext-placeholder">
                          Belum ada deskripsi layanan.
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Area Aksi Bawah (tanpa garis pemisah/divider): Edit & Hapus di Kiri, Detail di Kanan */}
                <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEditModal(item)
                      }}
                      title="Edit Layanan"
                      aria-label={`Edit layanan ${item.nama}`}
                      className="h-9 px-3.5 rounded-lg bg-[#E6F5FA] hover:bg-tosca text-[#166D86] hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(item)
                      }}
                      title="Hapus Layanan"
                      aria-label={`Hapus layanan ${item.nama}`}
                      className="h-9 px-3.5 rounded-lg bg-[#FEF2F2] hover:bg-red-500 text-red-600 hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setDetailItem(item)
                    }}
                    title="Lihat Detail Layanan"
                    aria-label={`Lihat detail layanan ${item.nama}`}
                    className="h-9 px-3.5 rounded-lg bg-white hover:bg-[#F0F9FF] text-[#0E384C] hover:text-[#166D86] border border-border hover:border-tosca/50 active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Detail</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-tosca/50 shadow-[0_6px_22px_rgba(14,59,76,0.09)] py-16 px-6 text-center">
          <Ticket className="w-8 h-8 mx-auto mb-2.5 text-tosca" />
          <p className="text-sm font-bold text-[#0E384C]">
            {hasActiveFilter
              ? 'Belum ada layanan pada kategori ini'
              : 'Belum ada layanan terdaftar'}
          </p>
          <p className="text-xs text-[#4A5568] mt-1">
            {hasActiveFilter
              ? 'Pilih tab kategori lain atau tampilkan semua layanan wisata.'
              : 'Tambahkan layanan atau paket wisata baru untuk pemesanan wisatawan.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => setActiveTipe('ALL')}
              className="mt-4 inline-flex items-center h-9 px-4 rounded-xl bg-tosca hover:bg-[#1DA7C4] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Tampilkan Semua Layanan
            </button>
          )}
        </div>
      )}

      {/* MODAL DETAIL LAYANAN */}
      {detailItem && (() => {
        const linkedDest = detailItem.destinasiId
          ? destinasiMap.get(detailItem.destinasiId)
          : undefined
        const style = TIPE_STYLES[detailItem.tipe]
        const hargaNumber = Number(detailItem.harga) || 0
        const formattedHarga =
          hargaNumber === 0
            ? 'Gratis'
            : `Rp ${hargaNumber.toLocaleString('id-ID')}`

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail ${detailItem.nama}`}
            className="fixed inset-0 z-50 bg-[#0E384C]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
            onClick={() => setDetailItem(null)}
          >
            <div
              className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl border border-[#E5F5F8] max-h-[92vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5F5F8] flex items-center justify-between gap-4 shrink-0 bg-white">
                <h3 className="text-lg font-extrabold text-[#0E384C] tracking-tight min-w-0">
                  Detail Layanan
                </h3>
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  aria-label="Tutup detail"
                  className="w-9 h-9 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F0F9FF] text-[#4A5568] hover:text-[#0E384C] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                    <Image
                      src={TIPE_LOGOS[detailItem.tipe]}
                      alt={TIPE_LABELS[detailItem.tipe]}
                      fill
                      unoptimized
                      sizes="80px"
                      className="object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{ backgroundColor: style.bg, color: style.text }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: style.dot }}
                      />
                      {TIPE_LABELS[detailItem.tipe]}
                    </span>
                    <h4 className="text-base font-extrabold text-[#0E384C] leading-snug">
                      {detailItem.nama}
                    </h4>
                    <p className="text-lg font-black text-[#166D86] tabular-nums">
                      {formattedHarga}
                    </p>
                  </div>
                </div>

                {/* Bagian Destinasi Terkait: judul dan tombol ExternalLink berada DI LUAR card destinasi */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0E384C]">
                      Destinasi Terkait
                    </span>
                    {detailItem.destinasi && (
                      <Link
                        href={`/wisata/${detailItem.destinasi.id}`}
                        prefetch={true}
                        onClick={(e) => e.stopPropagation()}
                        title={`Buka halaman ${detailItem.destinasi.nama}`}
                        aria-label={`Buka halaman ${detailItem.destinasi.nama}`}
                        className="w-7 h-7 rounded-lg bg-white border border-[#E5F5F8] hover:bg-[#E6F7F9] text-[#166D86] hover:text-tosca flex items-center justify-center transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#F0F9FF] border border-[#E5F5F8] p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#4A5568]">Lokasi Wisata</span>
                      {detailItem.destinasi ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#0E384C]">
                          <MapPin className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                          <span>{detailItem.destinasi.nama}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0E384C]">
                          <Globe className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                          Umum (Semua Wisata)
                        </span>
                      )}
                    </div>

                    {linkedDest?.jamBuka && linkedDest?.jamTutup && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[#4A5568]">Jam Operasional Destinasi</span>
                        <span className="font-semibold text-[#0E384C] tabular-nums">
                          {linkedDest.jamBuka} - {linkedDest.jamTutup}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#4A5568]">Total Dipesan</span>
                      <span className="font-bold text-[#0E384C] tabular-nums">
                        {detailItem._count?.detailPesanans ?? 0}x transaksi
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h5 className="text-xs font-bold text-[#0E384C] mb-1.5">
                    Deskripsi Fasilitas
                  </h5>
                  <p className="text-xs sm:text-sm text-[#4A5568] leading-relaxed whitespace-pre-line">
                    {detailItem.deskripsi || 'Belum ada deskripsi fasilitas untuk layanan ini.'}
                  </p>
                </div>
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="h-10 px-5 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F2F4F5] text-[#4A5568] hover:text-[#0E384C] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailItem
                    setDetailItem(null)
                    openEditModal(target)
                  }}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] transition-all cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Layanan</span>
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* MODAL TAMBAH / EDIT LAYANAN */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId !== null ? 'Edit Layanan Wisata' : 'Tambah Layanan Baru'}
          className="fixed inset-0 z-50 bg-[#0E384C]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full shadow-2xl border border-[#E5F5F8] max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Header Modal (bersih tanpa ikon dekoratif) */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5F5F8] flex items-center justify-between gap-4 shrink-0 bg-white">
              <h3 className="text-lg font-extrabold text-[#0E384C] tracking-tight min-w-0">
                {editingId !== null ? 'Edit Layanan Wisata' : 'Tambah Layanan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal"
                className="w-9 h-9 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F0F9FF] text-[#4A5568] hover:text-[#0E384C] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Modal */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-[13px] font-bold text-[#0E384C] mb-1.5">
                  Nama Layanan / Paket <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Sewa Jeep Sunrise Punthuk Setumbu"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0E384C] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs sm:text-[13px] font-bold text-[#0E384C] mb-1.5">
                    Tipe Layanan <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={tipe}
                    onChange={(e) => setTipe(e.target.value as TipeLayananType)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0E384C] hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                  >
                    <option value="TIKET">Tiket Masuk</option>
                    <option value="TOUR_GUIDE">Tour Guide (Pemandu)</option>
                    <option value="PENGINAPAN">Penginapan (Homestay/Villa)</option>
                    <option value="TRANSPORTASI">Transportasi (Jeep/Shuttle)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs sm:text-[13px] font-bold text-[#0E384C] mb-1.5">
                    Harga Layanan (Rp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="text-xs font-bold text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      required
                      value={harga}
                      onChange={(e) => setHarga(e.target.value)}
                      placeholder="150000"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0E384C] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[13px] font-bold text-[#0E384C] mb-1.5">
                  Destinasi Wisata Terkait (Opsional)
                </label>
                <select
                  value={destinasiId}
                  onChange={(e) => setDestinasiId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0E384C] hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                >
                  <option value="">Layanan Umum / Berlaku untuk Semua Destinasi</option>
                  {destinasis.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.nama} ({d.lokasi})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs sm:text-[13px] font-bold text-[#0E384C] mb-1.5">
                  Deskripsi Fasilitas
                </label>
                <textarea
                  rows={3}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Rincian fasilitas, durasi layanan, atau kapasitas penumpang..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0E384C] placeholder:text-[#4A5568]/60 leading-relaxed hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all resize-y"
                />
              </div>
            </div>

            {/* Footer Modal */}
            <div className="px-5 sm:px-6 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  allRequiredFilled
                    ? 'bg-[#E6F7F9] text-[#00796B] border-[#009688]/25'
                    : 'bg-[#FEF5E6] text-[#9A6005] border-[#F9A524]/30'
                }`}
              >
                {allRequiredFilled ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#009688] shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-[#D9820B] shrink-0" />
                )}
                <span>
                  {allRequiredFilled
                    ? 'Semua data wajib (*) terisi'
                    : 'Lengkapi kolom bertanda (*)'}
                </span>
              </span>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-5 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F2F4F5] text-[#4A5568] hover:text-[#0E384C] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId !== null ? 'Perbarui Layanan' : 'Simpan Layanan'}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
