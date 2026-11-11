import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  MapPin, 
  MapPinOff,
  Phone, 
  Plus, 
  ShoppingBag, 
  Store,
  Clock,
  PowerOff,
  ChevronRight,
  ChevronLeft,
  UtensilsCrossed,
  Heart,
  Star,
  X,
  CheckCircle2,
  Copy,
  Check,
  Flame,
  Zap,
  Truck,
  ChefHat,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Download,
  User,
  LogOut,
  ShieldCheck,
  Tag,
  Ticket,
  ImageIcon,
  ExternalLink
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../../services/api';
import { notifyOrderStatusPush } from '../../services/notifications';
import { getDisplayAddress, getStoredClientCoords, isBranchInDeliveryZone } from '../../services/campusLocations';
import { getItemFallbackImage } from '../../utils/foodImages';
import { SmartRecommenderModal } from '../SmartRecommenderModal';


interface CategoryCarouselProps {
  category: any;
  isBranchOpen: boolean;
  onItemClick: (item: any) => void;
  favItemIds: string[];
  onToggleFavItem: (e: React.MouseEvent, itemId: string) => void;
  branchName?: string;
}

export const CategoryCarousel: React.FC<CategoryCarouselProps> = ({
  category,
  isBranchOpen,
  onItemClick,
  favItemIds,
  onToggleFavItem,
  branchName = '',
}) => {
  const items: any[] = Array.isArray(category.items) ? category.items : [];
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // إنشاء مسار لا نهائي مكرر بحساب دقيق لضمان استمرارية السكرول بدون توقف
  const { displayCards, middleSetStartIndex, middleSetIndex } = useMemo(() => {
    if (items.length <= 1) {
      return {
        displayCards: items.map((item, idx) => ({
          item,
          originalIndex: idx,
          uniqueKey: `item-${item.id || idx}`,
        })),
        middleSetStartIndex: 0,
        middleSetIndex: 0,
      };
    }

    // نضمن 15 بطاقة على الأقل كمسار متصل ومستمر للسحب
    const minCards = 15;
    const rawRepeats = Math.max(3, Math.ceil(minCards / items.length));
    const repeats = rawRepeats % 2 === 0 ? rawRepeats + 1 : rawRepeats;
    const midSet = Math.floor(repeats / 2);

    const cards: Array<{
      item: any;
      originalIndex: number;
      uniqueKey: string;
    }> = [];

    for (let s = 0; s < repeats; s++) {
      for (let i = 0; i < items.length; i++) {
        cards.push({
          item: items[i],
          originalIndex: i,
          uniqueKey: `item-${items[i].id || i}-set-${s}`,
        });
      }
    }

    return {
      displayCards: cards,
      middleSetStartIndex: midSet * items.length,
      middleSetIndex: midSet,
    };
  }, [items]);

  const [activeIndex, setActiveIndex] = useState<number>(middleSetStartIndex);
  const isTouching = useRef<boolean>(false);
  const isNormalizing = useRef<boolean>(false);
  const isProgrammaticScroll = useRef<boolean>(false);
  const hasInitializedKeyRef = useRef<string | null>(null);
  const normalizeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // إعادة المحاذاة غير المرئية إلى المجموعة المركزية بدون أي قفز بصري أو تحريك تلقائي
  const normalizeToMiddleSet = (fromIndex?: number) => {
    if (items.length <= 1 || isTouching.current || isProgrammaticScroll.current) return;
    const container = scrollRef.current;
    if (!container) return;

    const currentIdx = typeof fromIndex === 'number' ? fromIndex : activeIndex;
    const currentSet = Math.floor(currentIdx / items.length);

    if (currentSet === middleSetIndex) return;

    const itemPos = currentIdx % items.length;
    const targetCardIdx = middleSetStartIndex + itemPos;

    const cards = container.querySelectorAll('[data-carousel-card="true"]');
    const currentCard = cards[currentIdx] as HTMLElement | undefined;
    const targetCard = cards[targetCardIdx] as HTMLElement | undefined;

    if (currentCard && targetCard) {
      const currentCardRect = currentCard.getBoundingClientRect();
      const targetCardRect = targetCard.getBoundingClientRect();
      const diff = targetCardRect.left - currentCardRect.left;

      if (Math.abs(diff) > 2) {
        isNormalizing.current = true;
        const prevSnap = container.style.scrollSnapType;
        container.style.scrollSnapType = 'none';
        container.scrollTo({ left: container.scrollLeft + diff, behavior: 'instant' as ScrollBehavior });
        setActiveIndex(targetCardIdx);
        requestAnimationFrame(() => {
          container.style.scrollSnapType = prevSnap;
          isNormalizing.current = false;
        });
      }
    }
  };

  const scheduleNormalization = (fromIndex?: number) => {
    if (normalizeTimer.current) clearTimeout(normalizeTimer.current);
    normalizeTimer.current = setTimeout(() => {
      normalizeToMiddleSet(fromIndex);
    }, 450);
  };

  // تهيئة المسار إلى المجموعة المركزية مرة واحدة فقط فور التحميل بدون إعادة تحريك عند تحديث السلة
  useEffect(() => {
    if (items.length <= 1) return;
    const initKey = `${category.id}-${items.length}-${middleSetStartIndex}`;
    if (hasInitializedKeyRef.current === initKey) return;
    const container = scrollRef.current;
    if (!container) return;

    const initPos = () => {
      const cards = container.querySelectorAll('[data-carousel-card="true"]');
      const targetCard = cards[middleSetStartIndex] as HTMLElement | undefined;
      if (targetCard) {
        hasInitializedKeyRef.current = initKey;
        const containerWidth = container.clientWidth;
        const cardWidth = targetCard.offsetWidth;
        const targetLeft = targetCard.offsetLeft - (containerWidth / 2 - cardWidth / 2);
        isNormalizing.current = true;
        const prevSnap = container.style.scrollSnapType;
        container.style.scrollSnapType = 'none';
        container.scrollTo({ left: targetLeft, behavior: 'instant' as ScrollBehavior });
        setActiveIndex(middleSetStartIndex);
        requestAnimationFrame(() => {
          container.style.scrollSnapType = prevSnap;
          setTimeout(() => {
            isNormalizing.current = false;
          }, 80);
        });
      }
    };

    const timer = setTimeout(initPos, 50);
    return () => clearTimeout(timer);
  }, [category.id, items.length, middleSetStartIndex]);

  // مراقبة السكرول وتحديث البطاقة النشطة بدقة
  const handleScroll = () => {
    if (isNormalizing.current || isProgrammaticScroll.current) return;
    const container = scrollRef.current;
    if (!container) return;

    const cards = container.querySelectorAll('[data-carousel-card="true"]');
    if (cards.length === 0) return;

    const containerRect = container.getBoundingClientRect();
    const centerX = containerRect.left + containerRect.width / 2;

    let closestIdx = activeIndex;
    let closestDist = Infinity;

    cards.forEach((card, idx) => {
      const cardRect = card.getBoundingClientRect();
      const cardCenter = cardRect.left + cardRect.width / 2;
      const dist = Math.abs(centerX - cardCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }

    if (!isTouching.current) {
      scheduleNormalization(closestIdx);
    }
  };

  const scrollToIndex = (index: number) => {
    const container = scrollRef.current;
    if (!container) return;

    const cards = container.querySelectorAll('[data-carousel-card="true"]');
    const targetCard = cards[index] as HTMLElement | undefined;
    if (!targetCard) return;

    const containerWidth = container.clientWidth;
    const cardWidth = targetCard.offsetWidth;
    const targetLeft = targetCard.offsetLeft - (containerWidth / 2 - cardWidth / 2);

    isProgrammaticScroll.current = true;
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActiveIndex(index);

    if (programmaticScrollTimer.current) clearTimeout(programmaticScrollTimer.current);
    programmaticScrollTimer.current = setTimeout(() => {
      isProgrammaticScroll.current = false;
      scheduleNormalization(index);
    }, 450);
  };

  const handleNext = () => {
    if (items.length <= 1) return;
    const nextIdx = Math.min(displayCards.length - 1, activeIndex + 1);
    scrollToIndex(nextIdx);
  };

  const handlePrev = () => {
    if (items.length <= 1) return;
    const prevIdx = Math.max(0, activeIndex - 1);
    scrollToIndex(prevIdx);
  };

  if (items.length === 0) return null;

  return (
    <div
      id={`category-section-${category.id}`}
      data-category-id={category.id}
      className="space-y-2.5 scroll-mt-24 sm:scroll-mt-28"
    >
      {/* Category Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-4.5 bg-gradient-to-b from-indigo-500 to-indigo-700 rounded-full" />
          <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
            {category.name}
          </h3>
          <span className="text-[11px] font-bold text-slate-400 font-mono">
            ({items.length})
          </span>
        </div>

        {items.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrev}
              className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-90"
              title="السابق"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-90"
              title="التالي"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Infinite Horizontal Carousel */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onTouchStart={() => {
          isTouching.current = true;
          if (normalizeTimer.current) clearTimeout(normalizeTimer.current);
        }}
        onTouchEnd={() => {
          isTouching.current = false;
          scheduleNormalization();
        }}
        className="flex items-stretch gap-3 overflow-x-auto no-scrollbar py-2 px-1 snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {displayCards.map(({ item, uniqueKey }, idx) => {
          const isItemActive = idx === activeIndex;
          const isFav = favItemIds.includes(item.id);
          const isMiddleCopy = items.length <= 1 || Math.floor(idx / items.length) === middleSetIndex;

          return (
            <div
              key={uniqueKey}
              data-carousel-card="true"
              id={isMiddleCopy ? `menu-item-card-${item.id}` : undefined}
              onClick={() => onItemClick(item)}
              className={`snap-center shrink-0 w-[240px] sm:w-[260px] bg-white rounded-3xl p-3 border transition-all duration-300 flex flex-col justify-between cursor-pointer select-none group relative ${
                isItemActive
                  ? 'border-indigo-400 shadow-md ring-2 ring-indigo-500/10 scale-[1.01]'
                  : 'border-slate-200/90 shadow-2xs hover:shadow-sm'
              }`}
            >
              <div>
                {/* Image Container with Badges */}
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-100 mb-2.5">
                  <img
                    src={item.imageUrl ? getFullImageUrl(item.imageUrl) : getItemFallbackImage(item.name, category.name, branchName)}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Favorite Button */}
                  <button
                    type="button"
                    onClick={(e) => onToggleFavItem(e, item.id)}
                    className="absolute top-2 left-2 z-10 p-1.5 rounded-xl bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition-all active:scale-90"
                    title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFav ? 'fill-rose-500 text-rose-500' : 'text-white'
                      }`}
                    />
                  </button>

                  {/* Customization Badge */}
                  {Array.isArray(item.customizations) && item.customizations.length > 0 && (
                    <span className="absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-white text-[10px] font-bold">
                      خيارات متعددة
                    </span>
                  )}
                </div>

                {/* Item Details */}
                <h4 className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 leading-snug">
                  {item.name}
                </h4>

                {item.description && (
                  <p className="text-[11px] text-slate-500 font-medium line-clamp-2 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              {/* Price & Add Action */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1.5">
                {(() => {
                  const displayPrice = item.basePrice ?? item.price ?? (Array.isArray(item.sizes) && item.sizes.length > 0 ? item.sizes[0].price : 0);
                  const hasMultipleSizes = Array.isArray(item.sizes) && item.sizes.length > 1;
                  return (
                    <div className="flex items-baseline gap-1">
                      {hasMultipleSizes && (
                        <span className="text-[10px] font-bold text-slate-400">من</span>
                      )}
                      <span className="text-sm sm:text-base font-black text-indigo-700 font-mono">
                        {displayPrice}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">ج.م</span>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  disabled={!isBranchOpen}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 active:scale-95 ${
                    isBranchOpen
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
