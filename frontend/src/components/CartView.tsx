import { Trash2, Plus, Minus, Tag, ShieldCheck } from 'lucide-react'

interface CartViewProps {
  cart: any[]
  updateQuantity: (id: any, delta: number) => void
  handleRemoveItem: (id: any) => void
  couponCode: string
  setCouponCode: (code: string) => void
  appliedDiscount: number
  applyCoupon: () => void
  calculateSubtotal: () => number
}

export function CartView({
  cart,
  updateQuantity,
  handleRemoveItem,
  couponCode,
  setCouponCode,
  appliedDiscount,
  applyCoupon,
  calculateSubtotal,
}: CartViewProps) {
  const subtotal = calculateSubtotal()
  const payable = Math.max(0, subtotal - appliedDiscount)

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
          Shopping Bag
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {cart.reduce((sum, item) => sum + item.quantity, 0)} items in your shopping bag.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-16 w-16 text-slate-300 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Your shopping bag is empty</h3>
          <p className="mt-1 text-sm text-slate-500 max-w-sm">
            Add recommended items or browse more essentials in the Shop view.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Cart Items List */}
          <div className="lg:col-span-7 space-y-4">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 bg-white p-4 border border-slate-100 rounded-2xl shadow-sm relative animate-fadeIn"
              >
                <img
                  src={getProductImage(item)}
                  alt={item.title || item.name}
                  className="w-24 h-28 object-cover rounded-xl"
                />

                <div className="flex-1 min-w-0 pr-8">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {item.category}
                  </span>
                  <h4 className="text-sm font-semibold text-slate-800 truncate mt-1">
                    {item.title || item.name}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    {item.theme || item.sub_category || 'Old Money Classic'}
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-2">
                    {item.price || '9,999 INR'}
                  </p>

                  {/* Quantity controls */}
                  <div className="flex items-center gap-3 mt-3 bg-slate-50 w-max rounded-lg px-2.5 py-1 border border-slate-200/60">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="text-slate-500 hover:text-black font-bold text-sm px-1.5"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="text-sm font-semibold text-slate-800 min-w-[14px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="text-slate-500 hover:text-black font-bold text-sm px-1.5"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Remove button */}
                <button
                  onClick={() => handleRemoveItem(item.id)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors p-1"
                  title="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Pricing Summary Side Panel */}
          <div className="lg:col-span-5 bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Order Summary</h3>

            {/* Coupon Code Section */}
            <div className="p-4 bg-emerald-50/50 border border-emerald-800/10 rounded-2xl space-y-2">
              <label className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" />
                Apply Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter Coupon (Try KLOS96)"
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs uppercase font-semibold tracking-wider text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-800"
                />
                <button
                  onClick={applyCoupon}
                  className="bg-black hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all uppercase"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Calculations List */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-sm text-slate-600 font-medium">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex items-center justify-between text-sm text-emerald-700 font-semibold">
                  <span>Coupon Discount</span>
                  <span>- ₹{appliedDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm text-slate-600 font-medium">
                <span>Shipping Fee</span>
                <span className="text-emerald-700">Free</span>
              </div>
              <div className="flex items-center justify-between text-lg font-bold text-slate-900 border-t border-dashed border-slate-200 pt-3">
                <span>Total Payable</span>
                <span>₹{payable.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Guarantee / Security */}
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Secure Checkout & Payment processing. Free return within 30 days.</span>
            </div>

            {/* Action Checkout Trigger */}
            <button
              onClick={() =>
                alert(
                  `Redirecting to payment gateway for ₹${payable.toLocaleString('en-IN')}`
                )
              }
              className="w-full bg-[#234233] hover:bg-black text-white py-3.5 rounded-xl font-semibold tracking-wide shadow-lg active:scale-[0.98] transition-all text-sm uppercase"
            >
              Proceed to Payment
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
