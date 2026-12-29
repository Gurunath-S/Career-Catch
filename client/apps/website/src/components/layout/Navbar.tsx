'use client'

import { useState, useEffect, useRef, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import {
  List,
  X,
  CaretDown,
  MagnifyingGlass,
  User,
  SignOut,
  ArrowRight,
  ChatCircleDots,
  BookOpen,
  ShoppingCart,
  Storefront,
  Package,
} from '@phosphor-icons/react'
import Logo from '../common/Logo'
import { useStudentAuth } from '@/context/StudentAuthContext'
import { useStoreCart } from '@/context/StoreCartContext'
import { resolveWebsiteAssetUrl } from '@/services/api'
import { AuthModal } from '../modals/AuthModal'
import NotificationBell from '@/components/layout/NotificationBell'
import { DesktopExploreMegaMenu, MobileExploreSection } from './ExploreMegaMenu'
import { NavbarSearch } from './NavbarSearch'
import { IS_INFO_ONLY_MODE } from '@/lib/siteMode'

interface NavbarProps {
  className?: string
}

export default function Navbar({ className = '' }: NavbarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useStudentAuth()
  const { itemCount: cartItemCount } = useStoreCart()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [navExploreOpen, setNavExploreOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const navExploreRef = useRef<HTMLDivElement>(null)
  const explorePanelRef = useRef<HTMLDivElement>(null)
  const exploreCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  const openExploreMenu = () => {
    if (exploreCloseTimerRef.current) {
      clearTimeout(exploreCloseTimerRef.current)
      exploreCloseTimerRef.current = null
    }
    setNavExploreOpen(true)
  }

  const scheduleExploreClose = () => {
    if (exploreCloseTimerRef.current) clearTimeout(exploreCloseTimerRef.current)
    exploreCloseTimerRef.current = setTimeout(() => {
      setNavExploreOpen(false)
    }, 120)
  }

  // Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'step1' | 'otp' | 'signup' | 'login'>('step1')

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const isScrolled = window.scrollY > 10
          setScrolled((prev) => (prev !== isScrolled ? isScrolled : prev))
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      const insideExploreTrigger = navExploreRef.current?.contains(target)
      const insideExplorePanel = explorePanelRef.current?.contains(target)
      if (!insideExploreTrigger && !insideExplorePanel) {
        setNavExploreOpen(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserDropdownOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavExploreOpen(false)
        setUserDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      if (exploreCloseTimerRef.current) clearTimeout(exploreCloseTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const auth = params.get('auth')
      if (auth === 'login' || auth === 'signup') {
        setAuthMode(auth === 'login' ? 'step1' : 'signup')
        setAuthModalOpen(true)
        const url = new URL(window.location.href)
        url.searchParams.delete('auth')
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''))
      }
    }
  }, [])

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    setMobileOpen(false)
    if (searchQuery.trim()) {
      router.push(`/courses?search=${encodeURIComponent(searchQuery.trim())}`)
    } else {
      router.push('/courses')
    }
  }

  const openAuth = (mode: 'step1' | 'login' | 'signup') => {
    setAuthMode(mode)
    setAuthModalOpen(true)
    setMobileOpen(false)
  }

  const exploreTrigger = (
    <div
      ref={navExploreRef}
      className="relative"
      onMouseEnter={openExploreMenu}
      onMouseLeave={scheduleExploreClose}
    >
      <button
        type="button"
        onClick={() => setNavExploreOpen((prev) => !prev)}
        className={`flex items-center gap-1 font-semibold transition-colors cursor-pointer py-1 ${
          navExploreOpen ? 'text-[#0056D2]' : 'text-slate-700 hover:text-[#0056D2]'
        }`}
        aria-expanded={navExploreOpen}
      >
        <span>Explore</span>
        <CaretDown
          size={13}
          weight="bold"
          className={`transition-transform duration-200 ${
            navExploreOpen ? 'rotate-180 text-[#0056D2]' : 'text-slate-500'
          }`}
        />
      </button>
    </div>
  )

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-200 bg-white font-['Inter'] ${
          scrolled ? 'shadow-xs border-b border-slate-200/90' : 'border-b border-slate-200'
        } ${className}`}
        style={{ height: '68px' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3 sm:gap-6">
          {/* ─── Left: Brand Logo ────────────────────────────────────── */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Logo className="shrink-0 flex items-center" />
          </div>

          {/* ─── Center: Rich Search Bar with Trending, Recently Viewed & Suggestions ──────── */}
          <NavbarSearch onFocusSearch={() => setNavExploreOpen(false)} />

          {/* ─── Right: Navigation Links with Enquiry at the End & Auth ── */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-5 text-xs sm:text-sm font-semibold text-slate-700">
              {!IS_INFO_ONLY_MODE && user ? (
                <>
                  <Link
                    href="/"
                    className={`hover:text-[#0056D2] transition-colors py-1 ${
                      pathname === '/' ? 'text-[#0056D2] font-bold' : 'text-slate-700'
                    }`}
                  >
                    Home
                  </Link>

                  <Link
                    href="/my-learning"
                    className={`hover:text-[#0056D2] transition-colors flex items-center gap-1.5 py-1 ${
                      pathname === '/my-learning' ? 'text-[#0056D2] font-bold' : 'text-slate-700'
                    }`}
                  >
                    {/* <BookOpen size={16} weight="bold" /> */}
                    <span>My learning</span>
                  </Link>

                  {exploreTrigger}

                  <Link href="/blog" className="hover:text-[#0056D2] transition-colors">
                    Blog
                  </Link>

                  <Link
                    href="/store"
                    className={`hover:text-[#0056D2] transition-colors py-1 ${
                      pathname?.startsWith('/store') ? 'text-[#0056D2] font-bold' : 'text-slate-700'
                    }`}
                  >
                    Store
                  </Link>
                </>
              ) : (
                <>
                  {exploreTrigger}
                  <Link href="/#why-us" className="hover:text-[#0056D2] transition-colors">
                    Why Us
                  </Link>
                  <Link href="/blog" className="hover:text-[#0056D2] transition-colors">
                     Our Blogs
                  </Link>

                  {/* Enquiry Link */}
                  <Link href="/#enquiry" className="hover:text-[#0056D2] transition-colors">
                    Enquiry
                  </Link>

                  {/* Store Link - Placed Last in the Navigation Menu */}
                  <Link
                    href="/store"
                    className={`hover:text-[#0056D2] transition-colors py-1 ${
                      pathname?.startsWith('/store') ? 'text-[#0056D2] font-bold' : 'text-slate-700'
                    }`}
                  >
                    Store
                  </Link>
                </>
              )}
            </nav>

            {/* Cart Icon Link - Visible only after login */}
            {!IS_INFO_ONLY_MODE && user && (
              <Link
                href="/store/cart"
                aria-label={`Shopping cart (${cartItemCount} items)`}
                className={`relative p-2 rounded-xl transition-colors ${
                  pathname === '/store/cart'
                    ? 'bg-blue-50 text-[#0056D2]'
                    : 'text-slate-600 hover:text-[#0056D2] hover:bg-slate-100'
                }`}
              >
                <ShoppingCart size={20} weight={cartItemCount > 0 ? 'fill' : 'regular'} />
                {cartItemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-[#0056D2] text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {/* Auth / Student Profile (hidden in info-only mode) */}
            {!IS_INFO_ONLY_MODE && (user ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <NotificationBell />
                {/* User logged in: Profile Dropdown as normal text */}
                <div
                  ref={userMenuRef}
                  className="relative"
                  onMouseEnter={() => setUserDropdownOpen(true)}
                  onMouseLeave={() => setUserDropdownOpen(false)}
                >
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className={`flex items-center gap-1.5 font-semibold text-xs sm:text-sm transition-colors cursor-pointer py-1 ${
                    userDropdownOpen ? 'text-[#0056D2]' : 'text-slate-700 hover:text-[#0056D2]'
                  }`}
                  aria-expanded={userDropdownOpen}
                >
                  <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden shadow-2xs">
                    {user.avatar ? (
                      <img
                        src={resolveWebsiteAssetUrl(user.avatar)}
                        alt={user.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="truncate max-w-30">
                    {user.name.split(' ')[0] || 'Profile'}
                  </span>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className={`transition-transform duration-200 ${
                      userDropdownOpen ? 'rotate-180 text-[#0056D2]' : 'text-slate-500'
                    }`}
                  />
                </button>

                {/* User Dropdown Menu */}
                <AnimatePresence>
                  {userDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-1/2 translate-x-[-20%] top-[calc(100%+8px)] w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 text-xs"
                    >
                      {/* User Info: Avatar, Name & Email */}
                      <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-slate-100 mb-1">
                        <div className="w-9 h-9 rounded-full bg-[#0056D2] text-white border border-slate-200 flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden shadow-xs">
                          {user.avatar ? (
                            <img
                              src={resolveWebsiteAssetUrl(user.avatar)}
                              alt={user.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            user.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 truncate">{user.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>

                      {/* Profile & Learning Links */}
                      <div className="space-y-0.5">
                        <Link
                          href="/my-learning"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                        >
                          <BookOpen size={16} />
                          <span>My Learning Hub</span>
                        </Link>
                        <Link
                          href="/store/orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                        >
                          <Package size={16} />
                          <span>My Store Orders</span>
                        </Link>
                        <Link
                          href="/student/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                        >
                          <User size={16} />
                          <span>Profile Settings</span>
                        </Link>
                      </div>

                      {/* Sign Out */}
                      <div className="pt-1 mt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false)
                            logout()
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 font-semibold transition-colors cursor-pointer text-left"
                        >
                          <SignOut size={16} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                </div>
              </div>
            ) : (
              /* Not logged in: Log In Button */
              <button
                type="button"
                onClick={() => openAuth('step1')}
                className="px-4 py-2 rounded-xl bg-[#0056D2] hover:bg-[#00419e] text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs"
              >
                Log In
              </button>
            ))}

            {/* Mobile Drawer Toggle */}
            <div className="flex lg:hidden items-center ml-1">
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <X size={22} /> : <List size={22} />}
              </button>
            </div>
          </div>
        </div>

        <DesktopExploreMegaMenu
          isOpen={navExploreOpen}
          onClose={() => setNavExploreOpen(false)}
          onMouseEnter={openExploreMenu}
          onMouseLeave={scheduleExploreClose}
          panelRef={explorePanelRef}
        />
      </header>

      {/* ─── Mobile Drawer ────────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-0 top-17 bg-white border-b border-slate-200 shadow-xl z-40 p-5 lg:hidden font-['Inter'] max-h-[calc(100vh-68px)] overflow-y-auto"
          >
            {/* Mobile Search */}
            <form onSubmit={handleSearchSubmit} className="relative w-full mb-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search available courses..."
                className="w-full pl-3.5 pr-10 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#0056D2] text-white flex items-center justify-center"
              >
                <MagnifyingGlass size={13} weight="bold" />
              </button>
            </form>

            <div className="space-y-1 mb-4 text-xs font-semibold text-slate-800">
              {!IS_INFO_ONLY_MODE && user ? (
                <>
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className={`font-semibold ${pathname === '/' ? 'text-[#0056D2] font-bold' : 'text-slate-800'}`}>
                      Home
                    </span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>

                  <Link
                    href="/my-learning"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#0056D2]">
                      {/* <BookOpen size={16} weight="bold" /> */}
                      <span>My learning</span>
                    </span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>

                  <MobileExploreSection onNavigate={() => setMobileOpen(false)} />

                  <Link
                    href="/blog"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span>Blog</span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>
                  <Link
                    href="/student/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <User size={16} className="text-slate-600" />
                      <span>Profile Settings</span>
                    </span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>
                  <Link
                    href="/store"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Storefront size={16} className="text-[#0056D2]" weight="bold" />
                      <span>CareerCatch Store</span>
                    </span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>
                </>
              ) : (
                <>
                  <MobileExploreSection onNavigate={() => setMobileOpen(false)} />
                  <Link
                    href="/#why-us"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span>Why Learn With Us</span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>
                  <Link
                    href="/blog"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span>Engineering Blog &amp; Guides</span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>

                  {/* Enquiry Link in Mobile Drawer */}
                  <Link
                    href="/#enquiry"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-blue-50 text-[#0056D2] font-bold transition-colors mt-2"
                  >
                    <span className="flex items-center gap-1.5">
                      <ChatCircleDots size={16} weight="bold" />
                      <span>Course Enquiry &amp; Admissions</span>
                    </span>
                    <ArrowRight size={13} />
                  </Link>

                  {/* Store Link - Last in Mobile Drawer */}
                  <Link
                    href="/store"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Storefront size={16} className="text-[#0056D2]" weight="bold" />
                      <span>CareerCatch Store</span>
                    </span>
                    <ArrowRight size={13} className="text-slate-400" />
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Auth Bottom Section */}
            {!IS_INFO_ONLY_MODE && (
            <div className="pt-3 border-t border-slate-100">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 px-2 py-1 text-xs">
                    <div className="w-9 h-9 rounded-full bg-[#0056D2] text-white border border-slate-200 flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden shadow-xs">
                      {user.avatar ? (
                        <img
                          src={resolveWebsiteAssetUrl(user.avatar)}
                          alt={user.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      logout()
                    }}
                    className="w-full py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <SignOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuth('step1')}
                  className="w-full py-2.5 rounded-xl bg-[#0056D2] text-white text-xs font-bold shadow-xs flex items-center justify-center"
                >
                  Log In
                </button>
              )}
            </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal 2-Step & OTP Auth Modal */}
      {!IS_INFO_ONLY_MODE && (
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialMode={authMode}
        />
      )}
    </>
  )
}
