import { useState, useEffect, useRef } from 'react'
import { ProductCard, type FashionProduct } from './ProductCard'
import { Heart, ShoppingBag } from 'lucide-react'
import clothesDb from '../data/clothesDb.json'
import { flyToElement } from '../utils/animation'

interface ShopViewProps {
  onAddToBag: (product: any) => void
  isAnalyzed?: boolean
  aiOutfit?: any
  silhouetteUrl?: string
  wishlist: any[]
  toggleWishlist: (item: any) => void
}

export function ShopView({
  onAddToBag,
  isAnalyzed = false,
  aiOutfit,
  silhouetteUrl,
  wishlist = [],
  toggleWishlist
}: ShopViewProps) {
  const [products, setProducts] = useState<FashionProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const isFirstRender = useRef(true)

  // Fallback items if AI has not analyzed a silhouette yet
  const fallbackShirt = {
    id: -1,
    name: "Tailored Slim Linen Shirt",
    category: "SHIRTS",
    sub_category: "Linen Shirt",
    price: "9,999 INR",
    img: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=500&auto=format&fit=crop&q=80"
  }
  const fallbackPants = {
    id: -2,
    name: "Off-White Pleated Chinos",
    category: "PANTS",
    sub_category: "Pleated Chinos",
    price: "9,999 INR",
    img: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500&auto=format&fit=crop&q=80"
  }
  const fallbackFootwear = {
    id: -3,
    name: "Dark Brown Suede Penny Loafers",
    category: "FOOTWEAR",
    sub_category: "Suede Penny Loafers",
    price: "9,999 INR",
    img: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=80"
  }
  const fallbackAccessories = {
    id: -4,
    name: "Gold Vintage Minimalist Watch",
    category: "ACCESSORIES",
    sub_category: "Vintage Watch",
    price: "9,999 INR",
    img: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=500&auto=format&fit=crop&q=80"
  }

  const getCategoryImageUrl = (item: any) => {
    if (item?.img) return item.img
    const cat = item?.category?.toUpperCase()
    if (cat === 'SHIRTS') {
      return "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=500&auto=format&fit=crop&q=80"
    } else if (cat === 'PANTS') {
      return "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500&auto=format&fit=crop&q=80"
    } else if (cat === 'FOOTWEAR') {
      return "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=80"
    } else if (cat === 'ACCESSORIES') {
      return "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=500&auto=format&fit=crop&q=80"
    }
    return "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&auto=format&fit=crop&q=80"
  }

  const getProductImage = (item: any) => {
    if (item?.img) return item.img
    const name = (item?.name || item?.title || "").toLowerCase()
    const cat = (item?.category || "").toUpperCase()

    // Distinct premium Unsplash fashion images matching the name
    if (name.includes("cream")) {
      if (cat === "SHIRTS") return "https://images.unsplash.com/photo-1598961909402-f5be7e8f5372?w=500&auto=format&fit=crop&q=80"
      if (cat === "PANTS") return "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("olive")) {
      if (cat === "SHIRTS") return "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=500&auto=format&fit=crop&q=80"
      if (cat === "PANTS") return "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("poplin") || name.includes("white crisp") || name.includes("crisp white")) {
      return "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("navy oxford") || name.includes("classic navy")) {
      return "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("pastel blue") || name.includes("sky blue")) {
      return "https://images.unsplash.com/photo-1603252109303-2751441dd157?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("stone")) {
      if (cat === "SHIRTS") return "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500&auto=format&fit=crop&q=80"
      if (cat === "PANTS") return "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("trousers") || name.includes("pants")) {
      return "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("chinos")) {
      return "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("cords") || name.includes("corduroy")) {
      return "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("loafers") || name.includes("suede")) {
      return "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("boat shoes")) {
      return "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("sneakers") || name.includes("shoes")) {
      return "https://images.unsplash.com/photo-1516478177764-9fe5bd7e9717?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("sunglasses")) {
      return "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("watch")) {
      return "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=500&auto=format&fit=crop&q=80"
    }
    if (name.includes("belt")) {
      return "https://images.unsplash.com/photo-1627124484459-f7035422d568?w=500&auto=format&fit=crop&q=80"
    }

    // Default category fallback with diversified image links using ID hash
    const id = item?.id || 0
    if (cat === "SHIRTS") {
      const shirtImages = [
        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1598961909402-f5be7e8f5372?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1603252109303-2751441dd157?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=500&auto=format&fit=crop&q=80"
      ]
      return shirtImages[id % shirtImages.length]
    } else if (cat === "PANTS") {
      const pantsImages = [
        "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?w=500&auto=format&fit=crop&q=80"
      ]
      return pantsImages[id % pantsImages.length]
    } else if (cat === "FOOTWEAR") {
      const footImages = [
        "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1516478177764-9fe5bd7e9717?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=500&auto=format&fit=crop&q=80"
      ]
      return footImages[id % footImages.length]
    } else if (cat === "ACCESSORIES") {
      const accImages = [
        "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=500&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1627124484459-f7035422d568?w=500&auto=format&fit=crop&q=80"
      ]
      return accImages[id % accImages.length]
    }

    return getCategoryImageUrl(item)
  }

  const getRecommendationItems = () => {
    const shirtItem = aiOutfit?.SHIRTS || fallbackShirt
    const pantsItem = aiOutfit?.PANTS || fallbackPants
    const footwearItem = aiOutfit?.FOOTWEAR || fallbackFootwear
    const accessoriesItem = aiOutfit?.ACCESSORIES || fallbackAccessories

    return [
      { key: "SHIRTS", label: "Shirts", item: shirtItem },
      { key: "PANTS", label: "Pants", item: pantsItem },
      { key: "FOOTWEAR", label: "Footwear", item: footwearItem },
      { key: "ACCESSORIES", label: "Accessories", item: accessoriesItem }
    ]
  }

  const getSecondaryCatalogue = () => {
    const recommendedIds = new Set<number>()
    if (aiOutfit) {
      if (aiOutfit?.SHIRTS?.id) recommendedIds.add(aiOutfit.SHIRTS.id)
      if (aiOutfit?.PANTS?.id) recommendedIds.add(aiOutfit.PANTS.id)
      if (aiOutfit?.FOOTWEAR?.id) recommendedIds.add(aiOutfit.FOOTWEAR.id)
      if (aiOutfit?.ACCESSORIES?.id) recommendedIds.add(aiOutfit.ACCESSORIES.id)
    }

    const filtered = clothesDb.filter(item => {
      // Avoid duplicate recommendations
      if (recommendedIds.has(item.id)) return false

      // Match selected category filter
      if (selectedCategory !== 'All') {
        const catMap: Record<string, string> = {
          'Shirts': 'SHIRTS',
          'Pants': 'PANTS',
          'Footwear': 'FOOTWEAR',
          'Accessories': 'ACCESSORIES'
        }
        const mappedCat = catMap[selectedCategory] || selectedCategory.toUpperCase()
        if (item.category !== mappedCat) return false
      }
      return true
    })

    const shapes = ["Rectangle", "Inverted Triangle", "Pear Shape"]
    return filtered.map((item, index) => ({
      ...item,
      ideal_body_shape: shapes[index % shapes.length]
    }))
  }

  // Isolated fetch function wrapped in a tracking mechanism (active flag)
  useEffect(() => {
    let active = true

    const fetchProductsFromServer = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (searchQuery.trim() !== '') {
          params.append('search', searchQuery.trim())
        }
        if (selectedCategory !== 'All') {
          params.append('category', selectedCategory)
        }

        // Call the Express API backend on migrated port 5001
        const response = await fetch(`http://localhost:5001/api/products?${params.toString()}`)
        const result = await response.json()

        if (active) {
          if (result.success && Array.isArray(result.data)) {
            const mappedProducts = result.data.map((p: any) => ({
              id: p._id || p.id,
              title: p.title,
              category: p.category,
              desc: p.desc,
              match: p.match,
              theme: p.theme,
              price: p.price,
              img: p.img,
            }))
            setProducts(mappedProducts)
          } else {
            setProducts([])
          }
        }
      } catch (error) {
        console.error('[ShopView] Error fetching products from server:', error)
        if (active) {
          setProducts([])
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    if (isFirstRender.current) {
      isFirstRender.current = false
      fetchProductsFromServer()
      return () => {
        active = false
      }
    }

    const debounceTimer = setTimeout(() => {
      fetchProductsFromServer()
    }, 300)

    return () => {
      active = false
      clearTimeout(debounceTimer)
    }
  }, [searchQuery, selectedCategory])

  return (
    <div className="w-full px-6 py-4">
      {/* Category Filter Chips & High-Contrast Search Block container */}
      <div className="w-full max-w-4xl mx-auto mb-10 px-4">
        {/* A. Categorical Filter Chips placed ABOVE Search Input */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {["All", "Shirts", "Pants", "Footwear", "Accessories"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-5 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 uppercase border ${
                selectedCategory === cat
                  ? "bg-black text-white border-black shadow-md scale-105"
                  : "bg-white/80 text-slate-600 border-slate-300 hover:border-black hover:bg-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* B. High-Contrast Accessible Search Input Bar Box */}
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search premium outfits (e.g., Sage, Luxury, Streetwear)..." 
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-black rounded-full text-slate-900 font-medium placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-black/10 transition-all shadow-md text-sm font-sans"
          />
        </div>
      </div>

      {/* ✨ Your Personalized AI Outfit Section */}
      <div className="w-full max-w-6xl mx-auto mb-12 px-4">
        <div className="flex items-center gap-4 mb-6 justify-between">
          <h2 className="text-xl font-serif font-bold text-slate-800 flex items-center gap-2">
            <span>✨ Your Personalized AI Outfit</span>
          </h2>
          {isAnalyzed && silhouetteUrl && (
            <div className="flex items-center gap-2 bg-[#264338]/5 px-3 py-1.5 rounded-full border border-[#264338]/10 animate-fadeIn">
              <span className="text-[11px] font-sans font-bold text-[#264338]/80 tracking-wider uppercase">Your Silhouette:</span>
              <img 
                src={silhouetteUrl} 
                alt="Silhouette Mask" 
                className="h-6 w-6 rounded-full border border-slate-300 object-cover bg-black shadow-sm" 
              />
            </div>
          )}
        </div>

        {isAnalyzed ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {getRecommendationItems().map(({ key, label, item }) => {
              const isWishlisted = wishlist && wishlist.includes ? wishlist.includes(item?.id) : (wishlist && wishlist.some ? wishlist.some(w => w.id === item?.id) : false)
              const displayName = (key === 'SHIRTS' ? aiOutfit?.SHIRTS?.name :
                                   key === 'PANTS' ? aiOutfit?.PANTS?.name :
                                   key === 'FOOTWEAR' ? aiOutfit?.FOOTWEAR?.name :
                                   key === 'ACCESSORIES' ? aiOutfit?.ACCESSORIES?.name : null) || item?.name || item?.title || "Premium Oxford Shirt"
              return (
                <div 
                  key={key} 
                  className="product-card-container bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between group relative hover:-translate-y-1 animate-fadeIn"
                >
                  <button 
                    onClick={(e) => {
                      e.stopPropagation()
                      const executeToggle = () => toggleWishlist(item);
                      if (!isWishlisted) {
                        const cardElement = e.currentTarget.closest('.product-card-container');
                        const imgElement = cardElement?.querySelector('img');
                        const wishlistBtn = document.getElementById('nav-wishlist-button') || document.getElementById('mobile-nav-wishlist-button');
                        if (imgElement && wishlistBtn) {
                          flyToElement(imgElement, wishlistBtn, item.img || getCategoryImageUrl(item), executeToggle);
                        } else {
                          executeToggle();
                        }
                      } else {
                        executeToggle();
                      }
                    }}
                    className="absolute top-3 right-3 text-slate-400 hover:text-red-500 transition-colors cursor-pointer z-10 bg-white/80 backdrop-blur-sm p-1.5 rounded-full shadow-sm border border-slate-100"
                  >
                    <Heart className={`h-4 w-4 transition-colors ${isWishlisted ? 'fill-[#ef4444] text-[#ef4444]' : 'text-slate-500'}`} />
                  </button>

                  <div>
                    <div className="aspect-[4/5] w-full rounded-xl overflow-hidden bg-slate-100 relative mb-4">
                      <img 
                        src={item.img || getCategoryImageUrl(item)} 
                        alt={displayName} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                      />
                      <div className="absolute top-3 left-3 bg-[#264338] text-white text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full shadow-sm">
                        {label}
                      </div>
                    </div>
                    <p className="text-sm font-serif text-slate-800 font-medium leading-snug">
                      {displayName}
                    </p>
                  </div>

                  <div className="mt-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        const productData = {
                          id: item.id,
                          title: item.name || item.title,
                          price: item.price || '9,999 INR',
                          img: item.img || getCategoryImageUrl(item),
                          theme: item.category || label.toUpperCase()
                        };
                        const executeAdd = () => onAddToBag(productData);

                        const cardElement = e.currentTarget.closest('.product-card-container');
                        const imgElement = cardElement?.querySelector('img');
                        const bagButton = document.getElementById('nav-bag-button');
                        if (imgElement && bagButton) {
                          flyToElement(imgElement, bagButton, productData.img, executeAdd);
                        } else {
                          executeAdd();
                        }
                      }}
                      className="w-full py-2 bg-[#264338] hover:bg-[#1d352c] text-white text-sm font-medium rounded-lg transition-colors mt-3 flex items-center justify-center gap-2"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Bag
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="w-full rounded-3xl border border-dashed border-[#264338]/30 bg-[#264338]/5 p-8 text-center backdrop-blur-md flex flex-col items-center justify-center gap-4 animate-fadeIn">
            <span className="text-4xl" role="img" aria-label="locked">🔒</span>
            <div className="max-w-md">
              <h3 className="text-lg font-bold text-slate-800 font-serif">AI Recommendations Locked</h3>
              <p className="text-sm text-slate-500 font-sans mt-1">
                Please go to the Home Page and click <span className="font-semibold text-[#264338]">✨ Create Your Profile</span> to analyze your silhouette and unlock personalized premium outfits.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="w-full max-w-6xl mx-auto my-12 border-t border-slate-200" />

      {/* ✨ Discover More Old Money Essentials Section */}
      <div className="w-full max-w-6xl mx-auto mb-16 px-4">
        <h2 className="text-2xl font-serif font-bold text-slate-800 mb-8 flex items-center gap-2">
          <span>✨ Discover More Old Money Essentials</span>
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {getSecondaryCatalogue().slice(0, 16).map((item) => {
            const isWishlisted = wishlist && wishlist.includes ? wishlist.includes(item?.id) : (wishlist && wishlist.some ? wishlist.some(w => w.id === item?.id) : false)
            const price = "9,999 INR"
            const productImg = getProductImage(item)
            
            return (
              <div 
                key={item.id}
                className="product-card-container bg-white border border-slate-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between group relative hover:-translate-y-1"
              >
                <button 
                  onClick={(e) => {
                    e.stopPropagation()
                    const executeToggle = () => toggleWishlist(item);
                    if (!isWishlisted) {
                      const cardElement = e.currentTarget.closest('.product-card-container');
                      const imgElement = cardElement?.querySelector('img');
                      const wishlistBtn = document.getElementById('nav-wishlist-button') || document.getElementById('mobile-nav-wishlist-button');
                      if (imgElement && wishlistBtn) {
                        flyToElement(imgElement, wishlistBtn, productImg, executeToggle);
                      } else {
                        executeToggle();
                      }
                    } else {
                      executeToggle();
                    }
                  }}
                  className="absolute top-3 right-3 text-slate-400 hover:text-red-500 transition-colors cursor-pointer z-10 bg-white/80 backdrop-blur-sm p-1.5 rounded-full shadow-sm border border-slate-100"
                >
                  <Heart className={`h-4 w-4 transition-colors ${isWishlisted ? 'fill-[#ef4444] text-[#ef4444]' : 'text-slate-500'}`} />
                </button>

                <div>
                  <div className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-slate-100 mb-4">
                    <img 
                      src={productImg} 
                      alt={item.name} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    {item.ideal_body_shape && (
                      <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {item.ideal_body_shape}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 line-clamp-1 mt-2">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    {item.sub_category}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{price}</span>
                  </div>
                  
                  <button 
                    onClick={(e) => {
                      const productData = {
                        id: item.id,
                        title: item.name,
                        price: price,
                        img: productImg,
                        theme: item.category
                      };
                      const executeAdd = () => onAddToBag(productData);

                      const cardElement = e.currentTarget.closest('.product-card-container');
                      const imgElement = cardElement?.querySelector('img');
                      const bagButton = document.getElementById('nav-bag-button');
                      if (imgElement && bagButton) {
                        flyToElement(imgElement, bagButton, productImg, executeAdd);
                      } else {
                        executeAdd();
                      }
                    }}
                    className="w-full py-2 bg-[#264338] hover:bg-[#1d352c] text-white text-sm font-medium rounded-lg transition-colors mt-3 flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Shop All Section */}
      <div className="w-full max-w-6xl mx-auto mb-6 px-4">
        <h1 className="text-3xl font-serif text-slate-800 font-bold">Shop All</h1>
      </div>

      {/* Products Collection Grid Section */}
      <div className="w-full max-w-6xl mx-auto px-4">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <div 
                key={num} 
                className="bg-white/40 backdrop-blur-md border border-white/50 rounded-[2rem] p-4 shadow-lg h-[480px] flex flex-col justify-between"
              >
                <div className="aspect-[4/5] w-full rounded-[1.5rem] bg-slate-200" />
                <div className="flex-1 pt-4 flex flex-col gap-3">
                  <div className="w-1/4 h-3 bg-slate-200 rounded" />
                  <div className="w-3/4 h-5 bg-slate-200 rounded" />
                  <div className="w-full h-8 bg-slate-200 rounded" />
                </div>
                <div className="w-full h-10 bg-slate-200 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product) => (
              <ProductCard 
                key={product.id} 
                item={product} 
                onAddToBag={onAddToBag} 
                wishlist={wishlist}
                toggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        )}

        {!loading && products.length === 0 && (
          <p className="col-span-full rounded-2xl border border-white/50 bg-white/30 p-12 text-center text-sm text-slate-500 backdrop-blur-md font-sans mt-4">
            No premium outfits matched your search query or selected category. Try another filter.
          </p>
        )}
      </div>
    </div>
  )
}
