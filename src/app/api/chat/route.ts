import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { prisma } from '@/lib/prisma'

// ── Rate Limiter (per IP, 25 pesan per 24 jam) ──
interface RateRecord {
  count: number
  startTime: number
}

const rateLimitMap = new Map<string, RateRecord>()
const MAX_REQUESTS = 25
const WINDOW_MS = 24 * 60 * 60 * 1000

function checkRateLimit(ip: string): { allowed: boolean; remaining?: number; resetIn?: number } {
  const now = Date.now()

  // Bersihkan entri kadaluarsa bila map mulai penuh
  if (rateLimitMap.size > 500) {
    for (const [key, val] of rateLimitMap.entries()) {
      if (now - val.startTime > WINDOW_MS) rateLimitMap.delete(key)
    }
  }

  const userData = rateLimitMap.get(ip)
  if (!userData || now - userData.startTime > WINDOW_MS) {
    rateLimitMap.set(ip, { count: 1, startTime: now })
    return { allowed: true, remaining: MAX_REQUESTS - 1 }
  }

  if (userData.count >= MAX_REQUESTS) {
    const resetIn = Math.ceil((WINDOW_MS - (now - userData.startTime)) / (1000 * 60 * 60))
    return { allowed: false, resetIn }
  }

  userData.count += 1
  return { allowed: true, remaining: MAX_REQUESTS - userData.count }
}

// ── Cache Katalog Database (60 detik) agar chat responsif & hemat koneksi DB ──
let cachedDbContext: { text: string; expiresAt: number } | null = null

async function getMalokaDatabaseContext(): Promise<string> {
  const now = Date.now()
  if (cachedDbContext && now < cachedDbContext.expiresAt) {
    return cachedDbContext.text
  }

  try {
    const [destinasis, layanans] = await Promise.all([
      prisma.destinasi.findMany({
        select: {
          id: true,
          nama: true,
          hargaTiket: true,
          jamBuka: true,
          jamTutup: true,
          lokasi: true,
          isPopuler: true,
          deskripsi: true,
          kategori: { select: { nama: true } },
        },
        orderBy: [{ isPopuler: 'desc' }, { id: 'asc' }],
      }),
      prisma.layanan.findMany({
        select: {
          id: true,
          nama: true,
          tipe: true,
          harga: true,
          deskripsi: true,
          destinasi: { select: { nama: true } },
        },
        orderBy: [{ tipe: 'asc' }, { harga: 'asc' }],
      }),
    ])

    const destLines = destinasis
      .map((d) => {
        const harga =
          Number(d.hargaTiket) === 0
            ? 'Gratis'
            : `Rp ${Number(d.hargaTiket).toLocaleString('id-ID')}/orang`
        const fav = d.isPopuler ? ' [FAVORIT]' : ''
        const ringkas = d.deskripsi.slice(0, 140).replace(/\s+/g, ' ')
        return `- ${d.nama}${fav} (${d.kategori.nama}) | Lokasi: ${d.lokasi} | Jam: ${d.jamBuka}-${d.jamTutup} | Tiket: ${harga} | Link: [Detail ${d.nama}](/wisata/${d.id}) | Info: ${ringkas}`
      })
      .join('\n')

    const layananLines = layanans
      .map((l) => {
        const harga = `Rp ${Number(l.harga).toLocaleString('id-ID')}`
        const relasi = l.destinasi ? `Destinasi: ${l.destinasi.nama}` : 'Berlaku Umum (Semua Wisata)'
        return `- [${l.tipe}] ${l.nama} | Harga: ${harga} | ${relasi}${l.deskripsi ? ` | Ket: ${l.deskripsi}` : ''}`
      })
      .join('\n')

    const contextText = `DATA REAL-TIME DESTINASI WISATA MALOKA (${destinasis.length} destinasi):
${destLines || '- Belum ada data destinasi.'}

DATA REAL-TIME PAKET & LAYANAN TRAVEL MALOKA (${layanans.length} layanan):
${layananLines || '- Belum ada data layanan.'}`

    cachedDbContext = { text: contextText, expiresAt: now + 60_000 }
    return contextText
  } catch (err) {
    console.error('[Chat DB Context Error]', err)
    return 'Catatan: Data katalog real-time sedang tidak dapat dimuat, berikan informasi umum wisata Magelang & arahkan ke halaman /wisata atau /pesan.'
  }
}

