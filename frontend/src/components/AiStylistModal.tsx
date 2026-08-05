import { useEffect } from 'react'
import { X } from 'lucide-react'
import type { CollectionGender, Outfit, ProductCategory } from '../types'
import { AiStylistView } from './AiStylistView'
import { WardrobeView } from './WardrobeView'
import { ProfileLockOverlay } from './ProfileLockOverlay'

interface AiStylistModalProps {
  isOpen: boolean
  onClose: () => void
  isProfileComplete: boolean
  isAnalyzing: boolean
  isProfileFormOpen: boolean
  onCompleteProfile: () => void
  onUploadPreprocessComplete: () => void
  collection: CollectionGender
  onCollectionChange: (gender: CollectionGender) => void
  category: ProductCategory
  onCategoryChange: (category: ProductCategory) => void
  onAddToBag: (outfit: Outfit) => void
}

/**
 * Controlled overlay for the AI Stylist experience. Visibility is fully
 * owned by the parent (isOpen/onClose) — closing it never navigates or
 * swaps the app's `view`, so whatever page is mounted underneath (e.g.
 * My Closet) stays put instead of going blank.
 */
export function AiStylistModal({
  isOpen,
  onClose,
  isProfileComplete,
  isAnalyzing,
  isProfileFormOpen,
  onCompleteProfile,
  onUploadPreprocessComplete,
  collection,
  onCollectionChange,
  category,
  onCategoryChange,
  onAddToBag,
}: AiStylistModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen) return null

  const isLocked = !isProfileComplete && !isAnalyzing && !isProfileFormOpen

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/50 backdrop-blur-sm app-overlay-enter"
      role="dialog"
      aria-modal="true"
      aria-label="AI Stylist"
    >
      <div className="relative mx-auto min-h-full w-full max-w-6xl p-4 sm:p-8 app-content-enter">
        <button
          type="button"
          onClick={onClose}
          className="fixed right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-[#234233] shadow-md transition-all hover:scale-105 hover:bg-white sm:right-8 sm:top-8"
          aria-label="Close AI Stylist"
        >
          <X className="h-5 w-5" strokeWidth={2} />
        </button>

        <div className="mt-8 rounded-3xl bg-[#F5F7F6] pb-8 shadow-2xl">
          {isProfileComplete ? (
            <div className="px-4 py-8 sm:px-6 lg:px-8">
              <WardrobeView />
            </div>
          ) : (
            <AiStylistView
              collection={collection}
              onCollectionChange={onCollectionChange}
              category={category}
              onCategoryChange={onCategoryChange}
              isProfileComplete={isProfileComplete}
              onAddToBag={onAddToBag}
              onUploadPreprocessComplete={onUploadPreprocessComplete}
            />
          )}
        </div>
      </div>

      {isLocked && (
        <ProfileLockOverlay
          onCompleteProfile={onCompleteProfile}
          onUploadPreprocessComplete={onUploadPreprocessComplete}
          onClose={onClose}
        />
      )}
    </div>
  )
}
