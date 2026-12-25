'use client'

import React, { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronLeft, MoreHorizontal, Send, Trash2 } from 'lucide-react'

interface ChatMessage {
  role: 'user' | 'bot'
  text: string
}

function InlineMarkdown({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  const regex = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    if (match[1]) {
      parts.push(
        <strong key={match.index} className="font-bold">
          {match[1]}
        </strong>
      )
    } else if (match[2]) {
      parts.push(<em key={match.index}>{match[2]}</em>)
    } else if (match[3] && match[4]) {
      const href = match[4]
      if (href.startsWith('/')) {
        parts.push(
          <Link
            key={match.index}
            href={href}
            className="text-[#166D86] font-semibold underline decoration-tosca/50 underline-offset-2 hover:text-[#0E384C]"
          >
            {match[3]}
          </Link>
        )
      } else {
        parts.push(
          <a
            key={match.index}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-[#166D86] font-semibold underline decoration-tosca/50 underline-offset-2 hover:text-[#0E384C]"
          >
            {match[3]}
          </a>
        )
      }
    }
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return <>{parts}</>
}

function MarkdownText({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1.5 wrap-break-word">
      {lines.map((line, i) => {
        if (/^[-*]\s/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-0.5">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-tosca/80 shrink-0 mt-[0.55em]"
              />
              <span className="min-w-0 flex-1">
                <InlineMarkdown text={line.replace(/^[-*]\s/, '')} />
              </span>
            </div>
          )
        }
        if (line.trim() === '') return <div key={i} className="h-1" />
        return (
          <p key={i}>
            <InlineMarkdown text={line} />
          </p>
        )
      })}
    </div>
  )
}

function LokaSparkles({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Bintang utama (ujung membulat halus sesuai referensi) */}
      <path
        d="M11.6 9.2C12 13 14 15 17.8 15.4C14 15.8 12 17.8 11.6 21.6C11.2 17.8 9.2 15.8 5.4 15.4C9.2 15 11.2 13 11.6 9.2Z"
        fill="#16F5DC"
        stroke="#16F5DC"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Bintang sedang kanan atas */}
      <path
        d="M20.2 3.4C20.45 5.45 21.55 6.55 23.6 6.8C21.55 7.05 20.45 8.15 20.2 10.2C19.95 8.15 18.85 7.05 16.8 6.8C18.85 6.55 19.95 5.45 20.2 3.4Z"
        fill="#16F5DC"
        stroke="#16F5DC"
        strokeWidth="0.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Bintang kecil kiri bawah */}
      <path
        d="M6 19.35C6.15 20.35 6.65 20.85 7.65 21C6.65 21.15 6.15 21.65 6 22.65C5.85 21.65 5.35 21.15 4.35 21C5.35 20.85 5.85 20.35 6 19.35Z"
        fill="#16F5DC"
        stroke="#16F5DC"
        strokeWidth="0.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-0.5">
      <span className="w-2 h-2 rounded-full bg-tosca animate-bounce [animation-delay:-0.3s]" />
      <span className="w-2 h-2 rounded-full bg-tosca animate-bounce [animation-delay:-0.15s]" />
      <span className="w-2 h-2 rounded-full bg-tosca animate-bounce" />
    </div>
  )
}

const SUGGESTED_QUESTIONS = [
  '🗺️ Rekomendasi wisata populer di Magelang',
  '💰 Hitungin budget liburan 500 ribu buat 2 orang',
  '🚙 Berapa harga sewa Jeep Sunrise & Tour Guide?',
  '🎫 Gimana cara pesan & bayar tiket di Maloka?',
]

const INITIAL_MESSAGE: ChatMessage = {
  role: 'bot',
  text: 'Halo! Aku **MALOKA AI**, asisten perjalanan & perencana budget wisata Magelang. Mau cari destinasi seru atau hitung estimasi liburan hari ini? 😊',
}

const STORAGE_KEY = 'maloka_chat_history'

