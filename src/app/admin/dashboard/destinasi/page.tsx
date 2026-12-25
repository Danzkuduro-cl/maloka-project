'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Search,
  Upload,
  Link2,
  ExternalLink,
  ImageIcon,
  Ticket,
  Clock,
  MapPin,
  Mountain,
  Landmark,
  Utensils,
  MoonStar,
  FerrisWheel,
  Compass,
  ArrowRight,
  ChevronDown,
  Check,
  Map,
  Globe,
  TrendingUp,
} from 'lucide-react'

interface Kategori {
  id: number
  nama: string
  slug?: string
}

interface Destinasi {
  id: number
  nama: string
  slug: string
  deskripsi: string
  hargaTiket: number | string
  jamBuka: string
  jamTutup: string
  lokasi: string
  alamat?: string | null
  fotoUrl?: string | null
  isPopuler: boolean
  kategoriId: number
  kategori: {
    id: number
    nama: string
    slug?: string
  }
  admin?: {
    id: number
    nama: string
    email: string
  } | null
  _count?: {
    layanans: number
  }
  createdAt?: string
  updatedAt?: string
}

function formatActivityDate(value?: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  })
}

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1596402184320-417e7178b2cd?auto=format&fit=crop&w=800&q=80'

const CATEGORY_BADGE_COLORS = [
  { text: '#009688', bg: '#E6F7F9', dot: '#009688' },
  { text: '#9A6005', bg: '#FEF5E6', dot: '#F9A524' },
  { text: '#166D86', bg: '#E5F5F8', dot: '#1AA3C6' },
  { text: '#0067A8', bg: '#E6F4FC', dot: '#0084D1' },
  { text: '#0E384C', bg: '#E6F5FA', dot: '#166D86' },
]

function CategoryIcon({
  name,
  className,
  style,
}: {
  name: string
  className?: string
  style?: React.CSSProperties
}) {
  const lower = name.toLowerCase()
  if (lower.includes('alam')) return <Mountain className={className} style={style} />
  if (lower.includes('budaya') || lower.includes('sejarah') || lower.includes('candi')) {
    return <Landmark className={className} style={style} />
  }
  if (lower.includes('kuliner')) return <Utensils className={className} style={style} />
  if (lower.includes('religi')) return <MoonStar className={className} style={style} />
  if (lower.includes('edukasi') || lower.includes('rekreasi')) {
    return <FerrisWheel className={className} style={style} />
  }
  return <Compass className={className} style={style} />
}

function getShortCategoryName(name: string) {
  return name.replace(/^Wisata\s+/i, '')
}

interface CompressedImageResult {
  dataUrl: string
  width: number
  height: number
  sizeBytes: number
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

// Fungsi untuk membaca & mengompresi file gambar (Landscape/Portrait/Square tetap proporsional)
function compressImageToDataUrl(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new window.Image()
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Gagal memproses gambar di browser.'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        const base64 = dataUrl.split(',')[1] ?? ''
        const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
        const sizeBytes = Math.max(0, Math.round((base64.length * 3) / 4) - padding)
        resolve({ dataUrl, width, height, sizeBytes })
      }
      img.onerror = () => reject(new Error('File gambar tidak valid atau rusak.'))
      img.src = event.target?.result as string
    }
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'))
    reader.readAsDataURL(file)
  })
}

