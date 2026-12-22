
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import MidtransPayButton from '@/components/MidtransPayButton'
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Ticket,
  CalendarDays,
  Users,
} from 'lucide-react'

interface LayananOption {
  id: number
  tipe: string
  nama: string
  harga: number | string
  deskripsi?: string | null
  destinasi?: {
    nama: string
  } | null
}

interface BookingFormProps {
  layananList: LayananOption[]
  initialLayananId?: number
}

// GAYA TOMBOL MALOKA
const BTN_BASE =
  'group/btn inline-flex items-center justify-center gap-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-all duration-300 hover:scale-[1.04] active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-tosca'

const BTN_BLUE =
  'bg-tosca text-white hover:bg-tosca-tua shadow-[0_6px_20px_rgba(0,0,0,0.35)] hover:shadow-lg hover:shadow-tosca/30'

const BTN_ARROW =
  'h-4 w-0 -ml-1 opacity-0 group-hover/btn:w-4 group-hover/btn:ml-0 group-hover/btn:opacity-100 transition-all duration-300'

const BTN_TEXT_SHADOW = {
  textShadow: '0 2px 4px rgba(0, 0, 0, 0.55)',
}

export default function BookingForm({
  layananList,
  initialLayananId,
}: BookingFormProps) {
  const router = useRouter()

  // FORM STATES
  const [namaPemesan, setNamaPemesan] = useState('')
  const [email, setEmail] = useState('')
  const [telepon, setTelepon] = useState('')
  const [tanggalKunjungan, setTanggalKunjungan] = useState('')
  const [jumlahOrang, setJumlahOrang] = useState(1)
  const [catatan, setCatatan] = useState('')

  // SELECTED SERVICES
  const [selectedServices, setSelectedServices] = useState<
    Record<number, number>
  >(() => {
    if (initialLayananId) {
      return { [initialLayananId]: 1 }
    }
    return {}
  })

  // SUBMIT STATES
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successData, setSuccessData] = useState<{
    kodePesanan: string
    id: number
  } | null>(null)

  // TOGGLE SELECTION
  const handleToggleService = (id: number) => {
    setSelectedServices((prev) => {
      const next = { ...prev }

      if (next[id]) {
        delete next[id]
      } else {
        next[id] = 1
      }

      return next
    })
  }

  // UPDATE QUANTITY
  const handleQuantityChange = (id: number, qty: number) => {
    if (qty < 1) return

    setSelectedServices((prev) => ({
      ...prev,
      [id]: qty,
    }))
  }

  // SELECTED ITEMS
  const selectedItems = Object.entries(selectedServices)
    .map(([idStr, qty]) => {
      const id = parseInt(idStr)
      const layanan = layananList.find((l) => l.id === id)

      if (!layanan) return null

      const unitPrice = Number(layanan.harga) || 0

      return {
        id,
        layanan,
        qty,
        unitPrice,
        subtotal: unitPrice * qty,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  // TOTAL PRICE
  const totalHarga = selectedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  )

  const formatRupiah = (value: number) =>
    `Rp ${value.toLocaleString('id-ID')}`

  const formatTanggalIndo = (dateStr: string) => {
    if (!dateStr) return 'Pilih tanggal kunjungan'

    const parsed = new Date(`${dateStr}T00:00:00`)

    if (Number.isNaN(parsed.getTime())) return dateStr

    return parsed.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  // SUBMIT BOOKING
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!namaPemesan || !email || !telepon || !tanggalKunjungan) {
      setErrorMsg('Harap lengkapi semua data diri pemesan.')
      return
    }

    const serviceKeys = Object.keys(selectedServices)

    if (serviceKeys.length === 0) {
      setErrorMsg(
        'Pilih minimal satu layanan atau tiket yang ingin dipesan.'
      )
      return
    }

    setLoading(true)

    try {
      const payload = {
        namaPemesan,
        email,
        telepon,
        tanggalKunjungan,
        jumlahOrang: Number(jumlahOrang) || 1,
        catatan,
        layananIds: Object.entries(selectedServices).map(([id, qty]) => ({
          layananId: parseInt(id),
          jumlah: qty,
        })),
      }

      const res = await fetch('/api/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Gagal membuat pesanan.')
      }

      setSuccessData({
        kodePesanan: data.data.kodePesanan,
        id: data.data.id,
      })
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message)
      } else {
        setErrorMsg('Terjadi kesalahan koneksi.')
      }
    } finally {
      setLoading(false)
    }
  }

  // SUCCESS STATE
  if (successData) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl border border-[#E2EDF1] bg-white p-8 text-center shadow-md sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E5F4F7] text-[#159EBA]">
          <CheckCircle2 className="h-10 w-10" />
        </div>

        <span className="text-xs font-bold uppercase tracking-wider text-[#159EBA]">
          Pesanan Berhasil Dibuat
        </span>

        <h2 className="mt-1 text-2xl font-bold text-[#103D4C] sm:text-3xl">
          Terima Kasih, {namaPemesan}!
        </h2>

        <p className="mt-2 text-sm text-[#718895]">
          Pesanan layanan wisata Magelang Anda telah tercatat dalam sistem kami.
        </p>

        <div className="my-6 rounded-2xl border border-[#D9EAF0] bg-[#EDF7FA] p-4">
          <span className="block text-xs font-semibold text-[#103D4C]">
            Kode Pesanan Anda:
          </span>

          <span className="mt-0.5 block select-all font-mono text-2xl font-bold tracking-wider text-[#103D4C]">
            {successData.kodePesanan}
          </span>

          <span className="mt-1 block text-[11px] text-[#718895]">
            Simpan kode ini untuk melakukan pengecekan status pesanan.
          </span>
        </div>

        <div className="mb-4 flex justify-center">
          <MidtransPayButton
            kodePesanan={successData.kodePesanan}
            label="Bayar Sekarang (QRIS / VA / GoPay)"
            onPaidSuccess={() => router.push(`/cek-pesanan?kode=${successData.kodePesanan}`)}
          />
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              router.push(`/cek-pesanan?kode=${successData.kodePesanan}`)
            }
            className={`${BTN_BASE} ${BTN_BLUE} px-6 py-3 text-sm`}
          >
            <span style={BTN_TEXT_SHADOW}>
              Lihat Invoice Pesanan
            </span>
            <ArrowRight className={BTN_ARROW} />
          </button>

          <button
            type="button"
            onClick={() => {
              setSuccessData(null)
              setSelectedServices({})
            }}
            className="cursor-pointer rounded-full bg-[#E5F4F7] px-5 py-3 text-sm font-semibold text-[#103D4C] transition-all duration-300 hover:scale-[1.04] hover:bg-[#D5EDF2] active:scale-95"
          >
            Buat Pesanan Baru
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ERROR MESSAGE */}
      {errorMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F5A624] bg-[#F5A624]/15 p-4 text-sm text-[#103D4C]">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D58B13]" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* MAIN 2-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

        {/* LEFT COLUMN */}
        <div className="space-y-8 rounded-3xl border border-[#E2EDF1] bg-white p-6 shadow-md sm:p-8 lg:col-span-7">

          {/* DETAIL PERJALANAN */}
          <section>
            <div className="mb-5">
              <h2 className="text-lg font-bold leading-snug text-[#103D4C]">
                Detail perjalanan
              </h2>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#103D4C]">
                  Tanggal kunjungan <span className="text-[#D58B13]">*</span>
                </label>

                <input
                  type="date"
                  required
                  value={tanggalKunjungan}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setTanggalKunjungan(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#103D4C]">
                  Jumlah wisatawan (orang) <span className="text-[#D58B13]">*</span>
                </label>

                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={jumlahOrang}
                  onChange={(e) => setJumlahOrang(parseInt(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                />
              </div>
            </div>

            {/* PILIHAN LAYANAN */}
            <div className="mb-2.5">
              <label className="block text-xs font-semibold text-[#103D4C]">
                Pilihan layanan &amp; tiket <span className="text-[#D58B13]">*</span>
              </label>
            </div>

            <div className="max-h-85 space-y-2.5 overflow-y-auto pr-1">
              {layananList.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DCE8ED] p-5 text-center">
                  <Ticket className="mx-auto mb-2 h-7 w-7 text-[#159EBA]" />
                  <p className="text-xs text-[#718895]">
                    Belum ada layanan wisata yang tersedia.
                  </p>
                </div>
              ) : (
                layananList.map((layanan) => {
                  const isSelected = !!selectedServices[layanan.id]
                  const qty = selectedServices[layanan.id] || 1
                  const price = Number(layanan.harga) || 0

                  return (
                    <div
                      key={layanan.id}
                      onClick={() => handleToggleService(layanan.id)}
                      className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3.5 transition-all sm:items-center ${
                        isSelected
                          ? 'border-[#159EBA] bg-[#EDF7FA] ring-1 ring-[#159EBA]/30'
                          : 'border-[#E2EDF1] bg-white hover:border-[#159EBA]/50'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleService(layanan.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-[#DCE8ED] text-[#159EBA] focus:ring-[#159EBA]"
                        />

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[#E4F4F7] px-2 py-0.5 text-[10px] font-bold text-[#118EA7]">
                              {layanan.tipe}
                            </span>

                            {layanan.destinasi && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#159EBA]">
                                <MapPin className="h-3 w-3" />
                                {layanan.destinasi.nama}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-1 text-sm font-bold text-[#103D4C]">
                            {layanan.nama}
                          </h3>

                          {layanan.deskripsi && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-[#718895]">
                              {layanan.deskripsi}
                            </p>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 flex-col items-end justify-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-xs font-bold text-[#103D4C] sm:text-sm">
                          {formatRupiah(price)}
                        </span>

                        {isSelected && (
                          <div className="flex items-center gap-1.5 rounded-lg border border-[#D9EAF0] bg-white px-2 py-1">
                            <span className="text-[11px] text-[#718895]">
                              Jml:
                            </span>

                            <input
                              type="number"
                              min="1"
                              max="50"
                              value={qty}
                              onChange={(e) =>
                                handleQuantityChange(
                                  layanan.id,
                                  parseInt(e.target.value) || 1
                                )
                              }
                              className="w-11 border-b border-[#DCE8ED] text-center text-xs font-bold text-[#103D4C] focus:border-[#159EBA] focus:outline-hidden"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>

          <hr className="border-[#E7EEF1]" />

          {/* DETAIL PEMESAN */}
          <section>
            <div className="mb-5">
              <h2 className="text-lg font-bold leading-snug text-[#103D4C]">
                Detail pemesan
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#103D4C]">
                  Nama lengkap sesuai identitas <span className="text-[#D58B13]">*</span>
                </label>

                <input
                  type="text"
                  required
                  value={namaPemesan}
                  onChange={(e) => setNamaPemesan(e.target.value)}
                  placeholder="Contoh: Zidan Al Mahbubi"
                  className="w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] placeholder:text-[#9AADB6] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#103D4C]">
                    Alamat email <span className="text-[#D58B13]">*</span>
                  </label>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] placeholder:text-[#9AADB6] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#103D4C]">
                    Nomor WhatsApp <span className="text-[#D58B13]">*</span>
                  </label>

                  <input
                    type="tel"
                    required
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    placeholder="081234567890"
                    className="w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] placeholder:text-[#9AADB6] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#103D4C]">
                    Permintaan khusus
                  </label>

                  <span className="text-[11px] text-[#718895]">
                    Opsional
                  </span>
                </div>

                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Misalnya: butuh penjemputan pagi hari atau kebutuhan khusus wisatawan."
                  className="w-full resize-none rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] px-3.5 py-2.5 text-sm text-[#103D4C] placeholder:text-[#9AADB6] transition-all focus:border-[#159EBA] focus:outline-hidden focus:ring-2 focus:ring-[#159EBA]/10"
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: RINGKASAN */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-[#E2EDF1] bg-white p-6 shadow-md">

            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#103D4C]">
                Ringkasan perjalanan
              </h2>
            </div>

            {/* BANNER */}
            <div className="mb-5 rounded-2xl bg-linear-to-br from-[#103D4C] via-[#12546B] to-[#159EBA] p-5 text-white">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#BDEAF0]">
                WAKTUNYA JELAJAH
              </span>

              <h3 className="mt-2 text-[22px] font-bold leading-tight tracking-tight">
                Magelang, kita berangkat.
              </h3>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#BDEAF0]">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Tanggal</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {formatTanggalIndo(tanggalKunjungan)}
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#BDEAF0]">
                    <Users className="h-3.5 w-3.5" />
                    <span>Wisatawan</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {jumlahOrang} orang
                  </p>
                </div>
              </div>
            </div>

            {/* SELECTED SERVICE LIST */}
            <div className="border-b border-[#E7EEF1] py-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#103D4C]">
                  Layanan yang dipilih
                </h3>
              </div>

              {selectedItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE8ED] bg-[#F8FBFC] px-4 py-6 text-center">
                  <Ticket className="mx-auto mb-2 h-7 w-7 text-[#159EBA]/60" />

                  <p className="text-xs font-semibold text-[#103D4C]">
                    Belum ada layanan dipilih
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E2EDF1] bg-[#F8FBFC] p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E5F4F7] text-[#159EBA]">
                          <Ticket className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold leading-relaxed text-[#103D4C]">
                                {item.layanan.nama}
                              </h4>

                              <span className="mt-1 inline-block rounded-md bg-[#E4F4F7] px-2 py-0.5 text-[10px] font-semibold text-[#118EA7]">
                                {item.layanan.tipe}
                              </span>
                            </div>

                            <span className="shrink-0 text-xs font-bold text-[#103D4C]">
                              {formatRupiah(item.subtotal)}
                            </span>
                          </div>

                          {item.layanan.destinasi && (
                            <p className="mt-1.5 flex items-center gap-1 text-[10px] text-[#718895]">
                              <MapPin className="h-3 w-3" />
                              {item.layanan.destinasi.nama}
                            </p>
                          )}

                          <div className="mt-2 flex items-center justify-between border-t border-[#E7EEF1] pt-2">
                            <span className="text-[10px] text-[#718895]">
                              {formatRupiah(item.unitPrice)} × {item.qty}
                            </span>

                            <span className="text-[10px] font-semibold text-[#009966]">
                              {item.qty} item
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TOTAL */}
            <div className="pb-5 pt-5">
              <div className="flex items-center justify-between gap-3">
                <span className="block text-sm font-bold text-[#103D4C]">
                  Total pembayaran
                </span>

                <span className="text-xl font-bold tracking-tight text-[#103D4C] sm:text-2xl">
                  {formatRupiah(totalHarga)}
                </span>
              </div>
            </div>

            {/* SUBMIT */}
<div className="flex justify-center">
  <button
    type="submit"
    disabled={loading}
    className={`${BTN_BASE} ${BTN_BLUE} w-3/4 px-5 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100`}
  >
    {loading ? (
      <>
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Memproses pesanan...</span>
      </>
    ) : (
      <>
        <span style={BTN_TEXT_SHADOW}>
          Konfirmasi &amp; buat pesanan
        </span>
        <ArrowRight className={BTN_ARROW} />
      </>
    )}
  </button>
</div>
          </div>

          {/* HELP CARD */}
          <button
            type="button"
            onClick={() => router.push('/cek-pesanan')}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#D9EAF0] bg-[#EDF7FA] p-4 text-left shadow-sm transition-all duration-300 hover:bg-[#DFF1F5] hover:shadow-md"
          >
            <div>
              <span className="block text-xs font-bold text-[#103D4C]">
                Sudah punya kode pesanan?
              </span>

              <span className="mt-0.5 block text-[11px] text-[#718895]">
                Cek status atau lihat invoice perjalananmu di sini.
              </span>
            </div>

            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#159EBA] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </form>
  )
}
