
import { prisma } from '@/lib/prisma'
import MidtransPayButton from '@/components/MidtransPayButton'
import {
  Search,
  CheckCircle2,
  Clock3,
  XCircle,
  CalendarDays,
  UserRound,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  MapPin,
  Ticket,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

type Props = {
  searchParams: Promise<{ kode?: string }>
}

const formatRupiah = (value: number | string) =>
  `Rp ${Number(value).toLocaleString('id-ID')}`

const formatDate = (date: Date) =>
  new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const formatDateTime = (date: Date) =>
  new Date(date).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// Gaya tombol bersama mengikuti homepage MALOKA.
const BTN_BASE =
  'group/btn inline-flex items-center justify-center gap-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-all duration-300 hover:scale-[1.04] active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-tosca'

const BTN_BLUE =
  'bg-tosca text-white hover:bg-tosca-tua shadow-[0_6px_20px_rgba(0,0,0,0.35)] hover:shadow-lg hover:shadow-tosca/30'

const BTN_ARROW =
  'h-4 w-0 -ml-1 opacity-0 group-hover/btn:w-4 group-hover/btn:ml-0 group-hover/btn:opacity-100 transition-all duration-300'

const BTN_TEXT_SHADOW = {
  textShadow: '0 2px 4px rgba(0, 0, 0, 0.55)',
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-[#E6F6F1] px-3 py-2 text-xs font-semibold text-[#009966]">
        <CheckCircle2 size={16} />
        Pesanan Dikonfirmasi
      </span>
    )
  }

  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
        <XCircle size={16} />
        Pesanan Dibatalkan
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF5DF] px-3 py-2 text-xs font-semibold text-[#D58B13]">
      <Clock3 size={16} />
      Menunggu Verifikasi
    </span>
  )
}

function SectionTitle({
  eyebrow,
  title,
}: {
  eyebrow?: string
  title: string
}) {
  return (
    <div className="mb-5">
      <p className="text-xs font-bold uppercase tracking-wider text-[#159EBA]">
        {eyebrow}
      </p>
      <h2 className="mt-1 text-xl font-bold text-[#103D4C]">
        {title}
      </h2>
    </div>
  )
}

