'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  MapPin,
  Tags,
  ConciergeBell,
  ClipboardList,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react'

export default function AdminSidebarNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  const handleDesktopBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsExpanded(false)
    }
  }

  const links = [
    {
      name: 'Ringkasan',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: 'Kelola Destinasi',
      href: '/admin/dashboard/destinasi',
      icon: MapPin,
      exact: false,
    },
    {
      name: 'Kelola Kategori',
      href: '/admin/dashboard/kategori',
      icon: Tags,
      exact: false,
    },
    {
      name: 'Kelola Layanan',
      href: '/admin/dashboard/layanan',
      icon: ConciergeBell,
      exact: false,
    },
    {
      name: 'Kelola Pesanan',
      href: '/admin/dashboard/pesanan',
      icon: ClipboardList,
      exact: false,
    },
  ]

  const handleLogout = async () => {
    if (confirm('Apakah Anda yakin ingin keluar dari admin panel?')) {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/admin/login')
      router.refresh()
    }
  }
  return (
    <>
      {/* Mobile / Tablet Top Bar */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur-md border-b border-border">
        <Link href="/admin/dashboard" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-biru-muda border border-biru-garis flex items-center justify-center p-1 shrink-0 shadow-xs">
            <Image
              src="/MalokaLogo.png"
              alt="Logo Maloka"
              width={40}
              height={40}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-black tracking-wide text-biru-tua block">
              MALOKA
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-tosca-tua block">
              Admin Panel
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={mobileOpen}
          className="w-10 h-10 rounded-xl bg-biru-muda text-biru-tua hover:bg-biru-garis flex items-center justify-center transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Admin"
        >
          <button
            type="button"
            aria-label="Tutup overlay menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-biru-sangat-tua/50 backdrop-blur-xs cursor-pointer"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-linear-to-b from-biru-tua via-biru-tua to-biru-sangat-tua text-white flex flex-col justify-between p-4 shadow-2xl overflow-y-auto">
            <div>
              {/* Brand */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/15">
                <Link
                  href="/admin/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center p-1 shrink-0 shadow-sm">
                    <Image
                      src="/MalokaLogo.png"
                      alt="Logo Maloka"
                      width={44}
                      height={44}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="text-base font-black tracking-wide text-white block leading-none">
                      MALOKA
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9BE3F5] block mt-1">
                      Admin Panel
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup menu"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1.5">
                {links.map((link) => {
                  const Icon = link.icon
                  const isActive = link.exact
                    ? pathname === link.href
                    : pathname.startsWith(link.href)

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-white text-biru-tua shadow-sm'
                          : 'text-white/80 hover:text-white hover:bg-white/12'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-tosca-tua' : ''
                        }`}
                      />
                      <span>{link.name}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>

            {/* Bottom Profile, Website Link, Logout */}
            <div className="pt-4 mt-6 border-t border-white/15 space-y-3">

              <Link
                href="/"
                target="_blank"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/12 transition-colors"
              >
                <span>Lihat Website</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:text-red-200 hover:bg-red-500/20 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Push-Expand Sticky Sidebar Rail (mendorong konten utama saat hover/focus) */}
      <aside
        aria-label="Navigasi Panel Admin"
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        onFocus={() => setIsExpanded(true)}
        onBlur={handleDesktopBlur}
        style={{ height: '100vh', width: isExpanded ? '16rem' : '5.5rem' }}
        className="hidden md:flex sticky top-0 shrink-0 transition-[width] duration-300 ease-out flex-col p-3"
      >
        {/* Top Floating Brand Badge (Logo + MALOKA) */}
        <Link
          href="/admin/dashboard"
          className={`mb-3 h-18 flex items-center rounded-2xl bg-white border border-border shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden shrink-0 ${
            isExpanded ? 'justify-start gap-2.5 px-3' : 'justify-center gap-0 px-1.5'
          }`}
        >
          <div className="flex flex-col items-center shrink-0">
            <div className="w-11 h-11 flex items-center justify-center shrink-0">
              <Image
                src="/MalokaLogo.png"
                alt="Logo Maloka"
                width={44}
                height={44}
                priority
                className="w-full h-full object-contain"
              />
            </div>
            {!isExpanded && (
              <span className="text-[8px] font-black tracking-widest text-biru-tua leading-none mt-1">
                MALOKA
              </span>
            )}
          </div>

          <div
            className={`min-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 ${
              isExpanded ? 'opacity-100 w-auto' : 'opacity-0 w-0'
            }`}
          >
            <span className="text-base font-black tracking-wide text-biru-tua block leading-none">
              MALOKA
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-tosca-tua block mt-1">
              Admin Panel
            </span>
          </div>
        </Link>

        {/* Teal / Deep-Blue Rounded Navigation Rail */}
        <div
          className={`flex-1 bg-linear-to-b from-biru-tua via-biru-tua to-biru-sangat-tua rounded-3xl transition-shadow duration-300 flex flex-col justify-between py-4 px-2.5 overflow-hidden ${
            isExpanded ? 'shadow-xl' : 'shadow-lg'
          }`}
        >
          <nav className="space-y-1.5">
            {links.map((link) => {
              const Icon = link.icon
              const isActive = link.exact
                ? pathname === link.href
                : pathname.startsWith(link.href)

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={link.name}
                  className={`flex items-center h-11 rounded-2xl text-xs font-semibold transition-all duration-200 whitespace-nowrap overflow-hidden ${
                    isExpanded
                      ? 'justify-start gap-3 px-3.5'
                      : 'justify-center gap-0 px-0'
                  } ${
                    isActive
                      ? 'bg-white text-biru-tua shadow-md'
                      : 'text-white/75 hover:text-white hover:bg-white/12'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-tosca-tua' : ''
                    }`}
                  />
                  <span
                    className={`overflow-hidden transition-all duration-200 ${
                      isExpanded ? 'opacity-100 w-auto' : 'opacity-0 w-0'
                    }`}
                  >
                    {link.name}
                  </span>
                </Link>
              )
            })}
          </nav>

          {/* Bottom Section: Website Link, Admin Mini-Card & Logout */}
          <div className="pt-3 mt-4 border-t border-white/15 space-y-1.5">
            <Link
              href="/"
              target="_blank"
              title="Lihat Website"
              className={`flex items-center h-10 rounded-xl text-xs font-medium text-white/75 hover:text-white hover:bg-white/12 transition-all duration-200 whitespace-nowrap overflow-hidden ${
                isExpanded
                  ? 'justify-start gap-3 px-3.5'
                  : 'justify-center gap-0 px-0'
              }`}
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span
                className={`overflow-hidden transition-all duration-200 ${
                  isExpanded ? 'opacity-100 w-auto' : 'opacity-0 w-0'
                }`}
              >
                Lihat Website
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar (Logout)"
              className={`w-full flex items-center h-10 rounded-xl text-xs font-semibold text-red-300 hover:text-red-200 hover:bg-red-500/20 transition-all duration-200 cursor-pointer whitespace-nowrap overflow-hidden ${
                isExpanded
                  ? 'justify-start gap-3 px-3.5'
                  : 'justify-center gap-0 px-0'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span
                className={`overflow-hidden transition-all duration-200 ${
                  isExpanded ? 'opacity-100 w-auto' : 'opacity-0 w-0'
                }`}
              >
                Keluar (Logout)
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
