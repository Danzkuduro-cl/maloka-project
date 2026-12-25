'use client'

import { useState } from 'react'

export interface MonthlyTrendPoint {
  bulan: string
  totalBooking: number
  terkonfirmasi: number
  omsetTerkonfirmasi: number
}

export interface CategoryDistributionItem {
  id: number
  nama: string
  jumlah: number
  persen: number
  warna: string
}

interface AdminDashboardChartsProps {
  monthlyTrend: MonthlyTrendPoint[]
  tahunAktif: number
  kategoriDistribusi: CategoryDistributionItem[]
  totalDestinasiKategori: number
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const cpX = (p0.x + p1.x) / 2
    path += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return path
}

export default function AdminDashboardCharts({
  monthlyTrend,
  tahunAktif,
  kategoriDistribusi,
  totalDestinasiKategori,
}: AdminDashboardChartsProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null)
  const [hoveredCatId, setHoveredCatId] = useState<number | null>(null)

  // Cek apakah ada data booking aktual untuk tahun ini
  const totalBookingTahunIni = monthlyTrend.reduce((sum, item) => sum + item.totalBooking, 0)

  // Dimensi SVG grafik tren
  const width = 680
  const height = 250
  const padLeft = 42
  const padRight = 20
  const padTop = 22
  const padBottom = 34
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const rawMax = Math.max(
    ...monthlyTrend.map((m) => Math.max(m.totalBooking, m.terkonfirmasi)),
    0
  )
  const yMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 4) * 4
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t))

  const getX = (index: number) =>
    monthlyTrend.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (index / (monthlyTrend.length - 1)) * plotW
  const getY = (value: number) => padTop + plotH - (value / yMax) * plotH

  const totalPoints = monthlyTrend.map((m, i) => ({ x: getX(i), y: getY(m.totalBooking) }))
  const confirmedPoints = monthlyTrend.map((m, i) => ({ x: getX(i), y: getY(m.terkonfirmasi) }))

  const totalLinePath = buildSmoothPath(totalPoints)
  const confirmedLinePath = buildSmoothPath(confirmedPoints)
  const baseY = padTop + plotH
  const totalAreaPath =
    totalPoints.length > 0
      ? `${totalLinePath} L ${totalPoints[totalPoints.length - 1].x} ${baseY} L ${totalPoints[0].x} ${baseY} Z`
      : ''
  const confirmedAreaPath =
    confirmedPoints.length > 0
      ? `${confirmedLinePath} L ${confirmedPoints[confirmedPoints.length - 1].x} ${baseY} L ${confirmedPoints[0].x} ${baseY} Z`
      : ''

  const activePointIndex =
    hoveredMonth !== null
      ? hoveredMonth
      : monthlyTrend.reduce(
          (bestIdx, item, idx, arr) =>
            item.totalBooking > arr[bestIdx].totalBooking ? idx : bestIdx,
          0
        )
  const activeMonthData = monthlyTrend[activePointIndex]
  const activePointX = totalPoints[activePointIndex]?.x ?? padLeft
  const activePointY = totalPoints[activePointIndex]?.y ?? baseY

  // Kalkulasi Donut Chart (SVG stroke-dasharray)
  const radius = 68
  const strokeWidth = 22
  const circumference = 2 * Math.PI * radius
  const segments = kategoriDistribusi.reduce<
    { item: CategoryDistributionItem; dash: number; offset: number }[]
  >((acc, item) => {
    const prevUsed = acc.reduce((sum, seg) => sum + seg.dash, 0)
    const ratio = totalDestinasiKategori > 0 ? item.jumlah / totalDestinasiKategori : 0
    const dash = ratio * circumference
    acc.push({ item, dash, offset: -prevUsed })
    return acc
  }, [])

  const activeCategory =
    hoveredCatId !== null
      ? kategoriDistribusi.find((c) => c.id === hoveredCatId) || null
      : null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Kiri: Grafik Tren Booking Wisata (Bulanan) */}
      <section className="lg:col-span-8 bg-white rounded-2xl border border-border p-5 sm:p-6 shadow-xs flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-biru-sangat-tua">
              Grafik Tren Booking Wisata (Bulanan)
            </h2>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold text-teks-sekunder shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-biru-tua" />
              Total Booking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-tosca" />
              Terkonfirmasi
            </span>
          </div>
        </div>

        {totalBookingTahunIni > 0 ? (
          <div className="relative w-full flex-1 flex flex-col justify-center">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`Grafik tren booking bulanan tahun ${tahunAktif}`}
            >
              <defs>
                <linearGradient id="malokaTotalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0E3B4C" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0E3B4C" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="malokaConfirmedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1AA3C6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#1AA3C6" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Garis bantu horizontal & label Y */}
              {yTicks.map((tick) => {
                const y = getY(tick)
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#DCE7EB"
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-teks-sekunder text-[10px] font-medium tabular-nums"
                    >
                      {tick}
                    </text>
                  </g>
                )
              })}

              {/* Area & garis kurva */}
              <path d={totalAreaPath} fill="url(#malokaTotalGrad)" />
              <path d={confirmedAreaPath} fill="url(#malokaConfirmedGrad)" />
              <path
                d={confirmedLinePath}
                fill="none"
                stroke="#1AA3C6"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={totalLinePath}
                fill="none"
                stroke="#0E3B4C"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Garis indikator bulan aktif */}
              <line
                x1={activePointX}
                y1={padTop}
                x2={activePointX}
                y2={baseY}
                stroke="#1389A8"
                strokeWidth="1.25"
                strokeDasharray="4 4"
                strokeOpacity="0.7"
              />
              <circle
                cx={activePointX}
                cy={activePointY}
                r="5.5"
                fill="#0E3B4C"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle
                cx={confirmedPoints[activePointIndex]?.x ?? activePointX}
                cy={confirmedPoints[activePointIndex]?.y ?? baseY}
                r="4.5"
                fill="#1AA3C6"
                stroke="#FFFFFF"
                strokeWidth="2"
              />

              {/* Label bulan & zona hover */}
              {monthlyTrend.map((m, idx) => {
                const x = getX(idx)
                const isActive = idx === activePointIndex
                return (
                  <g key={m.bulan}>
                    <text
                      x={x}
                      y={height - 10}
                      textAnchor="middle"
                      className={`text-[11px] transition-colors ${
                        isActive
                          ? 'fill-biru-tua font-bold'
                          : 'fill-teks-sekunder font-medium'
                      }`}
                    >
                      {m.bulan}
                    </text>
                    <rect
                      x={x - plotW / 24}
                      y={padTop}
                      width={plotW / 12}
                      height={plotH + padBottom}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredMonth(idx)}
                      onMouseLeave={() => setHoveredMonth(null)}
                    />
                  </g>
                )
              })}
            </svg>

            {/* Ringkasan Tooltip Dinamis (bawah grafik, responsif tanpa terpotong) */}
            {activeMonthData && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-biru-muda/60 border border-biru-garis text-xs">
                <span className="font-bold text-biru-tua">
                  {activeMonthData.bulan} {tahunAktif}:{' '}
                  <span className="tabular-nums">
                    {activeMonthData.totalBooking} Pesanan
                  </span>
                </span>
                <span className="text-teks-isi font-medium tabular-nums">
                  Terkonfirmasi: {activeMonthData.terkonfirmasi} &bull; Omset: Rp{' '}
                  {activeMonthData.omsetTerkonfirmasi.toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-56 flex flex-col items-center justify-center text-center rounded-xl bg-biru-muda/35 border border-dashed border-biru-garis px-4 py-10">
            <p className="text-sm font-semibold text-biru-tua">
              Belum ada data booking untuk grafik tren bulanan
            </p>
            <p className="text-xs text-teks-sekunder mt-1 max-w-sm">
              Grafik akan terisi otomatis dari pesanan aktual yang masuk pada tahun {tahunAktif}.
            </p>
          </div>
        )}
      </section>

      {/* Kanan: Top Kategori Destinasi (Magelang) */}
      <section className="lg:col-span-4 bg-white rounded-2xl border border-border p-5 sm:p-6 shadow-xs flex flex-col">
        <div className="mb-4">
          <h2 className="text-base sm:text-lg font-bold text-biru-sangat-tua">
            Top Kategori Destinasi (Magelang)
          </h2>
        </div>

        {kategoriDistribusi.length > 0 && totalDestinasiKategori > 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-5">
            {/* SVG Donut Chart */}
            <div className="relative w-44 h-44 shrink-0">
              <svg
                viewBox="0 0 180 180"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Grafik donut distribusi kategori destinasi"
              >
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#E6F5F9"
                  strokeWidth={strokeWidth}
                />
                {segments.map(({ item, dash, offset }) => {
                  const isHighlighted = hoveredCatId === null || hoveredCatId === item.id
                  return (
                    <circle
                      key={item.id}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={item.warna}
                      strokeWidth={hoveredCatId === item.id ? strokeWidth + 3 : strokeWidth}
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={offset}
                      className="transition-all duration-200 cursor-pointer"
                      style={{ opacity: isHighlighted ? 1 : 0.35 }}
                      onMouseEnter={() => setHoveredCatId(item.id)}
                      onMouseLeave={() => setHoveredCatId(null)}
                    />
                  )
                })}
              </svg>

              {/* Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-7">
                <span className="text-2xl font-black text-biru-sangat-tua tabular-nums leading-none">
                  {activeCategory ? `${activeCategory.persen}%` : totalDestinasiKategori}
                </span>
                <span className="text-[9.5px] font-semibold text-teks-sekunder mt-1 line-clamp-2 leading-tight max-w-22">
                  {activeCategory ? activeCategory.nama : 'Total Destinasi'}
                </span>
              </div>
            </div>

            {/* Legenda Kategori */}
            <ul className="w-full space-y-2">
              {kategoriDistribusi.map((item) => {
                const isActive = hoveredCatId === item.id
                return (
                  <li
                    key={item.id}
                    onMouseEnter={() => setHoveredCatId(item.id)}
                    onMouseLeave={() => setHoveredCatId(null)}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isActive ? 'bg-biru-muda/70' : 'hover:bg-biru-muda/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.warna }}
                      />
                      <span className="font-medium text-teks-isi truncate">
                        {item.nama}
                      </span>
                    </div>
                    <span className="font-bold text-biru-tua tabular-nums shrink-0">
                      {item.persen}%
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <div className="flex-1 min-h-56 flex flex-col items-center justify-center text-center rounded-xl bg-biru-muda/35 border border-dashed border-biru-garis px-4 py-10">
            <p className="text-sm font-semibold text-biru-tua">
              Belum ada kategori destinasi aktif
            </p>
            <p className="text-xs text-teks-sekunder mt-1">
              Tambahkan destinasi beserta kategorinya agar distribusi tampil di sini.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