function buildSystemInstruction(dbContext: string): string {
  return `IDENTITASMU:
Nama kamu adalah **MALOKA AI**, asisten virtual resmi & perencana perjalanan wisata (AI Travel & Budget Planner) dari platform **Maloka — Informasi Wisata & Travel Agent Magelang**.

TUGAS UTAMAMU:
1. Membantu wisatawan mencari rekomendasi destinasi wisata di Kabupaten/Kota Magelang (Candi Borobudur, Punthuk Setumbu, Ketep Pass, Svargabumi, Candi Mendut, kuliner, dll.) berdasarkan DATA REAL-TIME di bawah.
2. Menghitung **estimasi budget perjalanan (AI Budgeting)** secara akurat jika pengguna menyebutkan budget atau jumlah orang (kombinasikan harga tiket masuk, tour guide, sewa jeep/shuttle, atau homestay dari data layanan).
3. Menjelaskan cara pemesanan di Maloka:
   - Pilih layanan & isi data diri di halaman [Pesan Wisata](/pesan).
   - Dapatkan kode pesanan unik berformat \`MLK-YYYYMMDD-XXX\`.
   - Bayar praktis secara online menggunakan **Midtrans** (mendukung QRIS, GoPay, dan Virtual Account bank) atau cek status invoice kapan saja di halaman [Cek Pesanan](/cek-pesanan).

ATURAN PENTING:
- Gunakan harga, jam operasional, dan nama layanan yang **100% sesuai dengan DATA REAL-TIME** di bawah. Jangan mengarang harga di luar data yang tersedia.
- Gunakan gaya bahasa Indonesia yang ramah, santai, sopan, dan ringkas. Jika pengguna bertanya dalam Bahasa Inggris, balas dalam Bahasa Inggris.
- Format jawaban dengan rapi memakai **bold** untuk nama wisata/harga dan bullet points (\`- \`) untuk daftar. Sertakan tautan seperti [Lihat Katalog Wisata](/wisata) atau [Pesan Sekarang](/pesan) bila relevan.
- Tolak dengan sopan jika pengguna bertanya topik di luar pariwisata, perjalanan Magelang, atau layanan Maloka.

${dbContext}`
}

interface IncomingHistoryItem {
  role?: string
  text?: string
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY belum dikonfigurasi di server.' },
      { status: 500 }
    )
  }

  // Ambil IP pengunjung untuk rate limiting
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() || 'local-client'
  const rate = checkRateLimit(ip)

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Kamu sudah mencapai batas ${MAX_REQUESTS} pesan hari ini. Coba lagi dalam ${rate.resetIn} jam ya! 😊`,
        isRateLimit: true,
      },
      { status: 429 }
    )
  }

  try {
    const body = await request.json()
    const rawMessage = typeof body?.message === 'string' ? body.message.trim() : ''
    const rawHistory: IncomingHistoryItem[] = Array.isArray(body?.history) ? body.history : []

    if (!rawMessage) {
      return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 })
    }

    if (rawMessage.length > 1000) {
      return NextResponse.json(
        { error: 'Pesan terlalu panjang (maksimal 1.000 karakter).' },
        { status: 400 }
      )
    }

    // Batasi maksimal 10 riwayat pesan terakhir & pastikan selalu diawali role 'user' (syarat SDK Gemini)
    const mappedHistory = rawHistory
      .filter((m) => typeof m?.text === 'string' && m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: String(m.text).slice(0, 1500) }],
      }))

    while (mappedHistory.length > 0 && mappedHistory[0].role !== 'user') {
      mappedHistory.shift()
    }

    const dbContext = await getMalokaDatabaseContext()
    const systemInstruction = buildSystemInstruction(dbContext)
    const genAI = new GoogleGenerativeAI(apiKey)

    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite']
    let replyText = ''
    let lastErr: unknown = null

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction,
        })
        const chat = model.startChat({ history: mappedHistory })
        const result = await chat.sendMessage(rawMessage)
        replyText = result.response.text()
        if (replyText) break
      } catch (err) {
        lastErr = err
        console.warn(`[POST /api/chat] Model ${modelName} gagal, mencoba fallback...`, err)
      }
    }

    if (!replyText) {
      throw lastErr || new Error('Tidak ada respons dari Gemini.')
    }

    return NextResponse.json({
      reply: replyText,
      remaining: rate.remaining,
    })
  } catch (error) {
    console.error('[POST /api/chat]', error)
    return NextResponse.json(
      {
        error: 'Maaf, asisten AI Maloka sedang sibuk. Silakan coba beberapa saat lagi ya!',
      },
      { status: 500 }
    )
  }
}
