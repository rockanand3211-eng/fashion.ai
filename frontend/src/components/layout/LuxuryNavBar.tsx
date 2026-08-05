import { useState, useEffect, useRef } from 'react'
import { Heart } from 'lucide-react'
import type { AppView } from '../../types'

const NAV_LINKS: {
  id: AppView
  label: string
  badge?: number
  icon?: 'heart'
}[] = [
  { id: 'shop', label: 'Shop' },
  { id: 'my-closet', label: 'My Closet' },
  { id: 'notification', label: 'Notification', badge: 1 },
  { id: 'wishlist', label: 'Wishlist', icon: 'heart' },
]

interface LuxuryNavBarProps {
  activeView: AppView
  onNavigate: (view: AppView) => void
  shoppingBagCount?: number
  onBagClick?: () => void
}

export function LuxuryNavBar({ activeView, onNavigate, shoppingBagCount = 0, onBagClick }: LuxuryNavBarProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showPersonaModal, setShowPersonaModal] = useState(false);
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Always show header near the top of the page
      if (currentScrollY < 50) {
        setVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      // If dropdown or modal is open, keep it visible
      if (isProfileOpen || showPersonaModal) {
        setVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      if (currentScrollY < lastScrollY.current) {
        // Scrolling up -> show instantly!
        setVisible(true);
        lastScrollY.current = currentScrollY;
      } else {
        // Scrolling down -> hide after 15px threshold
        if (currentScrollY - lastScrollY.current > 15) {
          setVisible(false);
          lastScrollY.current = currentScrollY;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isProfileOpen, showPersonaModal]);

  // Mock user information for localized rendering
  const userProfile = {
    name: "Anand Raj",
    email: "anand.raj@nimsuniversity.org",
    tokens: "450 Kash Tokens",
    sizePreference: "M / 32"
  };

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 px-4 pt-3 sm:px-6 transition-all duration-300 ease-in-out transform ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-5xl items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/75 px-8 shadow-sm backdrop-blur-md">
        {/* High-Contrast Premium Klosetly Branding Container */}
        <div 
          className="flex items-center gap-3 cursor-pointer select-none group transition-transform duration-200 active:scale-98"
          onClick={() => window.location.href = '/'}
        >
          {/* Explicitly Scaled Brand App Icon Box */}
          <div className="relative h-10 w-10 overflow-hidden rounded-xl shadow-md border border-emerald-800/10 transition-all group-hover:shadow-lg">
            <img 
              src="/brandLogo.jpeg" 
              alt="Klosetly Icon" 
              className="h-full w-full object-cover scale-[1.1]" 
              /* scale-1.1 zooms slightly to crop out any extreme outer margin bleed */
            />
          </div>
          
          {/* High-End Clean Typographic Text Tracking */}
          <span className="text-2xl font-bold tracking-tight text-slate-900 font-serif antialiased transition-colors group-hover:text-emerald-950">
            Klosetly<span className="text-emerald-700 font-sans">.</span>
          </span>
        </div>

        <nav
          className="hidden items-center gap-4 lg:flex xl:gap-6"
          aria-label="Main navigation"
        >
          {NAV_LINKS.map(({ id, label, badge, icon }) => {
            const isActive = activeView === id
            return (
              <button
                key={id}
                id={`nav-${id}-button`}
                type="button"
                onClick={() => onNavigate(id)}
                className={`relative inline-flex items-center gap-1 font-sans text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#2C4A3F] underline decoration-[#2C4A3F] decoration-2 underline-offset-4'
                    : 'text-[#64748B] hover:text-[#2C4A3F]'
                }`}
              >
                {icon === 'heart' && (
                  <Heart className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                )}
                <span className="relative">
                  {label}
                  {badge !== undefined && (
                    <span
                      className="absolute -right-4 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white"
                      aria-label={`${badge} unread`}
                    >
                      {badge}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          {/* Shopping Bag Icon Component */}
          <button 
            id="nav-bag-button"
            onClick={() => onBagClick ? onBagClick() : onNavigate('cart')}
            className="relative p-2.5 text-slate-700 hover:text-emerald-950 hover:bg-slate-100 rounded-full transition-all duration-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            {shoppingBagCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-black text-white text-xs w-5 h-5 font-bold rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                {shoppingBagCount}
              </span>
            )}
          </button>

          {/* User Profile Dropdown Button */}
          <div className="relative">
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-1 bg-[#1E3A2B] text-white font-bold h-10 w-10 rounded-full justify-center active:scale-95 transition-transform text-xs"
            >
              {userProfile ? `${userProfile.name.split(' ')[0][0]}${userProfile.name.split(' ')[1][0]}` : 'AR'}
            </button>
            
            {isProfileOpen && (
              <>
                {/* Fullscreen transparent click-away guard to close dropdown automatically */}
                <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                
                {/* Main Dropdown Container Box */}
                <div className="absolute right-0 mt-3 w-72 bg-white/90 backdrop-blur-xl border border-white/50 rounded-2xl shadow-2xl p-4 z-50 animate-fadeIn transform origin-top-right">
                  
                  {/* A. User Quick Bio Info */}
                  <div className="pb-3 border-b border-slate-100 flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-[#1E3A2B] text-white text-sm font-bold flex items-center justify-center shadow-md">
                      AR
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-800 truncate">{userProfile.name}</h4>
                      <p className="text-xs text-slate-400 truncate font-medium">{userProfile.email}</p>
                    </div>
                  </div>

                  {/* B. App Core Loyalty Badges */}
                  <div className="my-3 p-2.5 bg-emerald-50/70 border border-emerald-600/10 rounded-xl flex items-center justify-between text-xs font-semibold text-emerald-950">
                    <span className="flex items-center gap-1.5">
                      🪙 {userProfile.tokens}
                    </span>
                    <span className="bg-emerald-800 text-white px-2 py-0.5 rounded-md text-[10px]">
                      VIP Fit
                    </span>
                  </div>

                  {/* C. Premium Navigation Action Grid Loops */}
                  <div className="space-y-1">
                    
                    {/* 1. Klosetly Tokens (Top) */}
                    <button 
                      onClick={() => { alert(`Klosetly Tokens Balance: ${userProfile.tokens}`); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>🪙</span>
                      <span className="flex-1">Klosetly Tokens</span>
                      <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-md font-bold">450</span>
                    </button>

                    {/* 2. Your AI Persona Dashboard (New injected item) */}
                    <button 
                      onClick={() => { setShowPersonaModal(true); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[#264338] bg-[#264338]/5 hover:bg-[#264338]/10 rounded-xl transition-all font-semibold text-left"
                    >
                      <span>✨</span>
                      <span>Your AI Persona Dashboard</span>
                    </button>

                    {/* 3. Invite Friends */}
                    <button 
                      onClick={() => { alert("Inviting friends to Klosetly..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>👥</span>
                      <span>Invite Friends</span>
                    </button>

                    {/* 4. Account */}
                    <button 
                      onClick={() => { alert("Opening Account Settings..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>👤</span>
                      <span>Account</span>
                    </button>

                    {/* 5. Settings */}
                    <button 
                      onClick={() => { alert("Opening App Settings..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>⚙️</span>
                      <span>Settings</span>
                    </button>

                    {/* 6. Help Center */}
                    <button 
                      onClick={() => { alert("Opening Help Center..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>❓</span>
                      <span>Help Center</span>
                    </button>

                    {/* 7. Go to Accessories */}
                    <button 
                      onClick={() => { alert("Opening AI Smart Accessories Store..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>🕶️</span>
                      <span className="flex-1">Go to Accessories</span>
                      <span className="text-[10px] bg-black text-white px-1.5 py-0.5 rounded-full uppercase scale-90">New</span>
                    </button>

                    {/* 8. My Digital Wardrobe */}
                    <button 
                      onClick={() => { alert("Redirecting to your Digital Wardrobe Analytics..."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>🧥</span>
                      <span>My Digital Wardrobe</span>
                    </button>

                    {/* 9. Saved Coupons */}
                    <button 
                      onClick={() => { alert("Active Available Coupons: Try using code 'KLOS96' to unlock flat savings!"); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>🎟️</span>
                      <span className="flex-1">Saved Coupons</span>
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    </button>

                    {/* 10. Body Silhouette & Sizes */}
                    <button 
                      onClick={() => { alert(`Current Size Preference Profile: ${userProfile.sizePreference}`); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-medium text-left"
                    >
                      <span>📐</span>
                      <span>Body Silhouette & Sizes</span>
                    </button>

                  </div>

                  {/* D. Bottom Sign Out Action */}
                  <div className="mt-3 pt-2 border-t border-slate-100">
                    <button 
                      onClick={() => { alert("Logging account out gracefully."); setIsProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-xl transition-all font-semibold text-left"
                    >
                      <span>🚪</span>
                      <span>Logout</span>
                    </button>
                  </div>

                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <nav
        className="mx-auto mt-2 flex max-w-5xl items-center justify-center gap-3 overflow-x-auto rounded-xl border border-white/50 bg-white/70 px-3 py-2 backdrop-blur-md lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_LINKS.map(({ id, label, badge }) => {
          const isActive = activeView === id
          return (
            <button
              key={id}
              id={`mobile-nav-${id}-button`}
              type="button"
              onClick={() => onNavigate(id)}
              className={`shrink-0 font-sans text-xs font-medium ${
                isActive
                  ? 'text-[#2C4A3F] underline decoration-2 underline-offset-4'
                  : 'text-[#64748B]'
              }`}
            >
              {label}
              {badge !== undefined && (
                <span className="ml-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-semibold text-white">
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {showPersonaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 animate-fadeIn p-4">
          <div className="bg-[#1e2522] text-white p-8 rounded-2xl max-w-4xl w-full border border-white/10 shadow-2xl relative">
            {/* Close Button */}
            <button 
              onClick={() => setShowPersonaModal(false)}
              className="absolute top-4 right-4 text-white/60 hover:text-white text-xl font-bold bg-white/5 hover:bg-white/10 h-8 w-8 rounded-full flex items-center justify-center transition-all"
            >
              &times;
            </button>

            {/* Header */}
            <h2 className="text-2xl font-serif font-bold text-center mb-8 tracking-wide border-b border-white/10 pb-4">
              ✨ Your AI Style Persona Dashboard
            </h2>

            {/* 3-Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Column 1: Body Shape Profile */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col items-center text-center justify-between">
                <h3 className="text-md font-sans font-bold text-emerald-400 uppercase tracking-wider mb-4">Body Shape Profile</h3>
                <div className="h-32 w-32 rounded-full bg-[#264338]/50 border border-emerald-500/20 flex items-center justify-center mb-4 relative overflow-hidden">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-20 h-20 text-emerald-300 opacity-80">
                    <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-sm font-semibold tracking-wide bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/30">
                  Rectangle (Lean)
                </span>
              </div>

              {/* Column 2: Skin Palette Matrix */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col items-center justify-between">
                <h3 className="text-md font-sans font-bold text-emerald-400 uppercase tracking-wider mb-4">Skin Palette Matrix</h3>
                <div className="grid grid-cols-5 gap-2 w-full mb-4">
                  {[
                    { hex: "#F5F2EB", name: "Cream" },
                    { hex: "#556B2F", name: "Olive" },
                    { hex: "#483C32", name: "Rich Taupe" },
                    { hex: "#000080", name: "Navy" },
                    { hex: "#E6D7C3", name: "Beige" }
                  ].map((color, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <div 
                        className="h-10 w-full rounded-md border border-white/20 shadow-inner" 
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      />
                      <span className="text-[9px] text-white/60 truncate max-w-full font-mono">{color.hex}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-white/60 text-center font-sans">
                  Colors selected to complement warm/neutral undertones.
                </p>
              </div>

              {/* Column 3: Outfit Taste Analysis */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col items-center justify-between">
                <h3 className="text-md font-sans font-bold text-emerald-400 uppercase tracking-wider mb-4">Outfit Taste Analysis</h3>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {[
                    "Old Money Aesthetic",
                    "Minimalist Luxury",
                    "Tailored Classic",
                    "Quiet Luxury",
                    "Sartorial Premium"
                  ].map((tag, idx) => (
                    <span 
                      key={idx} 
                      className="text-xs bg-white/5 border border-white/10 hover:border-emerald-500/40 text-white/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-default"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-white/60 text-center font-sans">
                  Taste profile determined from circular marketplace preferences.
                </p>
              </div>

            </div>
          </div>
        </div>
      )}
    </header>
  )
}
