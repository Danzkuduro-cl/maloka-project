'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('admin@maloka.id')
  const [password, setPassword] = useState('admin123')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Login gagal.')
      }

      router.push('/admin/dashboard')
      router.refresh()
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message)
      } else {
        setErrorMsg('Terjadi kesalahan saat login.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-linear-to-b from-tosca-tua via-biru-tua to-biru-sangat-tua font-sans flex flex-col">
      {/* Top-left: Logo Maloka & Tombol Kembali (independen, lebih naik & lebih ke kiri) */}
      <header className="w-full px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 lg:pt-4 flex flex-col items-start gap-2.5 shrink-0">
        <Link
          href="/"
          aria-label="Maloka - Beranda"
          className="inline-flex items-center gap-2.5 group focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#9BE3F5] rounded-xl"
        >
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
            <Image
              src="/MalokaLogo.png"
              alt="Logo Maloka"
              width={64}
              height={64}
              priority
              className="w-full h-full object-contain drop-shadow-md"
            />
          </div>
          <span
            className="text-xl sm:text-2xl font-extrabold tracking-wide text-white"
            style={{
              textShadow: '0 2px 6px rgba(10, 44, 58, 0.55)',
            }}
          >
            MALOKA
          </span>
        </Link>

        <Link
          href="/"
          className="group/back inline-flex items-center gap-2 ml-5 mt-3 text-white text-sm sm:text-base font-bold transition-all duration-300 ease-out hover:text-[#9BE3F5] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#9BE3F5] rounded-md"
        >
          <ArrowLeft className="w-5 h-5 transition-transform duration-300 group-hover/back:-translate-x-0.5" />
          <span style={{ textShadow: '0 1px 4px rgba(10, 44, 58, 0.65)' }}>
            Kembali ke Website
          </span>
        </Link>
      </header>

      <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col px-5 sm:px-8 lg:px-10 pt-4 sm:pt-6 lg:pt-2 pb-6 sm:pb-8">
        {/* Konten Utama: Kiri (Ilustrasi Besar + Judul), Kanan (Kartu Login Putih) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Bagian Kiri: Ilustrasi Besar & Judul */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="w-full max-w-85 sm:max-w-120 lg:max-w-155 xl:max-w-175">
              <Image
                src="/background-gambar.png"
                alt="Ilustrasi Maloka Borobudur"
                width={1341}
                height={768}
                priority
                unoptimized
                className="w-full h-auto object-contain select-none"
              />
            </div>
          </div>

          {/* Bagian Kanan: Container Kartu Login Putih */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <div className="w-full max-w-107.5 bg-white rounded-3xl p-7 sm:p-9 shadow-[0_24px_60px_rgba(10,44,58,0.48),0_8px_24px_rgba(0,0,0,0.22)] border border-white/80">
              <div className="text-center mb-6">
                <h2 className="text-2xl sm:text-[1.65rem] font-extrabold text-biru-sangat-tua tracking-tight">
                  Login Admin
                </h2>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs sm:text-[13px] font-semibold text-teks-isi mb-1.5"
                  >
                    Email Admin
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-teks-sekunder absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@maloka.id"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-biru-muda/35 border border-border rounded-xl focus:bg-white focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all text-teks-isi placeholder:text-placeholder"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs sm:text-[13px] font-semibold text-teks-isi mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-teks-sekunder absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-11 py-2.5 text-sm bg-biru-muda/35 border border-border rounded-xl focus:bg-white focus:outline-hidden focus:border-tosca focus:ring-4 focus:ring-tosca/12 transition-all text-teks-isi placeholder:text-placeholder"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-teks-sekunder hover:text-biru-tua hover:bg-biru-muda/60 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-tosca"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Hint default akun yang sudah ada sebelumnya */}
                <div className="p-3 rounded-xl bg-biru-muda/75 border border-biru-garis text-[11px] text-biru-tua">
                  <span className="font-bold block">Akun Default Demo:</span>
                  <span>
                    Email: <code className="font-mono">admin@maloka.id</code> | Sandi:{' '}
                    <code className="font-mono">admin123</code>
                  </span>
                </div>

                <div className="pt-2 flex justify-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group/btn inline-flex items-center justify-center gap-2 h-10 px-12 rounded-full text-sm font-semibold text-white bg-linear-to-r from-tosca to-biru-tua hover:from-tosca-tua hover:to-biru-sangat-tua shadow-[0_10px_24px_rgba(14,59,76,0.42)] hover:shadow-[0_14px_30px_rgba(26,163,198,0.48)] transition-all duration-300 hover:scale-[1.04] active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-tosca focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.5)' }}>
                          Memverifikasi...
                        </span>
                      </>
                    ) : (
                      <>
                        <span style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.5)' }}>
                          Masuk
                        </span>
                        <ArrowRight className="w-0 h-4 -ml-2 opacity-0 -translate-x-1.5 group-hover/btn:w-4 group-hover/btn:ml-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-0 transition-all duration-300 ease-out" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="mt-6 pt-5 border-t border-border text-center">
                <p className="text-[11px] sm:text-xs text-teks-sekunder">
                  © {new Date().getFullYear()} Maloka Magelang &bull; Hak Cipta Dilindungi
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
