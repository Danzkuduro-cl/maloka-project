import { redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/session'
import AdminSidebarNav from '@/components/AdminSidebarNav'

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getAdminSession()

  if (!session) {
    redirect('/admin/login')
  }

  return (
    <div className="min-h-screen bg-[#F1F6F8] text-teks-isi flex flex-col md:flex-row overflow-x-clip">
      {/* Sidebar Navigasi Push-Expand (Desktop) & Drawer (Mobile) */}
      <AdminSidebarNav />

      {/* Main Content Area — ikut terdorong ke kanan saat sidebar melebar */}
      <main className="flex-1 min-w-0">
        <div className="max-w-360 mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7">
          {children}
        </div>
      </main>
    </div>
  )
}
