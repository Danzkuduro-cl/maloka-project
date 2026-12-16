'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X, Send, Trash2, Sparkles, MessageCircle } from 'lucide-react'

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
            className="text-tosca font-semibold underline underline-offset-2 hover:text-biru-tua"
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
            className="text-tosca font-semibold underline underline-offset-2 hover:text-biru-tua"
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
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (/^[-*]\s/.test(line)) {
          return (
            <li key={i} className="ml-4 list-disc">
              <InlineMarkdown text={line.replace(/^[-*]\s/, '')} />
            </li>
          )
        }
        if (line.trim() === '') return <div key={i} className="h-1.5" />
        return (
          <p key={i}>
            <InlineMarkdown text={line} />
          </p>
        )
      })}
    </div>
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
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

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
      {/* Tombol Mengambang Pembuka Chat */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Buka Asisten Wisata Maloka AI"
          className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 group inline-flex items-center gap-2.5 pl-4 pr-5 py-3.5 rounded-full text-white bg-linear-to-r from-tosca to-biru-tua shadow-[0_12px_30px_rgba(14,59,76,0.38)] hover:shadow-[0_16px_36px_rgba(26,163,198,0.45)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
            <Sparkles className="w-4 h-4 text-white" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-biru-tua" />
          </span>
          <span className="text-left">
            <span className="block text-[10px] uppercase tracking-wider text-white/80 font-semibold leading-none">
              Tanya Wisata & Budget
            </span>
            <span className="block text-xs sm:text-sm font-bold leading-tight mt-0.5">
              Maloka AI
            </span>
          </span>
        </button>
      )}

      {/* Jendela Chat */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Jendela Chat Maloka AI"
          className="fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-50 w-[calc(100vw-2rem)] sm:w-100 h-138 max-h-[82vh] flex flex-col bg-white/95 backdrop-blur-2xl border border-gray-200/80 rounded-3xl shadow-[0_28px_60px_rgba(14,59,76,0.28)] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 bg-linear-to-r from-biru-tua to-tosca text-white">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center border border-white/25">
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight">MALOKA AI</h3>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <p className="text-[11px] text-white/85">Asisten Wisata & Budget Magelang</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                title="Reset riwayat chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Area Pesan */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50/70">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-[13px] sm:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-biru-tua text-white rounded-br-xs shadow-xs'
                      : 'bg-white border border-gray-200/80 shadow-2xs text-gray-800 rounded-bl-xs'
                  }`}
                >
                  {msg.role === 'bot' ? <MarkdownText text={msg.text} /> : msg.text}
                </div>
              </div>
            ))}

            {/* Pertanyaan Cepat Saat Chat Masih Kosong */}
            {showSuggestions && (
              <div className="flex flex-col gap-2 pt-1">
                <p className="text-[11px] text-gray-500 font-medium text-center">
                  Coba tanya seputar liburanmu 👇
                </p>
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(null, q)}
                    className="text-left text-xs px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 hover:border-tosca hover:bg-biru-muda/40 hover:text-biru-tua transition-all shadow-2xs cursor-pointer font-medium"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl rounded-bl-xs bg-white border border-gray-200/80 shadow-2xs">
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Pesan */}
          <form
            onSubmit={(e) => sendMessage(e)}
            className="p-3.5 border-t border-gray-200/80 bg-white"
          >
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Tanya wisata, tiket, atau budget..."
                disabled={isLoading}
                className="w-full pl-4 pr-12 py-2.5 bg-gray-50 border border-gray-200 focus:bg-white focus:border-tosca rounded-full text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-hidden transition-all"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Kirim pesan"
                className="absolute right-1.5 p-2 rounded-full bg-tosca hover:bg-biru-tua text-white disabled:bg-gray-200 disabled:text-gray-400 transition-colors cursor-pointer"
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
