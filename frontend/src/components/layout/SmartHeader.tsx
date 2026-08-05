import React, { useState, useEffect, useRef } from 'react';

interface SmartHeaderProps {
  children?: React.ReactNode;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  scrollContainerSelector?: string;
}

export function SmartHeader({ children, scrollContainerRef, scrollContainerSelector }: SmartHeaderProps) {
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    let targetElement: EventTarget | null = window;

    if (scrollContainerRef && scrollContainerRef.current) {
      targetElement = scrollContainerRef.current;
    } else if (scrollContainerSelector) {
      targetElement = document.querySelector(scrollContainerSelector);
    }

    if (!targetElement) return;

    const handleScroll = () => {
      const currentScrollY = targetElement === window
        ? window.scrollY
        : (targetElement as HTMLElement).scrollTop;

      // Rule 5: Keep navbar visible at the very top of the page (scrollY < 10)
      if (currentScrollY < 10) {
        setVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      // Check scroll direction
      if (currentScrollY < lastScrollY.current) {
        // Scrolling up -> instantly show the header
        setVisible(true);
        lastScrollY.current = currentScrollY;
      } else {
        // Scrolling down -> hide the header smoothly (using a tiny 10px threshold to avoid micro-scroll jitter)
        if (currentScrollY - lastScrollY.current > 10) {
          setVisible(false);
          lastScrollY.current = currentScrollY;
        }
      }
    };

    targetElement.addEventListener('scroll', handleScroll as EventListener, { passive: true });
    return () => {
      targetElement?.removeEventListener('scroll', handleScroll as EventListener);
    };
  }, [scrollContainerRef, scrollContainerSelector]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 h-20 w-full bg-slate-50/80 backdrop-blur-md border-b border-slate-200/50 transition-all duration-300 ease-in-out transform ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        
        {/* Placeholder: Logo Container */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-10 w-10 bg-slate-900 rounded-xl flex items-center justify-center text-white font-bold font-serif shadow-sm">
            K
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900 font-serif">
            Klosetly<span className="text-emerald-600 font-sans">.</span>
          </span>
        </div>

        {/* Placeholder: Main Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="/shop" className="hover:text-slate-950 transition-colors">Shop</a>
          <a href="/my-closet" className="hover:text-slate-950 transition-colors">My Closet</a>
          <a href="/ai-stylist" className="hover:text-slate-950 transition-colors">AI Stylist</a>
          <a href="/wishlist" className="hover:text-slate-950 transition-colors">Wishlist</a>
        </nav>

        {/* Placeholder: Action Items / Shopping Bag Cart Icon */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            className="relative p-2.5 text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-full transition-all duration-200"
            aria-label="Shopping bag"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 10.5V6a3.75 3.75 0 1,0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0,1-1.12-1.243l1.264-12A1.125 1.125 0 0,1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1,1-.75 0 .375.375 0 0,1 .75 0Zm7.5 0a.375.375 0 1,1-.75 0 .375.375 0 0,1 .75 0Z"
              />
            </svg>
            <span className="absolute -top-0.5 -right-0.5 bg-slate-900 text-white text-[10px] w-5 h-5 font-bold rounded-full flex items-center justify-center border-2 border-white">
              0
            </span>
          </button>
        </div>

      </div>
      {children}
    </header>
  );
}
export default SmartHeader;