function ModalCategorySelect({
  categories,
  value,
  onChange,
}: {
  categories: Kategori[]
  value: string
  onChange: (nextId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const selected = categories.find((c) => String(c.id) === value)

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-[#0F2B36] flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
          open
            ? 'border-tosca ring-4 ring-tosca/12'
            : 'border-[#E5F5F8] hover:border-tosca/50'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <CategoryIcon name={selected?.nama || ''} className="w-4 h-4 text-[#188A98] shrink-0" />
          <span className="truncate font-medium">
            {selected ? selected.nama : 'Pilih kategori'}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#4A5568] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-tosca' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 py-1.5 max-h-56 overflow-y-auto rounded-xl bg-white border border-[#E5F5F8] shadow-[0_12px_28px_rgba(14,59,76,0.14)] z-40"
        >
          {categories.map((cat) => {
            const active = String(cat.id) === value
            return (
              <li key={cat.id} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(String(cat.id))
                    setOpen(false)
                  }}
                  className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F7F9] text-[#0F2B36] font-semibold'
                      : 'text-[#4A5568] hover:bg-[#F0F9FF] hover:text-[#0F2B36]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CategoryIcon name={cat.nama} className="w-4 h-4 text-[#188A98] shrink-0" />
                    <span className="truncate">{cat.nama}</span>
                  </span>
                  {active && <Check className="w-4 h-4 text-tosca shrink-0" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function AdminDestinasiPage() {
  const [destinasis, setDestinasis] = useState<Destinasi[]>([])
  const [categories, setCategories] = useState<Kategori[]>([])
  const [loading, setLoading] = useState(true)

  // Search, Tab & Filter State
  const [searchQuery, setSearchQuery] = useState('')
  const [filterKategoriId, setFilterKategoriId] = useState('ALL')
  const [onlyPopuler, setOnlyPopuler] = useState(false)

  // Modal State (Tambah & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Form Fields
  const [nama, setNama] = useState('')
  const [kategoriId, setKategoriId] = useState('')
  const [hargaTiket, setHargaTiket] = useState('')
  const [jamBuka, setJamBuka] = useState('08:00')
  const [jamTutup, setJamTutup] = useState('17:00')
  const [lokasi, setLokasi] = useState('Magelang')
  const [alamat, setAlamat] = useState('')
  const [fotoUrl, setFotoUrl] = useState('')
  const [isPopuler, setIsPopuler] = useState(false)
  const [deskripsi, setDeskripsi] = useState('')

  // Image Upload State
  const [imageInputMode, setImageInputMode] = useState<'upload' | 'url'>('upload')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [uploadedMeta, setUploadedMeta] = useState<{
    width: number
    height: number
    sizeBytes: number
  } | null>(null)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [resDest, resKat] = await Promise.all([
        fetch('/api/admin/destinasi'),
        fetch('/api/kategori'),
      ])
      const dataDest = await resDest.json()
      const dataKat = await resKat.json()

      if (dataDest.success) setDestinasis(dataDest.data)
      if (dataKat.success) {
        setCategories(dataKat.data)
        if (dataKat.data.length > 0 && !kategoriId) {
          setKategoriId(String(dataKat.data[0].id))
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [kategoriId])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [resDest, resKat] = await Promise.all([
          fetch('/api/admin/destinasi'),
          fetch('/api/kategori'),
        ])
        const dataDest = await resDest.json()
        const dataKat = await resKat.json()
        if (cancelled) return
        if (dataDest.success) setDestinasis(dataDest.data)
        if (dataKat.success) {
          setCategories(dataKat.data)
          if (dataKat.data.length > 0) {
            setKategoriId((prev) => prev || String(dataKat.data[0].id))
          }
        }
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

  // Buka modal untuk Tambah Destinasi Baru
  const openCreateModal = () => {
    setEditingId(null)
    setErrorMsg('')
    setNama('')
    setKategoriId(categories.length > 0 ? String(categories[0].id) : '')
    setHargaTiket('')
    setJamBuka('08:00')
    setJamTutup('17:00')
    setLokasi('Magelang')
    setAlamat('')
    setFotoUrl('')
    setUploadedFileName('')
    setUploadedMeta(null)
    setImageInputMode('upload')
    setIsPopuler(false)
    setDeskripsi('')
    setIsModalOpen(true)
  }

  // Buka modal untuk Edit Destinasi yang sudah ada
  const openEditModal = (dest: Destinasi) => {
    setEditingId(dest.id)
    setErrorMsg('')
    setNama(dest.nama)
    setKategoriId(String(dest.kategoriId))
    setHargaTiket(String(Number(dest.hargaTiket) || 0))
    setJamBuka(dest.jamBuka)
    setJamTutup(dest.jamTutup)
    setLokasi(dest.lokasi)
    setAlamat(dest.alamat || '')
    setFotoUrl(dest.fotoUrl || '')
    setUploadedFileName(
      dest.fotoUrl?.startsWith('data:image') ? 'Foto tersimpan dari perangkat' : ''
    )
    setUploadedMeta(null)
    setImageInputMode(
      dest.fotoUrl && !dest.fotoUrl.startsWith('data:image') ? 'url' : 'upload'
    )
    setIsPopuler(Boolean(dest.isPopuler))
    setDeskripsi(dest.deskripsi)
    setIsModalOpen(true)
  }

  // Handle pemrosesan file gambar saat dipilih atau di-drop
  const processSelectedFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Mohon pilih file gambar (JPG, PNG, WEBP).')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Ukuran file maksimal 10 MB.')
      return
    }

    try {
      setErrorMsg('')
      setUploadingImage(true)
      const compressed = await compressImageToDataUrl(file)
      setFotoUrl(compressed.dataUrl)
      setUploadedFileName(file.name)
      setUploadedMeta({
        width: compressed.width,
        height: compressed.height,
        sizeBytes: compressed.sizeBytes,
      })
    } catch (err) {
      if (err instanceof Error) {
        setErrorMsg(err.message)
      } else {
        setErrorMsg('Gagal memproses gambar.')
      }
    } finally {
      setUploadingImage(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processSelectedFile(file)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDraggingFile(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      processSelectedFile(file)
    }
  }

  // Simpan (Tambah Baru atau Simpan Edit)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setSubmitting(true)

    try {
      const isEditing = editingId !== null
      const url = isEditing ? `/api/admin/destinasi/${editingId}` : '/api/admin/destinasi'
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          kategoriId: parseInt(kategoriId),
          hargaTiket: parseFloat(hargaTiket) || 0,
          jamBuka,
          jamTutup,
          lokasi,
          alamat,
          fotoUrl,
          isPopuler,
          deskripsi,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing ? 'Gagal memperbarui destinasi.' : 'Gagal menambahkan destinasi.')
        )
      }

      setSuccessMsg(
        isEditing
          ? `Destinasi "${nama}" berhasil diperbarui!`
          : `Destinasi "${nama}" berhasil ditambahkan!`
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

  const handleDelete = async (id: number, namaDestinasi: string) => {
    if (!confirm(`Hapus destinasi "${namaDestinasi}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/destinasi/${id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (data.success) {
        setDestinasis((prev) => prev.filter((d) => d.id !== id))
        setSuccessMsg(`Destinasi "${namaDestinasi}" berhasil dihapus.`)
      } else {
        alert(data.message || 'Gagal menghapus destinasi.')
      }
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan saat menghapus.')
    }
  }

  // Filter destinasi berdasarkan pencarian, kategori, dan tab populer
  const filteredDestinasis = destinasis.filter((dest) => {
    const q = searchQuery.toLowerCase().trim()
    const matchSearch =
      !q ||
      dest.nama.toLowerCase().includes(q) ||
      dest.lokasi.toLowerCase().includes(q) ||
      (dest.kategori?.nama || '').toLowerCase().includes(q)
    const matchKategori =
      filterKategoriId === 'ALL' || String(dest.kategoriId) === filterKategoriId
    const matchPopuler = !onlyPopuler || dest.isPopuler
    return matchSearch && matchKategori && matchPopuler
  })

  // Statistik nyata yang dihitung dari data asli destinasis
  const totalDestinasi = destinasis.length
  const totalPopuler = destinasis.filter((d) => d.isPopuler).length

  // Hitung distribusi kategori menggunakan data asli (largest-remainder -> total tepat 100%)
  const categoryStatsRaw = categories
    .map((cat) => ({
      id: cat.id,
      nama: cat.nama,
      jumlah: destinasis.filter((d) => d.kategoriId === cat.id).length,
    }))
    .filter((item) => item.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah)

  const rawPercents = categoryStatsRaw.map((c) =>
    totalDestinasi > 0 ? (c.jumlah / totalDestinasi) * 100 : 0
  )
  const roundedPercents = rawPercents.map((p) => Math.floor(p))
  if (totalDestinasi > 0 && categoryStatsRaw.length > 0) {
    let remainder = 100 - roundedPercents.reduce((sum, p) => sum + p, 0)
    const byFraction = rawPercents
      .map((p, idx) => ({ idx, frac: p - Math.floor(p) }))
      .sort((a, b) => b.frac - a.frac)
    for (let i = 0; i < byFraction.length && remainder > 0; i++) {
      roundedPercents[byFraction[i].idx] += 1
      remainder -= 1
    }
  }

  const categoryStats = categoryStatsRaw.map((c, idx) => ({
    ...c,
    persen: roundedPercents[idx] ?? 0,
    style: CATEGORY_BADGE_COLORS[idx % CATEGORY_BADGE_COLORS.length],
  }))

  const topCategory = categoryStats[0] || null

  // 3 destinasi yang paling baru diperbarui (data asli dari database, tanpa rating/ulasan palsu)
  const recentActivities = [...destinasis]
    .sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime()
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime()
      return tb - ta
    })
    .slice(0, 3)

  const selectAllTab = () => {
    setFilterKategoriId('ALL')
    setOnlyPopuler(false)
  }

  const selectPopulerTab = () => {
    setFilterKategoriId('ALL')
    setOnlyPopuler(true)
  }

  const selectCategoryTab = (catId: number) => {
    setOnlyPopuler(false)
    setFilterKategoriId(String(catId))
  }

  const hasActiveFilter = filterKategoriId !== 'ALL' || onlyPopuler || searchQuery.trim() !== ''

  return (
    <div className="min-h-[calc(100vh-3.5rem)] text-teks-isi flex flex-col">
      <div className="flex-1 space-y-5">
        {/* =====================================================================
            HEADER HALAMAN
        ===================================================================== */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black text-biru-sangat-tua tracking-tight">
              Destinasi Wisata
            </h1>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial min-w-52 sm:w-72">
              <Search className="w-4 h-4 text-placeholder absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama destinasi, lokasi kecamatan..."
                aria-label="Cari nama destinasi atau lokasi kecamatan"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-border text-xs sm:text-sm text-teks-isi placeholder:text-placeholder focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all shadow-[0_2px_10px_rgba(14,59,76,0.06)]"
              />
            </div>

            {/* Profil Admin — identik dengan komponen profil pada halaman Ringkasan */}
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

        {/* =====================================================================
            NAVIGASI TAB KATEGORI (CONTAINER PILL RAPI) & TOMBOL + TAMBAH DESTINASI
        ===================================================================== */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <nav
            aria-label="Tab Kategori Destinasi"
            className="flex items-center gap-1 p-1.5 rounded-2xl bg-white border border-border shadow-[0_4px_16px_rgba(14,59,76,0.06)] overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden max-w-full"
          >
            <button
              type="button"
              onClick={selectAllTab}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                filterKategoriId === 'ALL' && !onlyPopuler
                  ? 'bg-tosca text-white shadow-sm'
                  : 'text-teks-sekunder hover:text-biru-tua hover:bg-biru-muda/60'
              }`}
            >
              Semua Destinasi
            </button>

            <button
              type="button"
              onClick={selectPopulerTab}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                onlyPopuler
                  ? 'bg-tosca text-white shadow-sm'
                  : 'text-teks-sekunder hover:text-biru-tua hover:bg-biru-muda/60'
              }`}
            >
              Populer / Favorit
            </button>

            {categories.map((cat) => {
              const isActive = !onlyPopuler && filterKategoriId === String(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategoryTab(cat.id)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-tosca text-white shadow-sm'
                      : 'text-teks-sekunder hover:text-biru-tua hover:bg-biru-muda/60'
                  }`}
                >
                  {getShortCategoryName(cat.nama)}
                </button>
              )
            })}
          </nav>

          <button
            type="button"
            onClick={openCreateModal}
            className="self-start md:self-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Destinasi</span>
          </button>
        </div>

        {/* Notifikasi Sukses */}
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-[#E6F7F9] border border-[#009688]/30 text-[#0F2B36] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#009688] shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              aria-label="Tutup notifikasi"
              className="text-[#4A5568] hover:text-[#0F2B36] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* =====================================================================
            AREA KONTEN UTAMA: GRID KARTU 3 KOLOM KIRI + PANEL ANALITIK KANAN
        ===================================================================== */}
        <div className="flex flex-col xl:flex-row gap-5 items-start">
          {/* Kiri: Grid Kartu Destinasi (3 Kolom Desktop) */}
          <div className="flex-1 min-w-0 w-full">
            {loading ? (
              <div className="rounded-2xl bg-white border border-border py-20 text-center shadow-[0_4px_18px_rgba(14,59,76,0.07)]">
                <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2.5 text-tosca" />
                <p className="text-xs sm:text-sm font-medium text-teks-sekunder">
                  Memuat data destinasi dari cloud Supabase...
                </p>
              </div>
            ) : filteredDestinasis.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDestinasis.map((dest) => {
                  const hargaNumber = Number(dest.hargaTiket) || 0
                  const formattedHarga =
                    hargaNumber === 0
                      ? 'Gratis'
                      : `Rp ${hargaNumber.toLocaleString('id-ID')}`

                  return (
                    <article
                      key={dest.id}
                      className="group bg-white rounded-2xl border border-border shadow-[0_6px_22px_rgba(14,59,76,0.09)] hover:shadow-[0_10px_28px_rgba(14,59,76,0.13)] transition-all duration-200 overflow-hidden flex flex-col h-full"
                    >
                      {/* Gambar Destinasi Full Width (16:10) */}
                      <div className="relative aspect-16/10 w-full bg-[#E6F5FA] overflow-hidden shrink-0">
                        <Image
                          src={dest.fotoUrl || DEFAULT_FALLBACK_IMAGE}
                          alt={dest.nama}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 28vw"
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        />
                        {dest.isPopuler && (
                          <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF5E6]/95 text-[#9A6005] text-[10px] font-bold shadow-xs border border-[#F9A524]/50">
                            <Star className="w-2.5 h-2.5 fill-[#F9A524] text-[#F9A524] shrink-0" />
                            Populer
                          </span>
                        )}
                        <Link
                          href={`/wisata/${dest.id}`}
                          prefetch={true}
                          onClick={(e) => e.stopPropagation()}
                          title="Lihat detail destinasi di website"
                          aria-label={`Lihat ${dest.nama} di website`}
                          className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-lg bg-[#0F2B36]/65 hover:bg-[#0F2B36]/90 text-white flex items-center justify-center opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-opacity duration-200"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                      </div>

                      {/* Konten Kartu */}
                      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          {/* Nama Destinasi */}
                          <h3
                            title={dest.nama}
                            className="text-[15px] font-bold text-[#0F2B36] leading-tight line-clamp-1"
                          >
                            {dest.nama}
                          </h3>

                          {/* Lokasi */}
                          <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#4A5568] max-w-full">
                            <MapPin className="w-3.5 h-3.5 text-[#188A98] shrink-0" />
                            <span className="truncate">{dest.lokasi}</span>
                          </p>

                          {/* Harga, Jam Operasional & Status Publik */}
                          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="inline-flex items-center gap-1 font-bold text-[#0F2B36] tabular-nums whitespace-nowrap">
                                <Ticket className="w-3.5 h-3.5 text-[#F9A524] shrink-0" />
                                {formattedHarga}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#4A5568] tabular-nums whitespace-nowrap">
                                <Clock className="w-3 h-3 text-[#188A98] shrink-0" />
                                {dest.jamBuka} - {dest.jamTutup}
                              </span>
                            </div>

                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F7F9] text-[#166D86] border border-tosca/20 text-[10px] font-bold shrink-0">
                              <Globe className="w-2.5 h-2.5 shrink-0" />
                              Publik
                            </span>
                          </div>
                        </div>

                        {/* Tombol Aksi Edit & Hapus Sejajar 2 Kolom */}
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(dest)}
                            title="Edit Destinasi"
                            aria-label={`Edit ${dest.nama}`}
                            className="h-9 rounded-lg bg-[#E6F5FA] hover:bg-tosca text-[#166D86] hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(dest.id, dest.nama)}
                            title="Hapus Destinasi"
                            aria-label={`Hapus ${dest.nama}`}
                            className="h-9 rounded-lg bg-[#FEF2F2] hover:bg-red-500 text-red-600 hover:text-white active:scale-95 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-dashed border-tosca/50 shadow-[0_4px_18px_rgba(14,59,76,0.07)] py-16 px-6 text-center">
                <MapPin className="w-8 h-8 mx-auto mb-2.5 text-tosca" />
                <p className="text-sm font-bold text-[#0F2B36]">
                  Destinasi tidak ditemukan
                </p>
                <p className="text-xs text-[#4A5568] mt-1">
                  Coba ubah kata kunci pencarian atau pilih tab kategori lainnya.
                </p>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setFilterKategoriId('ALL')
                      setOnlyPopuler(false)
                    }}
                    className="mt-4 inline-flex items-center px-4 py-2 rounded-xl bg-tosca hover:bg-[#1DA7C4] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Tampilkan Semua Destinasi
                  </button>
                )}
              </div>
            )}
          </div>
          <aside className="w-full xl:w-72 shrink-0 space-y-4">
            {/* A. Ringkasan Destinasi */}
            <section className="bg-white rounded-2xl border border-border p-4 shadow-[0_6px_22px_rgba(14,59,76,0.14)]">
              <h3 className="text-sm font-bold text-[#0F2B36]">
                Ringkasan Destinasi
              </h3>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-3xl font-black text-[#0F2B36] tabular-nums leading-none block">
                    {totalDestinasi.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] text-[#4A5568] mt-1 block">
                    Total Destinasi Wisata
                  </span>
                </div>
                <div
                  aria-hidden
                  className="w-16 h-11 rounded-xl bg-[#E6F7F9]/70 flex items-center justify-center shrink-0"
                >
                  <TrendingUp className="w-7 h-7 text-[#009688]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#E5F5F8] px-2.5 py-2">
                  <span className="text-[10px] font-medium text-[#4A5568] block">
                    Terbanyak
                  </span>
                  <span className="text-xs font-bold text-[#0F2B36] block truncate mt-0.5">
                    {topCategory
                      ? `${getShortCategoryName(topCategory.nama)} (${topCategory.jumlah})`
                      : '-'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#F0F9FF] border border-[#E5F5F8] px-2.5 py-2">
                  <span className="text-[10px] font-medium text-[#4A5568] block">
                    Populer
                  </span>
                  <span className="text-xs font-bold text-[#0F2B36] tabular-nums block truncate mt-0.5">
                    {totalPopuler} Destinasi
                  </span>
                </div>
              </div>
            </section>

            {/* B. Kategori Populer */}
            <section className="bg-white rounded-2xl border border-border p-4 shadow-[0_6px_22px_rgba(14,59,76,0.09)]">
              <h2 className="text-sm font-bold text-biru-sangat-tua mb-3">
                Kategori Populer
              </h2>

              {categoryStats.length > 0 ? (
                <ul className="space-y-2">
                  {categoryStats.map((cat) => {
                    const isActive = !onlyPopuler && filterKategoriId === String(cat.id)
                    return (
                      <li key={cat.id}>
                        <button
                          type="button"
                          onClick={() => selectCategoryTab(cat.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            isActive ? 'ring-1 ring-tosca' : 'hover:opacity-90'
                          }`}
                          style={{ backgroundColor: cat.style.bg }}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CategoryIcon
                              name={cat.nama}
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: cat.style.text }}
                            />
                            <span
                              className="font-semibold truncate"
                              style={{ color: cat.style.text }}
                            >
                              {getShortCategoryName(cat.nama)}
                            </span>
                          </span>
                          <span
                            className="font-bold tabular-nums shrink-0"
                            style={{ color: cat.style.text }}
                          >
                            {cat.persen}%
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-xs text-[#4A5568] py-3 text-center">
                  Belum ada distribusi kategori.
                </p>
              )}
            </section>

            {/* C. Aktivitas & Ulasan Terbaru (data destinasi asli; tidak memalsukan rating/ulasan) */}
            <section className="bg-white rounded-2xl border border-border p-4 shadow-[0_6px_22px_rgba(14,59,76,0.09)]">
              <h3 className="text-sm font-bold text-[#0F2B36] mb-3">
                Aktivitas &amp; Ulasan Terbaru
              </h3>

              {recentActivities.length > 0 ? (
                <div className="space-y-2.5">
                  <ul className="space-y-2.5">
                    {recentActivities.map((dest) => (
                      <li key={dest.id}>
                        <button
                          type="button"
                          onClick={() => openEditModal(dest)}
                          className="w-full flex items-center gap-2.5 text-left rounded-xl p-1 -m-1 hover:bg-[#F0F9FF] transition-colors cursor-pointer"
                        >
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#E6F5FA] shrink-0">
                            <Image
                              src={dest.fotoUrl || DEFAULT_FALLBACK_IMAGE}
                              alt={dest.nama}
                              fill
                              unoptimized
                              sizes="40px"
                              className="object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0F2B36] truncate leading-snug">
                              {dest.nama}
                            </p>
                            <p className="text-[11px] text-[#4A5568] truncate leading-snug mt-0.5">
                              {getShortCategoryName(dest.kategori?.nama || '-')}
                              {dest.isPopuler ? ' · Populer' : ''}
                            </p>
                          </div>
                          <span className="text-[10px] font-medium text-[#4A5568] shrink-0 tabular-nums self-start mt-0.5">
                            {formatActivityDate(dest.updatedAt || dest.createdAt)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="pt-2 border-t border-border/60 text-[10px] text-[#4A5568] leading-snug">
                    Menampilkan pembaruan destinasi terbaru.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#4A5568] py-3 text-center">
                  Belum ada aktivitas atau ulasan destinasi.
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>

      {/* =====================================================================
          FOOTER HALAMAN
      ===================================================================== */}
      <footer className="mt-8 pt-4 border-t border-[#E5F5F8] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#4A5568]">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
          <span>© {new Date().getFullYear()} MALOKA — Admin Panel. Hak Cipta Dilindungi.</span>
          <span className="hidden sm:inline text-[#ABABAB]">&bull;</span>
          <Link href="/" target="_blank" className="hover:text-tosca transition-colors">
            Beranda Website
          </Link>
          <span className="text-[#ABABAB]">&bull;</span>
          <Link href="/wisata" target="_blank" className="hover:text-tosca transition-colors">
            Katalog Wisata
          </Link>
        </div>
        <span className="text-[#ABABAB]">Magelang, Jawa Tengah</span>
      </footer>

      {isModalOpen && (() => {
        const allRequiredFilled = Boolean(
          nama.trim() &&
            kategoriId &&
            hargaTiket !== '' &&
            lokasi.trim() &&
            jamBuka.trim() &&
            jamTutup.trim() &&
            deskripsi.trim()
        )
        const previewLabel = uploadedFileName
          ? uploadedFileName
          : fotoUrl.startsWith('data:image')
            ? 'Foto tersimpan'
            : (() => {
                try {
                  const u = new URL(fotoUrl)
                  const seg = u.pathname.split('/').filter(Boolean).pop()
                  return seg || u.hostname
                } catch {
                  return 'Foto destinasi'
                }
              })()

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingId !== null ? 'Edit Destinasi Wisata' : 'Tambah Destinasi Baru'}
            className="fixed inset-0 z-50 bg-[#0F2B36]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl sm:rounded-3xl max-w-5xl w-full shadow-2xl border border-[#E5F5F8] max-h-[92vh] flex flex-col overflow-hidden"
            >
              {/* Header Modal */}
              <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-[#E5F5F8] flex items-center justify-between gap-4 shrink-0 bg-white">
                <h3 className="text-lg sm:text-xl font-extrabold text-[#0F2B36] tracking-tight min-w-0">
                  {editingId !== null ? 'Edit Destinasi Wisata' : 'Tambah Destinasi Baru'}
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

              {/* Body Modal (Scrollable, 2 Kolom di Desktop) */}
              <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5">
                {errorMsg && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-50 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2 border border-red-100"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                  {/* Kolom Kiri: Data Utama Destinasi */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                        Nama Destinasi <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Map className="w-4 h-4 text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={nama}
                          onChange={(e) => setNama(e.target.value)}
                          placeholder="Contoh: Nepal van Java"
                          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                        Kategori <span className="text-red-500">*</span>
                      </label>
                      <ModalCategorySelect
                        categories={categories}
                        value={kategoriId}
                        onChange={setKategoriId}
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                        Harga Tiket Masuk (Rp) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="text-xs font-bold text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          Rp
                        </span>
                        <input
                          type="number"
                          min="0"
                          required
                          value={hargaTiket}
                          onChange={(e) => setHargaTiket(e.target.value)}
                          placeholder="25000 (Isi 0 jika Gratis)"
                          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                        Lokasi Singkat / Kecamatan <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          required
                          value={lokasi}
                          onChange={(e) => setLokasi(e.target.value)}
                          placeholder="Kaliangkrik, Magelang"
                          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                          Jam Buka <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            required
                            value={jamBuka}
                            onChange={(e) => setJamBuka(e.target.value)}
                            placeholder="08:00"
                            className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                          Jam Tutup <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-[#188A98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            required
                            value={jamTutup}
                            onChange={(e) => setJamTutup(e.target.value)}
                            placeholder="17:00"
                            className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs sm:text-[13px] font-bold text-[#0F2B36] mb-1.5">
                        Deskripsi Lengkap <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={4}
                        maxLength={1000}
                        value={deskripsi}
                        onChange={(e) => setDeskripsi(e.target.value)}
                        placeholder="Penjelasan daya tarik, pesona, rute, dan fasilitas unggulan tempat wisata ini..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 leading-relaxed hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all resize-y"
                      />
                      <div className="mt-1 flex items-center justify-end">
                        <span className="text-[11px] font-medium text-[#4A5568] tabular-nums">
                          {deskripsi.length}/1000
                        </span>
                      </div>
                    </div>

                    <label
                      htmlFor="isPopuler"
                      className="flex items-center gap-2.5 pt-0.5 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        id="isPopuler"
                        checked={isPopuler}
                        onChange={(e) => setIsPopuler(e.target.checked)}
                        className="w-4.5 h-4.5 accent-[#009688] rounded border-[#E5F5F8] cursor-pointer shrink-0"
                      />
                      <Star className="w-4 h-4 text-[#F9A524] fill-[#F9A524] shrink-0" />
                      <span className="text-xs sm:text-[13px] font-semibold text-[#0F2B36]">
                        Tandai sebagai Destinasi Populer / Favorit di Halaman Utama
                      </span>
                    </label>
                  </div>

                  {/* Kolom Kanan: Foto Destinasi & Alamat Lengkap */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Blok Foto Destinasi */}
                    <section className="p-4 sm:p-5 rounded-2xl bg-[#F0F9FF]/80 border border-[#E5F5F8] space-y-3.5">
                      <div>
                        <h4 className="text-sm font-bold text-[#0F2B36]">Foto Destinasi</h4>
                        <p className="text-[11px] text-[#4A5568] mt-0.5">
                          Mendukung JPG, PNG, WEBP (Maksimal 10MB)
                        </p>
                      </div>

                      {/* Toggle Upload File / Tautan URL */}
                      <div className="inline-flex rounded-xl bg-[#E5F5F8] p-1 gap-1 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setImageInputMode('upload')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            imageInputMode === 'upload'
                              ? 'bg-white text-[#188A98] shadow-xs'
                              : 'text-[#4A5568] hover:text-[#0F2B36]'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload File</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageInputMode('url')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            imageInputMode === 'url'
                              ? 'bg-white text-[#188A98] shadow-xs'
                              : 'text-[#4A5568] hover:text-[#0F2B36]'
                          }`}
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Tautan URL</span>
                        </button>
                      </div>

                      {imageInputMode === 'upload' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                          {/* Dropzone */}
                          <div
                            key="mode-upload"
                            onDragOver={(e) => {
                              e.preventDefault()
                              setIsDraggingFile(true)
                            }}
                            onDragLeave={() => setIsDraggingFile(false)}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-2xl p-3.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-44 ${
                              isDraggingFile
                                ? 'border-tosca bg-[#E6F7F9]'
                                : 'border-[#9BE3F5] hover:border-tosca bg-white'
                            }`}
                          >
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/*"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                            {uploadingImage ? (
                              <div className="text-tosca">
                                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-1.5" />
                                <span className="text-xs font-semibold">
                                  Mengoptimalkan gambar...
                                </span>
                              </div>
                            ) : (
                              <>
                                <div className="w-10 h-10 rounded-xl bg-[#E6F7F9] text-[#188A98] flex items-center justify-center mb-2">
                                  <Upload className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-[#0F2B36] leading-snug">
                                  Seret &amp; lepas foto di sini atau klik untuk memilih
                                </p>
                                <p className="text-[11px] text-[#4A5568] mt-1 leading-snug">
                                  JPG, PNG, WEBP (Otomatis menyesuaikan bingkai)
                                </p>
                              </>
                            )}
                          </div>

                          {/* Preview Card */}
                          <div className="rounded-2xl bg-white border border-[#E5F5F8] overflow-hidden shadow-xs flex flex-col min-h-44">
                            <div className="relative aspect-4/3 w-full bg-[#E5F5F8] overflow-hidden shrink-0">
                              {fotoUrl ? (
                                <>
                                  <Image
                                    src={fotoUrl}
                                    alt="Preview Foto Destinasi"
                                    fill
                                    unoptimized
                                    className="object-cover object-center"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFotoUrl('')
                                      setUploadedFileName('')
                                      setUploadedMeta(null)
                                    }}
                                    aria-label="Hapus foto preview"
                                    title="Hapus Foto"
                                    className="w-7 h-7 rounded-lg bg-white/95 hover:bg-red-500 text-[#0F2B36] hover:text-white shadow-sm flex items-center justify-center absolute top-2 right-2 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                  {uploadedMeta && (
                                    <>
                                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-[10px] font-semibold text-white tabular-nums">
                                        {uploadedMeta.width} × {uploadedMeta.height} px
                                      </span>
                                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-[10px] font-semibold text-white tabular-nums">
                                        {formatFileSize(uploadedMeta.sizeBytes)}
                                      </span>
                                    </>
                                  )}
                                </>
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-[#4A5568] p-3 text-center">
                                  <ImageIcon className="w-6 h-6 mb-1 text-[#188A98]" />
                                  <span className="text-[11px] font-medium">
                                    Belum ada foto dipilih
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="p-2.5 flex-1 flex flex-col justify-center gap-1.5">
                              {fotoUrl ? (
                                <>
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-semibold text-[#0F2B36] truncate">
                                      {previewLabel}
                                    </span>
                                    {uploadedMeta && (
                                      <span className="text-[#4A5568] shrink-0 tabular-nums">
                                        ({formatFileSize(uploadedMeta.sizeBytes)})
                                      </span>
                                    )}
                                  </div>
                                  <div className="h-1 w-full rounded-full bg-[#E5F5F8] overflow-hidden">
                                    <div
                                      className={`h-full rounded-full bg-[#009688] ${
                                        uploadingImage ? 'w-1/2 animate-pulse' : 'w-full'
                                      }`}
                                    />
                                  </div>
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#009688]">
                                    <Check className="w-3 h-3 shrink-0" />
                                    {uploadedMeta ? 'Berhasil diunggah' : 'Foto siap digunakan'}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[11px] text-[#4A5568] text-center">
                                  Pratinjau foto akan tampil di sini
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div key="mode-url" className="space-y-3">
                          <div>
                            <input
                              type="url"
                              value={(fotoUrl ?? '').startsWith('data:image') ? '' : (fotoUrl ?? '')}
                              onChange={(e) => {
                                setFotoUrl(e.target.value)
                                setUploadedFileName('')
                                setUploadedMeta(null)
                              }}
                              placeholder="https://images.unsplash.com/..."
                              className="w-full h-11 px-3.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all"
                            />
                            <p className="text-[11px] text-[#4A5568] mt-1">
                              Tempelkan tautan langsung gambar dari internet (Unsplash, dll).
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white border border-[#E5F5F8] overflow-hidden shadow-xs">
                            <div className="relative aspect-16/10 w-full bg-[#E5F5F8] overflow-hidden">
                              {fotoUrl ? (
                                <>
                                  <Image
                                    src={fotoUrl}
                                    alt="Preview Foto Destinasi"
                                    fill
                                    unoptimized
                                    className="object-cover object-center"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFotoUrl('')
                                      setUploadedFileName('')
                                      setUploadedMeta(null)
                                    }}
                                    aria-label="Hapus foto preview"
                                    title="Hapus Foto"
                                    className="w-7 h-7 rounded-lg bg-white/95 hover:bg-red-500 text-[#0F2B36] hover:text-white shadow-sm flex items-center justify-center absolute top-2 right-2 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-[#4A5568] p-3 text-center">
                                  <ImageIcon className="w-6 h-6 mb-1 text-[#188A98]" />
                                  <span className="text-[11px] font-medium">
                                    Belum ada tautan foto
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* Blok Alamat Lengkap (tanpa peta/koordinat palsu) */}
                    <section className="p-4 sm:p-5 rounded-2xl bg-[#F0F9FF]/80 border border-[#E5F5F8] space-y-2.5">
                      <label
                        htmlFor="destinasi-alamat-lengkap"
                        className="block text-sm font-bold text-[#0F2B36]"
                      >
                        Alamat Lengkap
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#188A98] absolute left-3.5 top-3 pointer-events-none" />
                        <textarea
                          id="destinasi-alamat-lengkap"
                          rows={3}
                          value={alamat}
                          onChange={(e) => setAlamat(e.target.value)}
                          placeholder="Dusun Butuh, Temanggung, Kaliangkrik, Kabupaten Magelang, Jawa Tengah"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E5F5F8] bg-white text-sm text-[#0F2B36] placeholder:text-[#4A5568]/60 leading-relaxed hover:border-tosca/50 focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all resize-y"
                        />
                      </div>
                      <p className="text-[11px] text-[#4A5568]">
                        Opsional: isi alamat lengkap sesuai lokasi resmi destinasi di Magelang.
                      </p>
                    </section>
                  </div>
                </div>
              </div>

              {/* Footer Modal */}
              <div className="px-5 sm:px-7 py-4 border-t border-[#E5F5F8] bg-[#F0F9FF]/45 flex flex-wrap items-center justify-between gap-3 shrink-0">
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
                      : 'Lengkapi semua kolom bertanda (*)'}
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
                    disabled={submitting || uploadingImage}
                    className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-tosca hover:bg-[#1DA7C4] active:scale-95 text-white text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(26,163,198,0.28)] hover:shadow-[0_6px_18px_rgba(29,167,196,0.34)] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    <span>{editingId !== null ? 'Perbarui Destinasi' : 'Simpan Destinasi'}</span>
                    {!submitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )
      })()}
    </div>
  )
}
