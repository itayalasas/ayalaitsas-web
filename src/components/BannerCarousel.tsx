import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { neonDb } from '../lib/neonDatabase';

interface Banner {
  id: string;
  title: string;
  content: string;
  type: string;
  link_url: string | null;
  link_text: string | null;
  background_color: string;
  text_color: string;
  is_active: boolean;
  display_order: number;
}

export default function BannerCarousel() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    void loadBanners();
  }, []);

  useEffect(() => {
    if (banners.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [banners.length]);

  const loadBanners = async () => {
    try {
      const { data, error } = await neonDb.select<Banner>('banners', {
        filters: [{ column: 'is_active', op: 'eq', value: true }],
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;
      setBanners(data || []);
      setIsVisible((data || []).length > 0);
    } catch (error) {
      console.error('Error loading banners:', error);
      setIsVisible(false);
    }
  };

  useEffect(() => {
    const activeBanners = banners.filter((b) => !dismissed.includes(b.id));
    if (activeBanners.length === 0) return;
    if (currentIndex >= activeBanners.length) {
      setCurrentIndex(0);
    }
  }, [banners, dismissed, currentIndex]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const handleDismiss = () => {
    const currentBannerId = banners[currentIndex]?.id;
    if (currentBannerId) {
      const newDismissed = [...dismissed, currentBannerId];
      setDismissed(newDismissed);

      const remainingBanners = banners.filter(b => !newDismissed.includes(b.id));
      if (remainingBanners.length === 0) {
        setIsVisible(false);
      } else {
        setBanners(remainingBanners);
        setCurrentIndex(0);
      }
    }
  };

  const activeBanners = banners.filter(b => !dismissed.includes(b.id));

  if (!isVisible || activeBanners.length === 0) {
    return null;
  }

  const currentBanner = activeBanners[currentIndex];

  return (
    <div
      className="relative w-full py-3 px-4 transition-all duration-300"
      style={{
        backgroundColor: currentBanner.background_color,
        color: currentBanner.text_color,
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {activeBanners.length > 1 && (
          <button
            onClick={handlePrevious}
            className="p-1 hover:bg-black/10 rounded-full transition-all flex-shrink-0"
            aria-label="Banner anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="flex-1 text-center">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="font-semibold">{currentBanner.title}</span>
            <span className="hidden sm:inline">•</span>
            <span className="text-sm opacity-90">{currentBanner.content}</span>
            {currentBanner.link_url && currentBanner.link_text && (
              <>
                <span className="hidden sm:inline">•</span>
                <a
                  href={currentBanner.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium underline hover:no-underline transition-all"
                >
                  {currentBanner.link_text}
                </a>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {activeBanners.length > 1 && (
            <>
              <button
                onClick={handleNext}
                className="p-1 hover:bg-black/10 rounded-full transition-all"
                aria-label="Siguiente banner"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="flex gap-1 px-2">
                {activeBanners.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                      index === currentIndex ? 'bg-current w-4' : 'bg-current opacity-40'
                    }`}
                    aria-label={`Ir a banner ${index + 1}`}
                  />
                ))}
              </div>
            </>
          )}
          <button
            onClick={handleDismiss}
            className="p-1 hover:bg-black/10 rounded-full transition-all"
            aria-label="Cerrar banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
