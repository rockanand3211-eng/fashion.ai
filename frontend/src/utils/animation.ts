/**
 * Elegant utility to fly an element (typically an image or a thumbnail) to a target element.
 * Safely falls back if source or destination elements are not found/visible.
 */
export function flyToElement(
  fromElement: HTMLElement,
  toTarget: HTMLElement | string,
  imageSrc: string,
  onComplete?: () => void
) {
  const toElement = typeof toTarget === 'string' ? (document.querySelector(toTarget) as HTMLElement) : toTarget;
  
  if (!fromElement || !toElement) {
    if (onComplete) onComplete();
    return;
  }

  // Get coordinates
  const fromRect = fromElement.getBoundingClientRect();
  const toRect = toElement.getBoundingClientRect();

  // If the elements are not visible or have zero dimensions, fallback immediately to state update
  if (fromRect.width === 0 || toRect.width === 0) {
    if (onComplete) onComplete();
    return;
  }

  // Create a floating element
  const flyer = document.createElement('div');
  flyer.className = 'pointer-events-none z-[9999]';
  
  // Style the flyer to match the source element initial state
  flyer.style.position = 'fixed';
  flyer.style.width = `${fromRect.width}px`;
  flyer.style.height = `${fromRect.height}px`;
  flyer.style.left = `${fromRect.left}px`;
  flyer.style.top = `${fromRect.top}px`;
  flyer.style.opacity = '1';
  flyer.style.transform = 'translate3d(0, 0, 0) scale(1)';
  flyer.style.borderRadius = '16px';
  flyer.style.overflow = 'hidden';
  flyer.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.15)';
  flyer.style.backgroundImage = `url(${imageSrc})`;
  flyer.style.backgroundSize = 'cover';
  flyer.style.backgroundPosition = 'center';
  
  document.body.appendChild(flyer);

  // Force reflow/layout calculations to ensure initial styles are applied before transitioning
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  flyer.offsetHeight;

  // Apply smooth bezier curve transition
  flyer.style.transition = 'all 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
  
  // Animate to target center
  const targetX = toRect.left + toRect.width / 2 - 15;
  const targetY = toRect.top + toRect.height / 2 - 15;
  
  flyer.style.left = `${targetX}px`;
  flyer.style.top = `${targetY}px`;
  flyer.style.width = '30px';
  flyer.style.height = '30px';
  flyer.style.opacity = '0.1';
  flyer.style.transform = 'translate3d(0, 0, 0) rotate(360deg) scale(0.4)';
  flyer.style.borderRadius = '50%';

  const handleAnimationEnd = () => {
    flyer.remove();
    
    // Add custom class to target to trigger the CSS pulse animation
    toElement.classList.add('nav-icon-pop');
    setTimeout(() => {
      toElement.classList.remove('nav-icon-pop');
    }, 450);

    if (onComplete) {
      onComplete();
    }
  };

  flyer.addEventListener('transitionend', handleAnimationEnd, { once: true });
}
