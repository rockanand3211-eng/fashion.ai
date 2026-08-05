import { useCallback, useEffect, useState } from 'react'
import { HomeHeroView } from './components/HomeHeroView'
import { MyClosetView, initialClosetItems } from './components/MyClosetView'
import { ProfileForm } from './components/ProfileForm'
import { ProductActionDrawer } from './components/ProductActionDrawer'
import { ShopView } from './components/ShopView'
import { StyleLoader } from './components/StyleLoader'
import { ClosetBackdrop } from './components/layout/ClosetBackdrop'
import { LuxuryNavBar } from './components/layout/LuxuryNavBar'
import { WalletView } from './components/WalletView'
import { ThriftBagView } from './components/ThriftBagView'
import { RewardsView } from './components/RewardsView'
import { WishlistView } from './components/WishlistView'
import { CartView } from './components/CartView'
import type {
  AppView,
  ClosetCardItem,
  CollectionGender,
  Outfit,
  ProductCategory,
  StyleProfile,
} from './types'

const ANALYSIS_DURATION_MS = 4000

function App() {
  const [view, setView] = useState<AppView>('home')
  const [collection, setCollection] = useState<CollectionGender>('men')
  const [category, setCategory] = useState<ProductCategory>('all')
  const [, setStyleProfile] = useState<StyleProfile | null>(null)
  const [isProfileComplete, setIsProfileComplete] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isProfileFormOpen, setIsProfileFormOpen] = useState(false)
  const [drawerOutfit, setDrawerOutfit] = useState<Outfit | null>(null)
  const [cart, setCart] = useState<any[]>([])
  const [wishlist, setWishlist] = useState<any[]>([])
  const [isBagOpen, setIsBagOpen] = useState(false)
  const [couponCode, setCouponCode] = useState("")
  const [appliedDiscount, setAppliedDiscount] = useState(0)
  const [isAnalyzed, setIsAnalyzed] = useState(false)
  const [aiOutfit, setAiOutfit] = useState<any>(null)
  const [silhouetteUrl, setSilhouetteUrl] = useState<string>('')

  const [closetItems, setClosetItems] = useState<any[]>(initialClosetItems);
  const [thriftBag, setThriftBag] = useState<any[]>([]);

  const handleThriftItAction = (itemToThrift: any) => {
    setThriftBag((prevBag) => {
      const itemExists = prevBag.find(item => item.id === itemToThrift.id);
      if (itemExists) return prevBag;
      return [...prevBag, { ...itemToThrift, quantity: 1 }];
    });

    setClosetItems((prevItems) => prevItems.filter(item => item.id !== itemToThrift.id));

    alert(`"${itemToThrift.title}" has been successfully transferred to your Thrift Bag for offloading!`);
  };

  const handleClosetItemAdded = useCallback((item: ClosetCardItem) => {
    setClosetItems((prevItems) => [item, ...prevItems]);
  }, []);

  const addToBag = (product: any) => {
    setCart((prevCart) => {
      const exists = prevCart.find(item => item.id === product.id);
      if (exists) {
        return prevCart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  const toggleWishlist = (item: any) => {
    setWishlist((prevWishlist) => {
      const exists = prevWishlist.some(w => w.id === item.id);
      if (exists) {
        return prevWishlist.filter(w => w.id !== item.id);
      }
      return [...prevWishlist, item];
    });
  };

  const updateQuantity = (id: any, delta: number) => {
    setCart(prevCart => prevCart.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const handleRemoveItem = (id: any) => {
    setCart(prevCart => prevCart.filter(item => item.id !== id));
  };

  // Handle calculations with multi-item quantities and active coupons
  const calculateSubtotal = () => {
    return cart.reduce((total, item) => {
      const priceNum = parseInt(item.price.replace(/[^\d]/g, ""), 10) || 0;
      return total + (priceNum * item.quantity);
    }, 0);
  };

  const applyCoupon = () => {
    if (couponCode.toUpperCase() === 'KLOS96') {
      setAppliedDiscount(500); // flat ₹500 discount for the demo representation
      alert("Coupon 'KLOS96' Applied Successfully! ₹500 Discount Saved.");
    } else {
      alert("Invalid Coupon Code.");
    }
  };

  const navigateTo = (nextView: AppView, path: string) => {
    window.history.pushState({}, '', path)
    setView(nextView)
  }

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname
      if (path === '/wallet') {
        setView('wallet')
      } else if (path === '/thriftbag') {
        setView('thriftbag')
      } else if (path === '/rewards') {
        setView('rewards')
      } else if (path === '/my-closet') {
        setView('my-closet')
      } else if (path === '/shop') {
        setView('shop')
      } else if (path === '/') {
        setView('home')
      } else {
        // Simple fallback
        setView('home')
      }
    }

    window.addEventListener('popstate', handlePopState)
    handlePopState()

    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleOpenOutfitDrawer = (outfit: Outfit) => setDrawerOutfit(outfit)
  const closeProductDrawer = () => setDrawerOutfit(null)

  const handleUploadPreprocessComplete = useCallback(() => {
    setIsAnalyzing(true)
  }, [])

  const showPageBackdrop =
    view === 'shop' ||
    view === 'my-closet' ||
    view === 'wallet' ||
    view === 'thriftbag' ||
    view === 'rewards'

  useEffect(() => {
    if (!isAnalyzing) return

    const id = window.setTimeout(() => {
      setIsAnalyzing(false)
      setIsProfileComplete(true)
    }, ANALYSIS_DURATION_MS)

    return () => window.clearTimeout(id)
  }, [isAnalyzing])

  const handleProfileSubmit = (profile: StyleProfile) => {
    setStyleProfile(profile)
    setIsProfileFormOpen(false)
    setIsAnalyzing(true)
  }

  const renderView = () => {
    switch (view) {
      case 'home':
        return (
          <HomeHeroView
            onExploreCollection={() => navigateTo('shop', '/shop')}
            onViewTrends={() => navigateTo('shop', '/shop')}
            onThriftSelling={() => navigateTo('my-closet', '/my-closet')}
            onAnalyzeExplore={(data) => {
              if (data.success) {
                setAiOutfit(data.recommendations);
                setSilhouetteUrl(data.silhouette_url);
                setIsAnalyzed(true);
                setView('shop');
              }
            }}
          />
        )
      case 'shop':
        return (
          <ShopView 
            onAddToBag={addToBag} 
            isAnalyzed={isAnalyzed} 
            aiOutfit={aiOutfit} 
            silhouetteUrl={silhouetteUrl} 
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
          />
        )
      case 'my-closet':
        return (
          <MyClosetView
            onUploadPreprocessComplete={handleUploadPreprocessComplete}
            onClosetItemAdded={handleClosetItemAdded}
            closetItems={closetItems}
            handleThriftItAction={handleThriftItAction}
            thriftBagCount={thriftBag.length}
            isProfileComplete={isProfileComplete}
            isAnalyzing={isAnalyzing}
            isProfileFormOpen={isProfileFormOpen}
            onCompleteProfile={() => setIsProfileFormOpen(true)}
            collection={collection}
            onCollectionChange={setCollection}
            category={category}
            onCategoryChange={setCategory}
            onAddToBag={handleOpenOutfitDrawer}
          />
        )
      case 'wallet':
        return (
          <WalletView
            onBackToCloset={() => navigateTo('my-closet', '/my-closet')}
          />
        )
      case 'thriftbag':
        return (
          <ThriftBagView
            onBackToCloset={() => navigateTo('my-closet', '/my-closet')}
            thriftBag={thriftBag}
            setThriftBag={setThriftBag}
          />
        )
      case 'rewards':
        return (
          <RewardsView
            onBackToCloset={() => navigateTo('my-closet', '/my-closet')}
          />
        )
      case 'wishlist':
        if (!wishlist) {
          return (
            <div className="mx-auto max-w-lg px-4 py-24 text-center">
              <h1 className="font-serif text-3xl text-[#2C4A3F]">Wishlist</h1>
              <p className="mt-3 font-sans text-sm text-[#64748B]">
                Saved pieces will appear here.
              </p>
            </div>
          )
        }
        return (
          <WishlistView
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            addToBag={addToBag}
          />
        )
      case 'cart':
        if (!cart) {
          return (
            <div className="mx-auto max-w-lg px-4 py-24 text-center">
              <h1 className="font-serif text-3xl text-[#2C4A3F]">Shopping Bag</h1>
              <p className="mt-3 font-sans text-sm text-[#64748B]">
                Loading your bag...
              </p>
            </div>
          )
        }
        return (
          <CartView
            cart={cart}
            updateQuantity={updateQuantity}
            handleRemoveItem={handleRemoveItem}
            couponCode={couponCode}
            setCouponCode={setCouponCode}
            appliedDiscount={appliedDiscount}
            applyCoupon={applyCoupon}
            calculateSubtotal={calculateSubtotal}
          />
        )
      case 'notification':
        return (
          <div className="mx-auto max-w-lg px-4 py-24 text-center">
            <h1 className="font-serif text-3xl text-[#2C4A3F]">Notifications</h1>
            <p className="mt-3 font-sans text-sm text-[#64748B]">
              You have 1 new style update waiting.
            </p>
          </div>
        )
      default:
        return null
    }
  }

  if (!view) {
    setView('shop')
  }

  return (
    <div className="relative min-h-screen bg-[#F5F7F6]">
      {showPageBackdrop && <ClosetBackdrop />}

      <div
        className={`relative z-10 min-h-screen ${
          showPageBackdrop ? 'closet-glass-layer' : ''
        }`}
      >
        <LuxuryNavBar
          shoppingBagCount={cart?.length || 0}
          onBagClick={() => setIsBagOpen(true)}
          activeView={
            view === 'wallet' || view === 'thriftbag' || view === 'rewards'
              ? 'my-closet'
              : view
          }
          onNavigate={(nextView) => {
            const pathMap: Record<AppView, string> = {
              home: '/',
              shop: '/shop',
              'my-closet': '/my-closet',
              notification: '/notification',
              wishlist: '/wishlist',
              wallet: '/wallet',
              thriftbag: '/thriftbag',
              rewards: '/rewards',
              cart: '/cart',
            }
            navigateTo(nextView, pathMap[nextView] || '/')
          }}
        />

        <main className="min-h-screen pt-24 lg:pt-20">{renderView()}</main>
      </div>

      {isAnalyzing && (
        <div
          key="style-analyzing"
          className="fixed inset-0 z-[55] flex items-center justify-center bg-[#2C4A3F]/75 backdrop-blur-xl app-overlay-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Analyzing your style profile"
        >
          <div className="relative app-content-enter">
            <StyleLoader />
          </div>
        </div>
      )}

      <ProfileForm
        isOpen={isProfileFormOpen}
        onClose={() => setIsProfileFormOpen(false)}
        onSubmit={handleProfileSubmit}
      />

      <ProductActionDrawer
        isOpen={drawerOutfit !== null}
        outfit={drawerOutfit}
        onClose={closeProductDrawer}
      />

      {/* Slide-over Bag Panel Overlay Container */}
      <div className={`fixed inset-0 z-50 overflow-hidden transition-all duration-500 ease-in-out ${isBagOpen ? "pointer-events-auto" : "pointer-events-none"}`}>
        {/* Translucent Backdrop Blur Shadow */}
        <div 
          className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-500 ${isBagOpen ? "opacity-100" : "opacity-0"}`} 
          onClick={() => setIsBagOpen(false)} 
        />

        {/* Drawer Body Panel */}
        <div className={`absolute inset-y-0 right-0 max-w-md w-full bg-white/90 backdrop-blur-xl shadow-2xl border-l border-white/40 flex flex-col justify-between transform transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isBagOpen ? "translate-x-0" : "translate-x-full"}`}>
          
          {/* Drawer Header Section */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <span>Shopping Bag</span>
              <span className="text-sm bg-black text-white px-2.5 py-0.5 rounded-full font-medium">{cart.reduce((sum, i) => sum + i.quantity, 0)}</span>
            </h3>
            <button onClick={() => setIsBagOpen(false)} className="p-2 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-100 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Drawer Dynamic Scrollable Body Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 opacity-60">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <p className="text-slate-500 font-medium">Your digital bag is empty.</p>
              </div>
            ) : (
              cart.map((item, index) => (
                <div key={item.id || index} className="flex items-center gap-4 bg-white p-3 border border-slate-100 rounded-2xl shadow-sm relative animate-fadeIn">
                  <img src={item.img} alt={item.title} className="w-20 h-24 object-cover rounded-xl" />
                  
                  <div className="flex-1 min-w-0 pr-6">
                    <h4 className="text-sm font-semibold text-slate-800 truncate">{item.title}</h4>
                    <p className="text-xs text-slate-400 font-medium">{item.theme}</p>
                    <p className="text-base font-bold text-slate-800 mt-1">{item.price}</p>
                    
                    {/* Dynamic Quantity Controller Buttons Placement */}
                    <div className="flex items-center gap-3 mt-3 bg-slate-50 w-max rounded-lg px-2 py-1 border border-slate-200/60">
                      <button onClick={() => updateQuantity(item.id, -1)} className="text-slate-500 hover:text-black font-bold text-sm px-1.5">-</button>
                      <span className="text-sm font-semibold text-slate-800 min-w-[12px] text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="text-slate-500 hover:text-black font-bold text-sm px-1.5">+</button>
                    </div>
                  </div>

                  {/* Elegant Absolute Remove Icon action */}
                  <button 
                    onClick={() => handleRemoveItem(item.id)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors p-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Drawer Dynamic Bill Summary Footer Block */}
          {cart.length > 0 && (
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 space-y-4">
              {/* High-End Coupon Wrapper Block Layout */}
              <div className="p-4 bg-emerald-50/50 border border-emerald-800/10 rounded-2xl mb-2 flex items-center justify-between gap-2">
                <div className="flex-1 relative">
                  <input 
                    type="text" 
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter Coupon (Try KLOS96)..." 
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs uppercase font-semibold tracking-wider text-slate-800 placeholder-slate-400 focus:outline-none focus:border-black"
                  />
                </div>
                <button 
                  onClick={applyCoupon}
                  className="bg-black hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all uppercase"
                >
                  Apply
                </button>
              </div>

              {/* Dynamic Bill Balance calculations */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between font-medium text-slate-600 text-sm">
                  <span>Bag Subtotal</span>
                  <span>₹{calculateSubtotal().toLocaleString('en-IN')}</span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex items-center justify-between font-medium text-emerald-700 text-sm">
                    <span>Coupon Discount</span>
                    <span>- ₹{appliedDiscount}</span>
                  </div>
                )}
                <div className="flex items-center justify-between font-bold text-slate-900 text-lg border-t border-dashed border-slate-200 pt-2">
                  <span>Total Payable</span>
                  <span>₹{(calculateSubtotal() - appliedDiscount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <p className="text-xs text-slate-400">Inclusive of all domestic taxes and delivery metrics calculations.</p>
              <button 
                onClick={() => alert(`Redirecting to payment gateway for ₹${(calculateSubtotal() - appliedDiscount).toLocaleString('en-IN')}`)}
                className="w-full bg-[#234233] hover:bg-black text-white py-3.5 rounded-xl font-semibold tracking-wide shadow-lg active:scale-[0.98] transition-all"
              >
                Proceed to Checkout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
