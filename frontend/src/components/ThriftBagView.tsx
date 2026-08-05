import { Trash2, ArrowRight, ChevronLeft } from 'lucide-react'
import axios from 'axios'

const INDIAN_MARKET_BRANDS = [
  "Zara", "H&M", "Levi's", "Nike", "Adidas", "FabIndia", "Westside", "Marks & Spencer",
  "Tommy Hilfiger", "Uniqlo", "Louis Philippe", "Allen Solly", "Van Heusen", "Puma",
  "Jack & Jones", "U.S. Polo Assn.", "Wrangler", "Calvin Klein", "United Colors of Benetton",
  "GAP", "Biba", "Only", "Vero Moda", "Roadster", "HRX", "Max", "Pantaloons",
  "Peter England", "Raymond", "Park Avenue", "Blackberrys", "Arrow", "Mufti", "Spykar",
  "Flying Machine", "Monte Carlo", "Pepe Jeans", "Zudio", "Lifestyle", "Shoppers Stop",
  "Decathlon", "Reebok", "Woodland", "Bata", "Wildcraft", "Celio", "Superdry",
  "Aldo", "Steve Madden", "Armani Exchange", "Others"
]

const getBrandMultiplier = (brand: string) => {
  switch (brand) {
    case "Zara": return 1.25;
    case "Nike": return 1.30;
    case "Tommy Hilfiger": return 1.35;
    case "Levi's": return 1.20;
    case "Adidas": return 1.25;
    case "Uniqlo": return 1.20;
    case "Marks & Spencer": return 1.25;
    case "Louis Philippe": return 1.30;
    case "Others": return 1.00;
    default: return 1.15;
  }
}

interface ThriftBagViewProps {
  onBackToCloset: () => void
  thriftBag: any[]
  setThriftBag: React.Dispatch<React.SetStateAction<any[]>>
}

