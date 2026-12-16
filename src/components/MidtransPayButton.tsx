'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Loader2, AlertCircle } from 'lucide-react'

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void
          onPending?: (result: unknown) => void
          onError?: (result: unknown) => void
          onClose?: () => void
        }
      ) => void
    }
  }
}

interface MidtransPayButtonProps {
  kodePesanan: string
  label?: string
  className?: string
  onPaidSuccess?: () => void
}

const SNAP_SCRIPT_URL = 'https://app.sandbox.midtrans.com/snap/snap.js'

export default function MidtransPayButton({
  kodePesanan,
  label = 'Bayar Sekarang (QRIS / VA / E-Wallet)',
  className = '',
  onPaidSuccess,
}: MidtransPayButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [snapReady, setSnapReady] = useState(
    () => typeof window !== 'undefined' && Boolean(window.snap)
  )

  useEffect(() => {
    if (window.snap) return

    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ''

    const existingScript = document.querySelector(`script[src="${SNAP_SCRIPT_URL}"]`)
    if (existingScript) {
      const handleLoad = () => setSnapReady(true)
      existingScript.addEventListener('load', handleLoad)
      return () => existingScript.removeEventListener('load', handleLoad)
    }

    const script = document.createElement('script')
    script.src = SNAP_SCRIPT_URL
    script.setAttribute('data-client-key', clientKey)
    script.async = true
    script.onload = () => setSnapReady(true)
    script.onerror = () => setErrorMsg('Gagal memuat sistem pembayaran Midtrans.')
    document.body.appendChild(script)
  }, [])

  const syncStatusWithServer = async () => {
    try {
      await fetch('/api/payment/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodePesanan }),
      })
    } catch {
      // Abaikan jika gagal; webhook tetap menjadi cadangan
    }
  }

  const handlePay = async () => {
    setErrorMsg('')
    setLoading(true)

    try {
      const res = await fetch('/api/payment/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodePesanan }),
      })

      const data = await res.json()
      if (!res.ok || !data.success || !data.token) {
        throw new Error(data.message || 'Gagal memulai sesi pembayaran.')
      }

      if (!window.snap) {
        // Fallback ke halaman redirect Midtrans jika script Snap terblokir AdBlock
        if (data.redirectUrl) {
          window.open(data.redirectUrl, '_blank', 'noopener,noreferrer')
          return
        }
        throw new Error('Pop-up Midtrans belum siap. Silakan coba beberapa detik lagi.')
      }

      window.snap.pay(data.token, {
        onSuccess: async () => {
          await syncStatusWithServer()
          if (onPaidSuccess) {
            onPaidSuccess()
          } else {
            router.push(`/cek-pesanan?kode=${kodePesanan}`)
            router.refresh()
          }
        },
        onPending: async () => {
          await syncStatusWithServer()
          router.push(`/cek-pesanan?kode=${kodePesanan}`)
          router.refresh()
        },
        onError: () => {
          setErrorMsg('Pembayaran gagal atau dibatalkan. Silakan coba lagi.')
        },
        onClose: () => {
          // User menutup pop-up sebelum selesai bayar
        },
      })
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMsg(err.message)
      } else {
        setErrorMsg('Terjadi kesalahan saat memproses pembayaran.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handlePay}
        disabled={loading}
        className={
          className ||
          'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/25 transition-all hover:scale-[1.02] disabled:opacity-50 cursor-pointer'
        }
      >
        {loading || (!snapReady && loading) ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Menyiapkan Pembayaran...</span>
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4" />
            <span>{label}</span>
          </>
        )}
      </button>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center justify-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  )
}