export default function Chatbot() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return [INITIAL_MESSAGE]
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
    return [INITIAL_MESSAGE]
  })
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [messages])

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isLoading, isOpen])

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [menuOpen])

  // Sembunyikan widget chatbot publik di halaman Admin Panel
  if (pathname.startsWith('/admin')) {
    return null
  }

  const showSuggestions = messages.length === 1

  const clearChat = () => {
    setMessages([INITIAL_MESSAGE])
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  const sendMessage = async (e: React.FormEvent | null, overrideText?: string) => {
    if (e) e.preventDefault()
    const text = (overrideText ?? input).trim()
    if (!text || isLoading) return

    const userMessage: ChatMessage = { role: 'user', text }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setIsLoading(true)

    const history = updatedMessages.slice(1, -1)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage.text, history }),
      })

      const data = await response.json()

      if (response.status === 429) {
        setMessages((prev) => [
          ...prev,
          { role: 'bot', text: data.error || 'Batas pesan harian tercapai.' },
        ])
        return
      }

      if (!response.ok) {
        throw new Error(data.error || 'Gagal mendapatkan balasan.')
      }

      setMessages((prev) => [...prev, { role: 'bot', text: data.reply }])
    } catch (error) {
      console.error('[Maloka Chatbot Error]', error)
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Maaf, koneksi ke asisten AI sedang terganggu. Coba kirim ulang sebentar lagi ya! 🙏',
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Tombol Mengambang Pembuka Chat (gaya pill Loka dengan soft glow Maloka tanpa bayangan hitam) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Buka Asisten Wisata Loka AI"
          className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 group inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full text-white bg-linear-to-r from-[#00A2B2] via-[#0B6A7D] to-[#0D3340] border border-[#9BE3F5]/35 shadow-[0_4px_16px_rgba(26,163,198,0.24),0_0_22px_rgba(22,245,220,0.18)] hover:shadow-[0_6px_22px_rgba(26,163,198,0.34),0_0_28px_rgba(22,245,220,0.28)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer"
        >
          <span className="text-[17px] font-bold tracking-tight leading-none text-white">
            Tanya Loka
          </span>
          <LokaSparkles className="w-6.5 h-6.5 shrink-0" />
        </button>
      )}

      {/* Jendela Chat */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Jendela Chat Maloka AI"
          className="fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-50 w-[calc(100vw-2rem)] sm:w-100 h-138 max-h-[82vh] flex flex-col bg-white/98 backdrop-blur-xl border border-[#E5F5F8] rounded-3xl shadow-[0_12px_40px_rgba(26,163,198,0.14),0_4px_16px_rgba(14,59,76,0.08),0_0_28px_rgba(155,227,245,0.22)] overflow-hidden"
        >
          {/* Header (lebih lega & proporsional) */}
          <div className="relative z-20 flex items-center justify-between gap-3 px-5 py-4.5 bg-linear-to-r from-biru-tua to-tosca text-white shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setConfirmDeleteOpen(false)
                  setIsOpen(false)
                }}
                title="Tutup chat"
                aria-label="Tutup chat"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5 shrink-0" />
              </button>
              <Image
                src="/MalokaLogo.png"
                alt="Logo Maloka"
                width={48}
                height={48}
                className="w-11 h-11 object-contain shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-extrabold text-base tracking-tight leading-tight">
                  MALOKA AI
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0" />
                  <p className="text-xs text-white/85 truncate">
                    Asisten Wisata &amp; Budget Magelang
                  </p>
                </div>
              </div>
            </div>

            {/* Menu Tiga Titik (...) */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                title="Menu percakapan"
                aria-label="Menu percakapan"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="w-9 h-9 rounded-full hover:bg-white/20 text-white/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5 shrink-0" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Opsi percakapan"
                  className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white border border-[#E5F5F8] shadow-[0_10px_28px_rgba(14,59,76,0.16)] py-1.5 z-30"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      setConfirmDeleteOpen(true)
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>Hapus Percakapan</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Konfirmasi Hapus Percakapan */}
          {confirmDeleteOpen && (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="Konfirmasi hapus percakapan"
              className="absolute inset-0 z-40 bg-[#0E384C]/35 backdrop-blur-[2px] flex items-center justify-center p-5"
              onClick={() => setConfirmDeleteOpen(false)}
            >
              <div
                className="w-full max-w-xs rounded-2xl bg-white border border-[#E5F5F8] shadow-[0_16px_40px_rgba(14,59,76,0.18)] p-5 space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-[#0E384C]">
                    Hapus percakapan ini?
                  </h4>
                  <p className="text-xs text-[#4A5568] leading-relaxed">
                    Seluruh riwayat pesan akan dihapus dan percakapan akan dimulai ulang.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="h-9 px-4 rounded-xl bg-white hover:bg-[#F3F8FA] text-[#4A5568] hover:text-[#0E384C] border border-border text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearChat()
                      setConfirmDeleteOpen(false)
                    }}
                    className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Area Pesan (gaya aplikasi chatting modern yang natural) */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 bg-[#F6FBFD]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={
                    msg.role === 'user'
                      ? 'max-w-[82%] px-4 py-2.5 rounded-[20px] rounded-br-md bg-[#0E5A6D] text-white text-[13.5px] leading-[1.55] wrap-break-word'
                      : 'max-w-[86%] px-4 py-2.5 rounded-[20px] rounded-bl-md bg-[#EAF4F7] text-[#0E384C] text-[13.5px] leading-[1.6]'
                  }
                >
                  {msg.role === 'bot' ? <MarkdownText text={msg.text} /> : msg.text}
                </div>
              </div>
            ))}

            {/* Saran Pertanyaan Cepat (chip ringan natural) */}
            {showSuggestions && (
              <div className="flex flex-wrap justify-end gap-1.5 pt-2">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(null, q)}
                    className="text-left text-xs px-3.5 py-2 rounded-full bg-white hover:bg-[#E6F7F9] border border-[#DCEEF2] hover:border-[#9BE3F5] text-[#166D86] hover:text-[#0E384C] transition-colors cursor-pointer font-medium"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-[20px] rounded-bl-md bg-[#EAF4F7]">
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Pesan */}
          <form
            onSubmit={(e) => sendMessage(e)}
            className="px-3.5 py-3 border-t border-[#E5F5F8] bg-white"
          >
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Tanya wisata, tiket, atau budget..."
                disabled={isLoading}
                className="w-full pl-4 pr-12 py-2.5 bg-[#F3F8FA] border border-transparent focus:bg-white focus:border-[#9BE3F5] rounded-full text-xs sm:text-sm text-[#0E384C] placeholder-[#64748B] focus:outline-hidden transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Kirim pesan"
                className="absolute right-1.5 p-2 rounded-full bg-tosca hover:bg-[#0E5A6D] text-white disabled:bg-[#E2ECEF] disabled:text-[#94A3B8] transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
