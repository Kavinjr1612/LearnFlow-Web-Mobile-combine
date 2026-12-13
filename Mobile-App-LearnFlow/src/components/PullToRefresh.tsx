import { useState, useRef, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: ReactNode;
}

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef(0);
  const threshold = 80;

  const isAtPageTop = () => {
    return (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isAtPageTop()) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = 0;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isRefreshing || touchStartY.current === 0) return;

    if (!isAtPageTop()) {
      touchStartY.current = 0;
      if (pullDistance !== 0) setPullDistance(0);
      return;
    }

    const touchY = e.touches[0].clientY;
    const distance = touchY - touchStartY.current;

    if (distance <= 0) {
      // User is scrolling down; release pull tracking immediately
      touchStartY.current = 0;
      if (pullDistance !== 0) setPullDistance(0);
      return;
    }

    if (distance > 12) {
      setPullDistance(Math.min((distance - 12) * 0.5, threshold * 1.5));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
        setPullDistance(0);
        touchStartY.current = 0;
      }
    } else {
      setPullDistance(0);
      touchStartY.current = 0;
    }
  };

  const progress = Math.min((pullDistance / threshold) * 100, 100);

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="w-full min-h-full"
    >
      {/* Pull indicator */}
      <div 
        className="flex items-center justify-center transition-all duration-200"
        style={{ 
          height: pullDistance,
          opacity: pullDistance > 0 ? 1 : 0,
        }}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <svg className="w-6 h-6 -rotate-90" viewBox="0 0 24 24">
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-muted-foreground/20"
              />
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 10}`}
                strokeDashoffset={`${2 * Math.PI * 10 * (1 - progress / 100)}`}
                className="text-primary transition-all duration-200"
                strokeLinecap="round"
              />
            </svg>
            {isRefreshing && (
              <Loader2 className="absolute inset-0 m-auto h-4 w-4 animate-spin text-primary" />
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {isRefreshing ? 'Refreshing...' : pullDistance >= threshold ? 'Release to refresh' : 'Pull to refresh'}
          </span>
        </div>
      </div>
      
      {children}
    </div>
  );
}
