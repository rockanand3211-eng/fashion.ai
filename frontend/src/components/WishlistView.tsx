import { Trash2, ShoppingBag } from 'lucide-react'
import { flyToElement } from '../utils/animation'

interface WishlistViewProps {
  wishlist: any[]
  toggleWishlist: (item: any) => void
  addToBag: (item: any) => void
}

export function WishlistView({ wishlist, toggleWishlist, addToBag }: WishlistViewProps) {
  const handleMoveToBag = (item: any) => {
    addToBag(item)
    toggleWishlist(item) // Remove from wishlist when moved to bag
  }

  // Helper to map category/item to a clean aesthetic image placeholder
  const getProductImage = (item: any) => {
    if (item.img) return item.img
    const category = (item.category || '').toUpperCase()
    if (category === 'SHIRTS') {
      return 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=80'
    } else if (category === 'PANTS') {
      return 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=400&q=80'
    } else if (category === 'FOOTWEAR') {
      return 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=400&q=80'
    } else {
      return 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=400&q=80'
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">
          My Wishlist
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {wishlist.length} {wishlist.length === 1 ? 'item' : 'items'} saved to your profile.
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-16 w-16 text-slate-300 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Your wishlist is empty</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-sm">
            Save items from the catalog or AI recommendations to keep track of your favorites.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
          {wishlist.map((item) => {
            const priceText = item.price || '9,999 INR'
            return (
              <div key={item.id} className="product-card-container group relative flex flex-col justify-between bg-white border border-slate-100 rounded-2xl p-4 shadow-sm transition-all duration-300 hover:shadow-md">
                <div>
                  {/* Delete Button */}
                  <button
                    onClick={() => toggleWishlist(item)}
                    className="absolute top-6 right-6 p-2 rounded-full bg-white/90 backdrop-blur-sm text-slate-400 hover:text-red-500 shadow-sm border border-slate-100 transition-colors z-10"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  {/* Image */}
                  <div className="aspect-w-3 aspect-h-4 rounded-xl overflow-hidden bg-slate-100 mb-4 h-64">
                    <img
                      src={getProductImage(item)}
                      alt={item.name || item.title}
                      className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  {/* Info */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-800 line-clamp-1 pt-1">
                      {item.name || item.title}
                    </h3>
                    <p className="text-xs text-slate-400 font-medium">
                      {item.sub_category || item.theme || 'Old Money Classic'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-slate-900">
                      {priceText}
                    </span>
                  </div>

                  {/* Move to Bag button */}
                  <button
                    onClick={(e) => {
                      const executeMove = () => handleMoveToBag(item);

                      const cardElement = e.currentTarget.closest('.product-card-container');
                      const imgElement = cardElement?.querySelector('img');
                      const bagButton = document.getElementById('nav-bag-button');
                      if (imgElement && bagButton) {
                        flyToElement(imgElement, bagButton, getProductImage(item), executeMove);
                      } else {
                        executeMove();
                      }
                    }}
                    className="w-full py-2.5 bg-[#264338] hover:bg-[#1d352c] text-white text-sm font-medium rounded-lg transition-colors mt-3 flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Move to Bag
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
