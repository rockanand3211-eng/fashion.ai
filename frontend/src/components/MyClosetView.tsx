import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { ClosetSubheaderSwitch, type ClosetViewMode } from './ClosetSubheaderSwitch'
import { UploadSection } from './UploadSection'
import { AiStylistModal } from './AiStylistModal'
import { mapClothingItemToClosetCard, uploadClothingItem } from '../api/clothing'
import type { ClosetCardItem, CollectionGender, Outfit, ProductCategory } from '../types'

const TOAST_AUTO_DISMISS_MS = 4000

export const initialClosetItems = [
  // === 4 PAIRS OF JEANS ===
  { id: 'j1', title: "Classic Indigo Denim", category: "Jeans", description: "Premium raw denim with custom tapered fit silhouette.", price: "₹1,299", img: "https://images.unsplash.com/photo-1542272604-787c3835535d?q=80&w=600&auto=format&fit=crop", utilizationScore: 85, daysIdle: "5 Days Unworn" },
  { id: 'j2', title: "Vintage Light Wash Jeans", category: "Jeans", description: "Relaxed fit retro wash denim with distressed detailing.", price: "₹999", img: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&auto=format&fit=crop", utilizationScore: 40, daysIdle: "18 Days Unworn" },
  { id: 'j3', title: "Charcoal Slim-Fit Denim", category: "Jeans", description: "Urban contemporary dark grey stretchable denim jeans.", price: "₹1,399", img: "https://images.unsplash.com/photo-1604176354204-9268737828e4?q=80&w=600&auto=format&fit=crop", utilizationScore: 90, daysIdle: "2 Days Unworn" },
  { id: 'j4', title: "Off-White Cargo Utility Denim", category: "Jeans", description: "Streetwear aesthetic multi-pocket relaxed fit denim.", price: "₹899", img: "https://images.unsplash.com/photo-1582562124811-c09040d0a901?q=80&w=600&auto=format&fit=crop", utilizationScore: 15, daysIdle: "45 Days Unworn" },

  // === 3 SHIRTS ===
  { id: 's1', title: "Essential Oxford White Tee", category: "Shirts", description: "Heavyweight combed cotton minimal silhouette staple.", price: "₹599", img: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop", utilizationScore: 95, daysIdle: "1 Day Unworn" },
  { id: 's2', title: "Tan Striped Button-Up", category: "Shirts", description: "Breathable linen retro striped summer resort shirt.", price: "₹799", img: "https://images.unsplash.com/photo-1596755094514-f87e34086b2c?q=80&w=600&auto=format&fit=crop", utilizationScore: 30, daysIdle: "30 Days Unworn" },
  { id: 's3', title: "Premium Sage Over-Shirt", category: "Shirts", description: "Military aesthetic lightweight utility canvas overshirt.", price: "₹899", img: "https://images.unsplash.com/photo-1617137968427-85924c800a22?q=80&w=600&auto=format&fit=crop", utilizationScore: 50, daysIdle: "14 Days Unworn" },

  // === 2 PAIRS OF SHOES ===
  { id: 'sh1', title: "Minimalist White Sneakers", category: "Shoes", description: "Full-grain clean leather lifestyle sneakers with orthotic sole.", price: "₹1,299", img: "https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop", utilizationScore: 75, daysIdle: "4 Days Unworn" },
  { id: 'sh2', title: "Classic Tan Suede Loafers", category: "Shoes", description: "Quiet luxury casual slip-on premium Italian suede loafers.", price: "₹1,899", img: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?q=80&w=600&auto=format&fit=crop", utilizationScore: 20, daysIdle: "28 Days Unworn" },

  // === 3 PREMIUM ACCESSORIES ===
  { id: 'a1', title: "Urban Aviator Sunglasses", category: "Accessories", description: "Metallic silver frame polarized dark lenses for outfit mapping.", price: "₹699", img: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=600&auto=format&fit=crop", utilizationScore: 65, daysIdle: "6 Days Unworn" },
  { id: 'a2', title: "Minimalist Silver Chronograph Watch", category: "Accessories", description: "Stainless steel sleek mesh strap aesthetic watch framework.", price: "₹1,199", img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop", utilizationScore: 80, daysIdle: "3 Days Unworn" },
  { id: 'a3', title: "Premium Tan Leather Belt", category: "Accessories", description: "Handcrafted vegetable-tanned solid brass buckle alignment leather.", price: "₹499", img: "https://images.unsplash.com/photo-1624222247344-550fb8ecf78d?q=80&w=600&auto=format&fit=crop", utilizationScore: 45, daysIdle: "12 Days Unworn" }
];

interface MyClosetViewProps {
  onUploadPreprocessComplete: () => void
  onClosetItemAdded: (item: ClosetCardItem) => void
  closetItems: any[]
  handleThriftItAction: (item: any) => void
  thriftBagCount: number
  isProfileComplete: boolean
  isAnalyzing: boolean
  isProfileFormOpen: boolean
  onCompleteProfile: () => void
  collection: CollectionGender
  onCollectionChange: (gender: CollectionGender) => void
  category: ProductCategory
  onCategoryChange: (category: ProductCategory) => void
  onAddToBag: (outfit: Outfit) => void
}

export function MyClosetView({
  onUploadPreprocessComplete,
  onClosetItemAdded,
  closetItems,
  handleThriftItAction,
  thriftBagCount,
  isProfileComplete,
  isAnalyzing,
  isProfileFormOpen,
  onCompleteProfile,
  collection,
  onCollectionChange,
  category,
  onCategoryChange,
  onAddToBag,
}: MyClosetViewProps) {
  const [mode, setMode] = useState<ClosetViewMode>('browse')
  const [isAiStylistOpen, setIsAiStylistOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadToast, setUploadToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (!uploadToast) return
    const id = window.setTimeout(() => setUploadToast(null), TOAST_AUTO_DISMISS_MS)
    return () => window.clearTimeout(id)
  }, [uploadToast])

  // Sends the client-compressed file to the backend, adds the resulting
  // ClothingItem to the wardrobe grid, and surfaces the AI Stylist modal so
  // an upload's analysis result (loader -> unlocked WardrobeView) is
  // visible, whether the upload came from this page's own "Upload Your Own
  // Items" tab or from inside the modal itself.
  const handleUploadComplete = async (file?: File) => {
    if (!file) return

    setIsUploading(true)
    setUploadToast(null)
    try {
      const item = await uploadClothingItem(file)
      onClosetItemAdded(mapClothingItemToClosetCard(item))
      setUploadToast({ type: 'success', message: `"${item.name}" was added to your closet.` })
      setMode('browse')
      onUploadPreprocessComplete()
      setIsAiStylistOpen(true)
    } catch (err) {
      setUploadToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Upload failed — please try again.',
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleNavigate = (path: string) => {
    window.history.pushState({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  return (
    <div className="min-h-screen bg-slate-50/30 pt-[92px] pb-12 px-4 md:px-8">
      {/* Main Closet Content */}
      <div className="mx-auto w-full max-w-6xl">
        
        {/* Zero-Gap Docked Sub-Header Metrics Panel Layout */}
        <div className="w-full max-w-4xl mx-auto mt-0 mb-10 bg-white/90 backdrop-blur-md border-x border-b border-slate-200/60 rounded-b-2xl rounded-t-none p-4 shadow-sm flex flex-col md:flex-row justify-around items-center gap-4 transition-all">
          {/* Rounded corners are removed from top (rounded-t-none) and kept only at the bottom (rounded-b-2xl) to fuse smoothly */}
          
          {/* Wallet Pill */}
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl cursor-pointer" onClick={() => handleNavigate('/wallet')}>
            <span className="text-lg">💳</span>
            <div className="text-left">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">K$ Wallet</p>
              <p className="text-xs font-bold text-slate-800">₹1,200</p>
            </div>
          </div>

          <div className="hidden md:block h-6 w-[1px] bg-slate-200/80" />

          {/* Thrift Bag Pill */}
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl cursor-pointer" onClick={() => handleNavigate('/thriftbag')}>
            <span className="text-lg">🛍️</span>
            <div className="text-left">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Thrift Bag</p>
              <p className="text-xs font-bold text-slate-800">{thriftBagCount} Active Items</p>
            </div>
          </div>

          <div className="hidden md:block h-6 w-[1px] bg-slate-200/80" />

          {/* Style Tier Pill */}
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl cursor-pointer" onClick={() => handleNavigate('/rewards')}>
            <span className="text-lg">⚡</span>
            <div className="text-left">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Style Tier</p>
              <p className="text-xs font-bold text-slate-800">450 XP</p>
            </div>
          </div>

        </div>

        {/* Section Header Layout Adjustments */}
        <div className="text-center mt-20 mb-8">
          <h2 className="text-4xl font-bold text-slate-800 font-serif">My Closet</h2>
          <p className="text-sm text-slate-400 mt-2">Your curated outfit sets — offload pieces you no longer wear via thriftIt.</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <ClosetSubheaderSwitch mode={mode} onChange={setMode} />
            <button
              type="button"
              onClick={() => setIsAiStylistOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#2C4A3F] px-5 py-2.5 font-sans text-sm font-medium text-white shadow-sm transition-all hover:bg-[#234233]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden />
              AI Stylist
            </button>
          </div>
        </div>

        {mode === 'browse' ? (
          closetItems.length === 0 ? (
            <div className="text-center py-12 bg-white/50 backdrop-blur-md border border-slate-200/60 rounded-2xl p-8 shadow-sm max-w-lg mx-auto">
              <span className="text-4xl">🎉</span>
              <h3 className="text-lg font-bold text-slate-800 mt-4">All Items Thrifted!</h3>
              <p className="text-sm text-slate-500 mt-2">You have successfully offloaded all your idle closet items into the circular economy.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4 max-w-7xl mx-auto mt-10">
              {closetItems.map((item) => (
                <div key={item.id} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
                  <div>
                    {/* Aspect Container with strict cover clipping physics */}
                    <div className="w-full h-72 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 relative">
                      <img 
                        src={item.img} 
                        alt={item.title} 
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        onError={(e) => { (e.target as any).src = "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?q=80&w=600&auto=format&fit=crop"; }} // Universal backup apparel render fallback
                      />
                      <span className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider uppercase">
                        {item.category}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-slate-800 mt-4 tracking-tight">{item.title}</h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-medium line-clamp-2">{item.description}</p>
                    
                    <div className="mt-4">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Thrifting Value</span>
                      <span className="text-lg font-extrabold text-slate-900">{item.price}</span>
                    </div>
                  </div>

                  {/* Controller Actions Row */}
                  <div className="flex items-center justify-between mt-5 pt-3 border-t border-slate-100/60">
                    <button 
                      onClick={() => handleThriftItAction(item)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-800 text-emerald-800 hover:text-white rounded-xl text-xs font-bold transition-all active:scale-95 group"
                    >
                      <span>♻️</span>
                      <span>thriftit</span>
                    </button>

                    {/* Dynamic Utilization Scoring Module */}
                    <div className="text-right min-w-[120px]">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Utilization Score</span>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.utilizationScore > 70 ? 'bg-emerald-500' : item.utilizationScore > 35 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${item.utilizationScore}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold mt-1 block">{item.daysIdle}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div role="tabpanel" aria-label="Upload your own items">
            <UploadSection
              variant="luxury"
              onPreprocessComplete={handleUploadComplete}
              disabled={isUploading}
            />
            {isUploading && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 text-center text-xs font-semibold uppercase tracking-widest text-[#2C4A3F]/70"
              >
                Uploading &amp; categorizing your item...
              </p>
            )}
          </div>
        )}
      </div>

      {uploadToast && (
        <div
          role="status"
          aria-live="assertive"
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold shadow-lg ${
            uploadToast.type === 'success'
              ? 'bg-[#234233] text-white'
              : 'bg-red-600 text-white'
          }`}
        >
          {uploadToast.message}
        </div>
      )}

      <AiStylistModal
        isOpen={isAiStylistOpen}
        onClose={() => setIsAiStylistOpen(false)}
        isProfileComplete={isProfileComplete}
        isAnalyzing={isAnalyzing}
        isProfileFormOpen={isProfileFormOpen}
        onCompleteProfile={onCompleteProfile}
        onUploadPreprocessComplete={handleUploadComplete}
        collection={collection}
        onCollectionChange={onCollectionChange}
        category={category}
        onCategoryChange={onCategoryChange}
        onAddToBag={onAddToBag}
      />
    </div>
  )
}
