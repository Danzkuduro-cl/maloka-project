'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Tags,
  MapPin,
  Mountain,
  Landmark,
  Utensils,
  MoonStar,
  FerrisWheel,
  ArrowRight,
} from 'lucide-react'

interface KategoriItem {
  id: number
  nama: string
  slug: string
  deskripsi?: string | null
  _count?: {
    destinasis: number
  }
}

const ICON_THEMES = [
  { bg: '#E6F7F9', color: '#009688' },
  { bg: '#FEF5E6', color: '#D9820B' },
  { bg: '#E5F5F8', color: '#1389A8' },
  { bg: '#E6F4FC', color: '#0077BD' },
  { bg: '#E6F5FA', color: '#0E384C' },
]

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase()
  if (lower.includes('alam')) return Mountain
  if (lower.includes('budaya') || lower.includes('sejarah') || lower.includes('candi')) return Landmark
  if (lower.includes('kuliner')) return Utensils
  if (lower.includes('religi')) return MoonStar
  if (lower.includes('edukasi') || lower.includes('rekreasi')) return FerrisWheel
  return Tags
}

export default function AdminKategoriPage() {
  const [kategoris, setKategoris] = useState<KategoriItem[]>([])
  const [loading, setLoading] = useState(true)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Form Fields
  const [nama, setNama] = useState('')
  const [deskripsi, setDeskripsi] = useState('')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/kategori')
      const data = await res.json()
      if (data.success) setKategoris(data.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const res = await fetch('/api/admin/kategori')
        const data = await res.json()
        if (cancelled) return
        if (data.success) setKategoris(data.data)
      } catch (err) {
        console.error(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const openCreateModal = () => {
    setEditingId(null)
    setErrorMsg('')
    setNama('')
    setDeskripsi('')
    setIsModalOpen(true)
  }

  const openEditModal = (kat: KategoriItem) => {
    setEditingId(kat.id)
    setErrorMsg('')
    setNama(kat.nama)
    setDeskripsi(kat.deskripsi ?? '')
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setSubmitting(true)

    try {
      const isEditing = editingId !== null
      const url = isEditing ? `/api/admin/kategori/${editingId}` : '/api/admin/kategori'
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          deskripsi,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing ? 'Gagal memperbarui kategori.' : 'Gagal menambahkan kategori.')
        )
      }

      setSuccessMsg(
        isEditing
          ? `Kategori "${nama}" berhasil diperbarui!`
          : `Kategori "${nama}" berhasil ditambahkan!`
      )
      setIsModalOpen(false)
      setEditingId(null)
      fetchData()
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

  const handleDelete = async (kat: KategoriItem) => {
    const destCount = kat._count?.destinasis ?? 0
    if (destCount > 0) {
      alert(
        `Kategori "${kat.nama}" tidak dapat dihapus karena masih memiliki ${destCount} destinasi wisata aktif.`
      )
      return
    }

    if (!confirm(`Hapus kategori "${kat.nama}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/kategori/${kat.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (data.success) {
        setKategoris((prev) => prev.filter((k) => k.id !== kat.id))
        setSuccessMsg(`Kategori "${kat.nama}" berhasil dihapus.`)
      } else {
        alert(data.message || 'Gagal menghapus kategori.')
      }
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan saat menghapus kategori.')
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Halaman */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-biru-sangat-tua tracking-tight">
            Kelola Kategori
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori</span>
          </button>

          {/* Bubble Profil Admin — identik dengan halaman Ringkasan */}
          <div className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-white border border-border shadow-[0_2px_10px_rgba(14,59,76,0.06)] shrink-0">
            <div className="w-8 h-8 rounded-full bg-linear-to-tr from-biru-tua to-tosca text-white text-xs font-bold flex items-center justify-center shrink-0">
              AM
            </div>
            <div className="leading-tight hidden sm:block max-w-40">
              <span className="text-xs font-bold text-biru-sangat-tua block truncate">
                Administrator Maloka
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Notifikasi Sukses */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-[#E6F7F9] border border-[#009688]/30 text-biru-sangat-tua text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 shadow-[0_2px_10px_rgba(14,59,76,0.05)]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#009688] shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            aria-label="Tutup notifikasi"
            className="text-teks-sekunder hover:text-biru-sangat-tua p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid Card Kategori */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] py-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2.5 text-tosca" />
          <p className="text-xs sm:text-sm font-medium text-teks-sekunder">
            Memuat data kategori dari Supabase...
          </p>
        </div>
      ) : kategoris.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {kategoris.map((kat, idx) => {
            const Icon = getCategoryIcon(kat.nama)
            const theme = ICON_THEMES[idx % ICON_THEMES.length]
            const destCount = kat._count?.destinasis ?? 0
            const isUsed = destCount > 0

            return (
              <article
                key={kat.id}
                className="bg-white rounded-2xl border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_12px_30px_rgba(14,59,76,0.13)] transition-shadow p-5 sm:p-6 flex flex-col gap-4 h-full"
              >
                {/* Header Kartu: Ikon, Nama + Slug, dan Status */}
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.bg }}
                  >
                    <Icon className="w-5 h-5" style={{ color: theme.color }} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[17px] font-extrabold text-biru-sangat-tua leading-snug tracking-tight">
                        {kat.nama}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 mt-0.5 ${
                          isUsed
                            ? 'bg-[#E6F7F9] text-[#00796B]'
                            : 'bg-[#F2F4F5] text-teks-sekunder'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isUsed ? 'bg-[#009688]' : 'bg-placeholder'
                          }`}
                        />
                        {isUsed ? 'Aktif' : 'Belum dipakai'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-mono font-medium text-tosca-tua truncate">
                      /{kat.slug}
                    </p>
                  </div>
                </div>

                {/* Deskripsi Kategori */}
                <p className="flex-1 text-[13px] text-teks-sekunder leading-relaxed line-clamp-3">
                  {kat.deskripsi || (
                    <span className="italic text-placeholder">Belum ada deskripsi kategori.</span>
                  )}
                </p>

                {/* Footer Kartu: Jumlah Destinasi & Tombol Aksi */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-biru-tua tabular-nums">
                    <MapPin className="w-3.5 h-3.5 text-tosca shrink-0" />
                    <span className="font-bold text-biru-sangat-tua">{destCount}</span>
                    <span className="text-teks-sekunder font-medium">destinasi</span>
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(kat)}
                      title="Edit Kategori"
                      aria-label={`Edit kategori ${kat.nama}`}
                      className="h-9 px-3.5 rounded-lg bg-[#E6F5FA] hover:bg-tosca text-[#166D86] hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(kat)}
                      title="Hapus Kategori"
                      aria-label={`Hapus kategori ${kat.nama}`}
                      className="h-9 px-3.5 rounded-lg bg-[#FEF2F2] hover:bg-red-500 text-red-600 hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-tosca/50 shadow-[0_6px_22px_rgba(14,59,76,0.09)] py-14 px-6 text-center">
          <Tags className="w-8 h-8 mx-auto mb-2.5 text-tosca" />
          <p className="text-sm font-bold text-biru-sangat-tua">Belum ada kategori terdaftar</p>
          <p className="text-xs text-teks-sekunder mt-1">
            Tambahkan kategori baru untuk mengelompokkan destinasi wisata.
          </p>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT KATEGORI */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId !== null ? 'Edit Kategori' : 'Tambah Kategori Baru'}
          className="fixed inset-0 z-50 bg-[#0F2B36]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl border border-[#E5F5F8] max-h-[92vh] flex flex-col overflow-hidden"
          >
            {/* Header Modal */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5F5F8] flex items-center justify-between gap-4 shrink-0 bg-white">
              <h3 className="text-lg font-extrabold text-[#0F2B36] tracking-tight min-w-0">
                {editingId !== null ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal"
                className="w-9 h-9 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F0F9FF] text-[#4A5568] hover:text-[#0F2B36] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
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
                <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                  Nama Kategori <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Tags className="w-4 h-4 text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Desa Wisata & Balkondes"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={4}
                  maxLength={300}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Penjelasan singkat mengenai jenis destinasi dalam kategori ini..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 leading-relaxed hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all resize-y"
                />
                <div className="mt-1 flex items-center justify-end">
                  <span className="text-[11px] font-medium text-[#4A5568] tabular-nums">
                    {deskripsi.length}/300
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="px-5 sm:px-6 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  nama.trim()
                    ? 'bg-[#E6F7F9] text-[#00796B] border-[#009688]/25'
                    : 'bg-[#FEF5E6] text-[#9A6005] border-[#F9A524]/30'
                }`}
              >
                {nama.trim() ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#009688] shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-[#D9820B] shrink-0" />
                )}
                <span>
                  {nama.trim()
                    ? 'Semua data wajib (*) terisi'
                    : 'Lengkapi nama kategori (*)'}
                </span>
              </span>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-5 rounded-xl border border-[#E5F5F8] bg-white hover:bg-[#F2F4F5] text-[#4A5568] hover:text-[#0F2B36] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId !== null ? 'Perbarui Kategori' : 'Simpan Kategori'}</span>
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