export default async function CekPesananPage({
  searchParams,
}: Props) {
  const { kode } = await searchParams
  const searchKode = kode?.trim().toUpperCase() || ''

  const pesanan = searchKode
    ? await prisma.pesanan.findFirst({
        where: {
          kodePesanan: searchKode,
        },
        include: {
          detailPesanans: {
            include: {
              layanan: {
                include: {
                  destinasi: {
                    select: {
                      nama: true,
                    },
                  },
                },
              },
            },
          },
        },
      })
    : null

  const isConfirmed = pesanan?.status === 'CONFIRMED'
  const isCancelled = pesanan?.status === 'CANCELLED'

  return (
    <div className="min-h-screen bg-white pt-20 pb-8 lg:pt-24 lg:pb-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">

        {/* PAGE INTRO */}
        <section className="mb-7 text-left">
            <h1
              className="text-[30px] font-extrabold leading-tight tracking-tight text-[#103D4C]"
              style={{ textShadow: '0px 3px 6px rgba(14, 59, 76, 0.45)' }}
            >
              Cek Status Pesanan
            </h1>
        </section>

        {/* SEARCH BOX */}
        <section className="mb-6 rounded-2xl border border-[#E2EDF1] bg-white p-4 shadow-md sm:p-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#103D4C]">
              Cari Pesanan Anda
            </h2>
          </div>

          <form
            method="GET"
            action="/cek-pesanan"
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#159EBA]"
              />

              <input
                type="text"
                name="kode"
                defaultValue={searchKode}
                placeholder="Masukkan kode pesanan yang diperoleh setelah melakukan pemesanan."
                required
                autoComplete="off"
                aria-label="Kode pesanan"
                className="h-12 w-full rounded-xl border border-[#DCE8ED] bg-[#FAFCFD] pl-11 pr-4 text-sm text-[#103D4C] outline-none transition placeholder:text-[#9AADB6] focus:border-[#159EBA] focus:ring-2 focus:ring-[#159EBA]/10"
              />
            </div>

            {/* TOMBOL CEK PESANAN */}
            <button
              type="submit"
              className={`${BTN_BASE} ${BTN_BLUE} h-11 px-6 text-sm`}
            >
              <span style={BTN_TEXT_SHADOW}>
                Cek Pesanan
              </span>
              <ArrowRight className={BTN_ARROW} />
            </button>
          </form>
        </section>

        {/* EMPTY STATE */}
        {!searchKode && (
          <section className="rounded-2xl border border-[#E2EDF1] bg-white px-6 py-14 text-center shadow-md">
            <h2 className="mt-5 text-lg font-bold text-[#103D4C]">
              Belum Ada Pesanan yang Dicari
            </h2>
          </section>
        )}

        {/* NOT FOUND */}
        {searchKode && !pesanan && (
          <section className="rounded-2xl border border-red-100 bg-white px-6 py-12 text-center shadow-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
              <AlertCircle size={28} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-[#103D4C]">
              Pesanan Tidak Ditemukan
            </h2>

            <p className="mt-2 text-sm text-[#718895]">
              Kode pesanan{' '}
              <span className="font-bold text-[#103D4C]">
                {searchKode}
              </span>{' '}
              tidak ditemukan. Silakan periksa kembali kode Anda.
            </p>
          </section>
        )}

        {/* ORDER RESULT */}
        {pesanan && (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[0.82fr_1.18fr]">

            {/* LEFT COLUMN */}
            <div className="flex min-w-0 flex-col gap-5">

              {/* STATUS CARD */}
              <section className="rounded-2xl border border-[#E2EDF1] bg-white p-5 shadow-md sm:p-6">
                <SectionTitle
                  title="Status Pemesanan"
                />

                <div className="space-y-7">

                  {/* STEP 1 */}
                  <div className="relative flex gap-4">
                    <div className="absolute left-4 top-9 h-10 w-0.5 bg-[#159EBA]" />

                    <div className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#009966] text-white">
                      <CheckCircle2 size={22} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#103D4C]">
                        Pesanan Diterima
                      </h3>
                      <p className="mt-1 text-xs text-[#82949D]">
                        {formatDateTime(pesanan.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* STEP 2 */}
                  <div className="relative flex gap-4">
                    <div className="absolute left-4 top-9 h-10 w-0.5 bg-[#DCE8ED]" />

                    <div
                      className={`z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isConfirmed
                          ? 'bg-[#009966] text-white'
                          : isCancelled
                            ? 'bg-red-100 text-red-600'
                            : 'border-2 border-[#F5A624] bg-white text-[#F5A624]'
                      }`}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 size={21} />
                      ) : isCancelled ? (
                        <XCircle size={21} />
                      ) : (
                        <Clock3 size={20} />
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#103D4C]">
                        Konfirmasi Pesanan
                      </h3>
                      <p className="mt-1 text-xs text-[#82949D]">
                        {isConfirmed
                          ? 'Pesanan telah berhasil dikonfirmasi.'
                          : isCancelled
                            ? 'Pesanan telah dibatalkan.'
                            : 'Menunggu verifikasi pesanan.'}
                      </p>
                    </div>
                  </div>

                  {/* STEP 3 */}
                  <div className="flex gap-4">
                    <div
                      className={`z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isConfirmed
                          ? 'bg-[#E5F5F6] text-[#159EBA]'
                          : 'border-2 border-[#DCE8ED] bg-white text-[#A6B7BF]'
                      }`}
                    >
                      <Ticket size={20} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#103D4C]">
                        Rincian Tiket
                      </h3>
                      <p className="mt-1 text-xs text-[#82949D]">
                        Informasi layanan dalam pesanan Anda.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-7 rounded-xl bg-[#F0F8FA] p-4">
                  <p className="mb-2 text-xs font-semibold text-[#718895]">
                    STATUS SAAT INI
                  </p>
                  <StatusBadge status={pesanan.status} />
                </div>
              </section>

              {/* SERVICE DETAILS */}
              <section className="rounded-2xl border border-[#E2EDF1] bg-white p-5 shadow-md sm:p-6">
                <SectionTitle
                  title="Rincian Layanan"
                />

                <div className="space-y-3">
                  {pesanan.detailPesanans.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E3EDF0] bg-[#F8FBFC] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="rounded-md bg-[#E4F4F7] px-2 py-1 text-[10px] font-bold text-[#118EA7]">
                            {item.layanan.tipe}
                          </span>

                          {item.layanan.destinasi && (
                            <p className="mt-2 text-xs text-[#159EBA]">
                              {item.layanan.destinasi.nama}
                            </p>
                          )}

                          <h3 className="mt-1 text-sm font-bold text-[#103D4C]">
                            {item.layanan.nama}
                          </h3>

                          <p className="mt-2 text-xs text-[#82949D]">
                            {item.jumlah} x{' '}
                            {formatRupiah(Number(item.layanan.harga))}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <Ticket
                            size={19}
                            className="ml-auto mb-2 text-[#159EBA]"
                          />
                          <p className="text-sm font-bold text-[#103D4C]">
                            {formatRupiah(Number(item.subtotal))}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-dashed border-[#DCE8ED] pt-5">
                  <div>
                    <span className="text-sm font-semibold text-[#607783] block">
                      Total Pembayaran
                    </span>
                    {pesanan.paymentType && (
                      <span className="mt-1 inline-block rounded-full bg-[#E5F4F7] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#103D4C]">
                        Metode: {pesanan.paymentType.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <span className="text-xl font-extrabold text-[#009689]">
                    {formatRupiah(Number(pesanan.totalHarga))}
                  </span>
                </div>

                {pesanan.status === 'PENDING' && (
                  <div className="mt-5 flex justify-end border-t border-[#E7EEF1] pt-4">
                    <MidtransPayButton kodePesanan={pesanan.kodePesanan} />
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex min-w-0 flex-col gap-5">

              {/* ORDER INFORMATION */}
              <section className="overflow-hidden rounded-2xl border border-[#E2EDF1] bg-white shadow-md">

                {/* ORDER HEADER */}
                <div className="bg-linear-to-r from-[#103D4C] to-[#159EBA] p-6 text-white sm:p-7">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#BDEAF0]">
                        KODE PESANAN
                      </p>

                      <h2 className="mt-2 break-all text-xl font-extrabold sm:text-2xl">
                        {pesanan.kodePesanan}
                      </h2>

                      <p className="mt-2 text-xs text-[#D5EFF3]">
                        Tanggal pemesanan {formatDate(pesanan.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ORDER SUMMARY */}
                <div className="grid grid-cols-1 divide-y divide-[#E7EEF1] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                </div>

                {/* CUSTOMER & VISIT DATA */}
                <div className="grid grid-cols-1 divide-y divide-[#E7EEF1] sm:grid-cols-2 sm:divide-x sm:divide-y-0">

                  {/* CUSTOMER */}
                  <div className="min-w-0 p-5">
                    <SectionTitle
                      title="Data Pemesan"
                    />

                    <div className="space-y-5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F4F7] text-[#159EBA]">
                          <UserRound size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">Nama</p>
                          <p className="mt-1 wrap-break-word text-sm font-bold text-[#103D4C]">
                            {pesanan.namaPemesan}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Mail size={18} className="mt-1 shrink-0 text-[#159EBA]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">Email</p>
                          <p className="mt-1 break-all text-sm font-medium text-[#103D4C]">
                            {pesanan.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Phone size={18} className="mt-1 shrink-0 text-[#159EBA]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">Telepon</p>
                          <p className="mt-1 wrap-break-word text-sm font-medium text-[#103D4C]">
                            {pesanan.telepon}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* VISIT */}
                  <div className="min-w-0 p-5">
                    <SectionTitle
                      title="Jadwal Kunjungan"
                    />

                    <div className="space-y-5">
                      <div className="flex items-start gap-3">
                        <CalendarDays size={18} className="mt-1 shrink-0 text-[#159EBA]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">Tanggal</p>
                          <p className="mt-1 text-sm font-bold text-[#103D4C]">
                            {new Date(
                              pesanan.tanggalKunjungan
                            ).toLocaleDateString('id-ID', {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <UserRound size={18} className="mt-1 shrink-0 text-[#159EBA]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">
                            Jumlah Wisatawan
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#103D4C]">
                            {pesanan.jumlahOrang} Orang
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <MapPin size={18} className="mt-1 shrink-0 text-[#159EBA]" />
                        <div className="min-w-0">
                          <p className="text-xs text-[#82949D]">Catatan</p>
                          <p className="mt-1 text-sm leading-6 text-[#103D4C]">
                            {pesanan.catatan || 'Tidak ada catatan tambahan.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* HELP CARD */}
              <section className="flex flex-col gap-4 rounded-2xl border border-[#D9EAF0] bg-[#EDF7FA] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#103D4C] text-white">
                    <ShieldCheck size={23} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-[#103D4C]">
                      Butuh Bantuan?
                    </h3>
                    <p className="mt-1 max-w-md text-xs leading-6 text-[#607783]">
                      Hubungi Customer Care MALOKA jika mengalami kendala
                      pada pesanan atau membutuhkan informasi lebih lanjut.
                    </p>
                  </div>
                </div>

                {/* TOMBOL HUBUNGI KAMI */}
                <a
                  href="https://wa.me/6281234567890"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BTN_BASE} ${BTN_BLUE} shrink-0 px-6 py-3 text-xs`}
                >
                  <span style={BTN_TEXT_SHADOW}>
                    Hubungi Kami
                  </span>
                  <ArrowRight className={BTN_ARROW} />
                </a>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
