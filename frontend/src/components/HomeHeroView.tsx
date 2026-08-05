import { useState, useRef } from 'react'
import { Leaf, Sparkles, TrendingUp, Shirt } from 'lucide-react'

const HERO_BACKGROUND =
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1920&h=1080&q=80'

interface HomeHeroViewProps {
  onExploreCollection: () => void
  onViewTrends: () => void
  onThriftSelling: () => void
  onAnalyzeExplore?: (data: any) => void
}

export function HomeHeroView({
  onExploreCollection,
  onViewTrends,
  onThriftSelling,
  onAnalyzeExplore,
}: HomeHeroViewProps) {
  const [isStylistOpen, setIsStylistOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleBoxClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
    }
  };

  const handleAnalyzeExploreClick = async () => {
    if (!selectedFile) {
      alert("Please upload your photo first to begin the AI Silhouette Analysis.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await fetch('http://localhost:5001/api/analyze-outfit', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Analysis request failed');
      }

      const data = await response.json();
      setLoading(false);
      setIsStylistOpen(false);

      if (onAnalyzeExplore) {
        onAnalyzeExplore(data);
      }
    } catch (error) {
      console.error('AI Silhouette Analysis error:', error);
      alert('An error occurred during silhouette analysis. Please try again.');
      setLoading(false);
    }
  };

  return (
    <section
      className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-6"
      aria-label="Welcome"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url(${HERO_BACKGROUND})`,
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[#F5F7F6]/75 backdrop-blur-md"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-4 py-2 font-sans text-sm font-medium text-[#1E293B] shadow-sm backdrop-blur-sm">
          <Sparkles className="h-4 w-4 text-[#2C4A3F]" strokeWidth={2} />
          Welcome to Shopping Heaven
        </span>

        <h1 className="mt-8 font-serif text-4xl font-semibold leading-tight tracking-tight text-[#2C4A3F] sm:text-5xl md:text-6xl">
          Curate Your Perfect Wardrobe
        </h1>

        <p className="mt-5 max-w-xl font-sans text-base leading-relaxed text-[#64748B] sm:text-lg">
          Discover timeless pieces and build your personalized closet with our
          sustainable collection.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row sm:flex-wrap justify-center items-center gap-4 w-full max-w-3xl">
          <button
            type="button"
            onClick={onExploreCollection}
            className="h-12 px-6 rounded-full text-sm font-semibold bg-slate-900/40 backdrop-blur-md border border-white/10 text-white shadow-sm transition-all duration-300 ease-in-out inline-flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 active:bg-emerald-500 active:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2} />
            Explore Collection
          </button>

          <button
            type="button"
            onClick={() => setIsStylistOpen(true)}
            className="h-12 px-6 rounded-full text-sm font-semibold bg-slate-900/40 backdrop-blur-md border border-white/10 text-white shadow-sm transition-all duration-300 ease-in-out inline-flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 active:bg-emerald-500 active:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2} />
            Create Your Profile
          </button>

          <button
            type="button"
            onClick={onViewTrends}
            className="h-12 px-6 rounded-full text-sm font-semibold bg-slate-900/40 backdrop-blur-md border border-white/10 text-white shadow-sm transition-all duration-300 ease-in-out inline-flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 active:bg-emerald-500 active:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <TrendingUp className="h-4 w-4" strokeWidth={2} />
            View Trends
          </button>

          <button
            type="button"
            onClick={onThriftSelling}
            className="h-12 px-6 rounded-full text-sm font-semibold bg-slate-900/40 backdrop-blur-md border border-white/10 text-white shadow-sm transition-all duration-300 ease-in-out inline-flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 active:bg-emerald-500 active:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <Leaf className="h-4 w-4" strokeWidth={2} />
            Thrift Selling
          </button>

          <button
            type="button"
            onClick={onThriftSelling}
            className="h-12 px-6 rounded-full text-sm font-semibold bg-slate-900/40 backdrop-blur-md border border-white/10 text-white shadow-sm transition-all duration-300 ease-in-out inline-flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 active:bg-emerald-500 active:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <Shirt className="h-4 w-4" strokeWidth={2} />
            Old Clothes
          </button>
        </div>
      </div>

      {/* The Computer Vision Stylist Popup Modal Layer Layout */}
      {isStylistOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-md animate-fadeIn"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white/95 max-w-lg w-full rounded-3xl p-8 border border-slate-200/50 shadow-2xl relative flex flex-col gap-6 scale-up-animation">
            
            {/* Header Architecture: Far-right absolute close utility anchor */}
            <button 
              onClick={() => setIsStylistOpen(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-800 rounded-full hover:bg-slate-100 transition-colors p-2 text-lg font-bold leading-none"
              aria-label="Close modal"
            >
              ✕
            </button>

            <div className="text-center">
              <h2 className="text-2xl font-serif font-bold text-[#2C4A3F]">
                ✨ AI Silhouette Analysis
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Let our AI scan your body profile for perfect fit alignment.
              </p>
            </div>

            {/* Stylized File Drop-zone */}
            <div 
              onClick={handleBoxClick}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="border-2 border-dashed border-[#2C4A3F]/30 hover:border-[#2C4A3F] rounded-2xl p-10 text-center transition-all bg-[#F5F7F6]/50 cursor-pointer flex flex-col items-center justify-center gap-3 shadow-inner group"
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
              <span className="text-4xl block group-hover:scale-110 transition-transform duration-300" role="img" aria-label="upload">
                {selectedFile ? "✅" : "📤"}
              </span>
              <p className="text-sm font-semibold text-slate-700">
                {selectedFile ? `File selected: ${selectedFile.name}` : "Upload your photo for AI Silhouette Analysis"}
              </p>
              <p className="text-xs text-slate-400">
                {selectedFile ? "Click or drag another image to replace" : "Drag & drop your portrait here, or click to browse"}
              </p>
            </div>

            {/* Action Footer */}
            <div className="mt-2">
              <button 
                type="button"
                onClick={handleAnalyzeExploreClick}
                disabled={loading}
                className="w-full bg-[#264338] hover:bg-black disabled:bg-slate-400 text-white py-3.5 rounded-full font-semibold tracking-wide shadow-md hover:shadow-lg active:scale-[0.98] transition-all text-sm uppercase flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing Silhouette...
                  </>
                ) : (
                  "Analyze & Explore"
                )}
              </button>
            </div>

          </div>
        </div>
      )}
    </section>
  )
}