export function ThriftBagView({ onBackToCloset, thriftBag, setThriftBag }: ThriftBagViewProps) {
  const handleRemoveThriftItem = (id: string) => {
    setThriftBag((prev) => prev.filter((item) => item.id !== id));
  };

  const calculateEstimatedValue = () => {
    return thriftBag.reduce((total, item) => {
      const priceNum = parseFloat(item.price.replace(/[^\d.]/g, "")) || 0;
      return total + priceNum;
    }, 0);
  };

  const estimatedValue = calculateEstimatedValue();
  const bonus = estimatedValue * 0.1;
  const totalPayout = estimatedValue + bonus;

  const handleVerifyItem = (itemId: string, brandName: string) => {
    setThriftBag((prev) => prev.map((item) => {
      if (item.id === itemId) {
        return { ...item, isAuthenticating: true };
      }
      return item;
    }));

    setTimeout(() => {
      setThriftBag((prev) => prev.map((item) => {
        if (item.id === itemId) {
          const originalPrice = item.originalPrice || item.price;
          const baseNum = parseFloat(originalPrice.replace(/[^\d.]/g, "")) || 0;
          const multiplier = getBrandMultiplier(brandName);
          const appraisedNum = Math.round(baseNum * multiplier);
          const newPriceStr = `₹${appraisedNum.toLocaleString('en-IN')}`;

          return {
            ...item,
            originalPrice,
            price: newPriceStr,
            brand: brandName,
            brandChanged: false,
            isValidated: true,
            isAuthenticating: false
          };
        }
        return item;
      }));
    }, 1500);
  };

  const handleCompleteOffload = async () => {
    try {
      const selectedBrandsStr = thriftBag.map(item => item.brand).filter(Boolean).join(", ") || "None";
      const payload = {
        thriftBag,
        totalPayout: `₹${totalPayout.toLocaleString('en-IN')}`,
        selectedBrand: selectedBrandsStr
      };

      const response = await axios.post('http://localhost:5000/api/thrift/offload', payload);

      if (response.data.success) {
        alert(`[Success] Payout of ₹${totalPayout.toLocaleString('en-IN')} has been seamlessly authorized and credited straight into Anand Raj's K$ Wallet ledger! Current Tier XP updated.`);
        setThriftBag([]);
      } else {
        alert("Failed to complete offload. Please try again.");
      }
    } catch (error) {
      console.error("[Thrift Offload Error]", error);
      alert("An error occurred during offloading. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      <button
        type="button"
        onClick={onBackToCloset}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#2C4A3F] hover:opacity-80 transition-opacity"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>Back to Closet</span>
      </button>

      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold text-[#2C4A3F] sm:text-4xl">
          Thrift Bag
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          You have <span className="font-semibold text-[#2C4A3F]">{thriftBag.length} Items</span> ready to list or transfer for K$ credits.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-4">
          {thriftBag.length === 0 ? (
            <div className="text-center py-12 bg-white/50 backdrop-blur-md border border-slate-200/60 rounded-2xl p-8 shadow-sm">
              <span className="text-4xl">🛍️</span>
              <h3 className="text-lg font-bold text-slate-800 mt-4">Your Thrift Bag is Empty</h3>
              <p className="text-sm text-slate-500 mt-2">Go to My Closet and click "thriftit" to add items here.</p>
            </div>
          ) : (
            thriftBag.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-white/60 bg-white/80 p-4 shadow-sm backdrop-blur-md transition-all hover:shadow-md"
              >
                <div className="flex gap-4">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as any).src = "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?q=80&w=600&auto=format&fit=crop";
                      }}
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="text-sm font-bold text-[#1E293B] truncate">
                          {item.title}
                        </h3>
                        <span className="text-sm font-bold text-[#2C4A3F] shrink-0">
                          {item.price}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.category}</p>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Condition: {item.condition}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveThriftItem(item.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors"
                        aria-label={`Remove ${item.title} from thrift bag`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Brand Dropdown & Verification controls */}
                <div className="mt-2 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="flex-1">
                    <label htmlFor={`brand-select-${item.id}`} className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                      Brand Verification
                    </label>
                    <select
                      id={`brand-select-${item.id}`}
                      value={item.brand || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setThriftBag((prev) => prev.map((t) => {
                          if (t.id === item.id) {
                            return { ...t, brand: val, brandChanged: true };
                          }
                          return t;
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white/70 px-3 py-1.5 text-xs text-slate-700 outline-none transition-all focus:border-emerald-600 focus:bg-white cursor-pointer font-sans"
                    >
                      <option value="" disabled>Specify this item's brand...</option>
                      {INDIAN_MARKET_BRANDS.map((brand) => (
                        <option key={brand} value={brand}>{brand}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="flex items-end shrink-0">
                    <button
                      type="button"
                      disabled={!item.brand || !item.brandChanged || item.isAuthenticating}
                      onClick={() => handleVerifyItem(item.id, item.brand)}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:hover:scale-100 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
                    >
                      {item.isValidated ? "Re-Appraise Item" : "Verify and Appraise Item"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary Card */}
        <div className="rounded-2xl border border-white/60 bg-white/80 p-6 shadow-sm backdrop-blur-md h-fit">
          <h3 className="font-serif text-lg font-semibold text-[#2C4A3F] mb-4">
            Thrift Summary
          </h3>

          <div className="space-y-3 font-sans text-xs">
            <div className="flex justify-between text-[#64748B]">
              <span>Items in Bag</span>
              <span>{thriftBag.length}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>Estimated Value</span>
              <span>₹{estimatedValue.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>Circular Bonus (10%)</span>
              <span>+₹{bonus.toLocaleString('en-IN')}</span>
            </div>
            <div className="border-t border-slate-100 pt-3 flex justify-between font-semibold text-sm text-[#1E293B]">
              <span>Total Payout</span>
              <span>₹{totalPayout.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={thriftBag.length === 0}
            onClick={handleCompleteOffload}
            className="w-full mt-6 flex items-center justify-center gap-2 rounded-full bg-[#2C4A3F] py-3 text-xs font-semibold text-white shadow-sm transition-all hover:scale-[1.02] hover:bg-[#243d34] disabled:opacity-55 disabled:hover:scale-100 disabled:hover:bg-[#2C4A3F] cursor-pointer"
          >
            <span>Complete Offload</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <p className="text-[10px] text-center text-slate-400 mt-3 font-sans">
            Instant credit to your K$ Wallet upon submission confirmation.
          </p>
        </div>
      </div>

      {/* Dynamic Appraisal Overlay Modal targeting active item */}
      {thriftBag.some(item => item.isAuthenticating) && (() => {
        const authingItem = thriftBag.find(item => item.isAuthenticating);
        return (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-md transition-all">
            <div className="bg-white rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl border border-slate-100 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center mb-5 animate-spin">
                <span className="text-3xl text-emerald-600">♻️</span>
              </div>
              <p className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">AI Appraisal In Progress</p>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                AI Scanner calibrating material retention score against <span className="font-bold text-emerald-800">{authingItem?.brand}</span> market algorithms...
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  )
}
