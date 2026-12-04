import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Heart,
  Layers,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { getFullImageUrl } from '../../services/api';
import { getItemFallbackImage } from '../../utils/foodImages';

interface MarketStorefrontViewProps {
  branch: any;
  categories: any[];
  isBranchOpen: boolean;
  isOutOfDeliveryZone: boolean;
  favItemIds: string[];
  favoriteItemsInBranch: any[];
  onToggleFavItem: (e: React.MouseEvent, itemId: string) => void;
  onItemClick: (item: any) => void;
}

interface MarketSubCategoryNode {
  id: string;
  name: string;
  imageUrl?: string | null;
  items: any[];
  [key: string]: any;
}

interface MarketMainCategoryNode {
  id: string;
  name: string;
  imageUrl?: string | null;
  directItems: any[];
  subCategories: MarketSubCategoryNode[];
  totalItemsCount: number;
  coverImage: string | null;
  [key: string]: any;
}

const buildMarketCategoriesTree = (categories: any[]): MarketMainCategoryNode[] => {
  const available = (categories || []).filter((c: any) => c && c.isAvailable !== false);
  const availableById = new Map<string, any>(available.map((c: any) => [c.id, c]));

  const subByParent = new Map<string, MarketSubCategoryNode[]>();
  const mainList: any[] = [];

  for (const cat of available) {
    const parentId = cat.parentId ? String(cat.parentId).trim() : null;
    const parent = parentId && parentId !== cat.id ? availableById.get(parentId) : null;
    if (parent && !parent.parentId) {
      const catItems = Array.isArray(cat.items) ? cat.items : [];
      if (catItems.length > 0) {
        const list = subByParent.get(parent.id) || [];
        list.push({ ...cat, items: catItems });
        subByParent.set(parent.id, list);
      }
    } else {
      mainList.push(cat);
    }
  }

  const tree: MarketMainCategoryNode[] = [];
  for (const mainCat of mainList) {
    const directItems = Array.isArray(mainCat.items) ? mainCat.items : [];
    const subCategories = subByParent.get(mainCat.id) || [];
    const totalItemsCount =
      directItems.length + subCategories.reduce((sum: number, s) => sum + s.items.length, 0);
    if (totalItemsCount <= 0) continue;

    const firstDirectImg = directItems.find((i: any) => i?.imageUrl)?.imageUrl;
    const firstSubImg = subCategories.find((s) => s.imageUrl)?.imageUrl;
    const firstSubItemImg = subCategories
      .flatMap((s) => s.items)
      .find((i: any) => i?.imageUrl)?.imageUrl;

    tree.push({
      ...mainCat,
      directItems,
      subCategories,
      totalItemsCount,
      coverImage: mainCat.imageUrl || firstDirectImg || firstSubImg || firstSubItemImg || null,
    });
  }

  return tree;
};

export const MarketStorefrontView: React.FC<MarketStorefrontViewProps> = ({
  branch,
  categories,
  isBranchOpen,
  isOutOfDeliveryZone,
  favItemIds,
  favoriteItemsInBranch,
  onToggleFavItem,
  onItemClick,
}) => {
  const mainCategories = useMemo(() => buildMarketCategoriesTree(categories), [categories]);

  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState<string | null>(null);
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    setSelectedMainCategoryId(null);
    setSelectedSubCategoryId('ALL');
    setSearchQuery('');
  }, [branch?.id]);

  const selectedMainCategory = useMemo(
    () => mainCategories.find((c) => c.id === selectedMainCategoryId) || null,
    [mainCategories, selectedMainCategoryId]
  );

  // إجمالي العناصر للبحث الفوري في الصفحة الرئيسية للماركت
  const allIndexedItems = useMemo(() => {
    const list: Array<{ item: any; categoryLabel: string; mainCategoryId: string }> = [];
    for (const mainCat of mainCategories) {
      for (const it of mainCat.directItems) {
        list.push({ item: it, categoryLabel: mainCat.name, mainCategoryId: mainCat.id });
      }
      for (const sub of mainCat.subCategories) {
        for (const it of sub.items) {
          list.push({
            item: it,
            categoryLabel: `${mainCat.name} • ${sub.name}`,
            mainCategoryId: mainCat.id,
          });
        }
      }
    }
    return list;
  }, [mainCategories]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const globalSearchResults = useMemo(() => {
    if (!normalizedQuery || selectedMainCategory) return [];
    return allIndexedItems.filter(
      ({ item, categoryLabel }) =>
        String(item.name || '').toLowerCase().includes(normalizedQuery) ||
        String(item.description || '').toLowerCase().includes(normalizedQuery) ||
        categoryLabel.toLowerCase().includes(normalizedQuery)
    );
  }, [allIndexedItems, normalizedQuery, selectedMainCategory]);

  const handleEnterCategory = (catId: string) => {
    setSelectedMainCategoryId(catId);
    setSelectedSubCategoryId('ALL');
    setSearchQuery('');
    const anchor = document.getElementById('market-storefront-top');
    if (anchor) {
      anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBackToCategories = () => {
    setSelectedMainCategoryId(null);
    setSelectedSubCategoryId('ALL');
    setSearchQuery('');
  };

  const canOrder = isBranchOpen && !isOutOfDeliveryZone;

  const renderProductCard = (item: any, categoryNameForFallback: string, subtitleTag?: string) => {
    const isFav = favItemIds.includes(item.id);
    const displayPrice =
      item.basePrice ??
      item.price ??
      (Array.isArray(item.sizes) && item.sizes.length > 0 ? item.sizes[0].price : 0);
    const hasMultipleSizes = Array.isArray(item.sizes) && item.sizes.length > 1;

    return (
      <div
        key={item.id}
        id={`menu-item-card-${item.id}`}
        onClick={() => onItemClick(item)}
        className="bg-white rounded-3xl p-2.5 sm:p-3 border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all duration-200 flex flex-col justify-between cursor-pointer group select-none"
      >
        <div>
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 mb-2.5">
            <img
              src={
                item.imageUrl
                  ? getFullImageUrl(item.imageUrl)
                  : getItemFallbackImage(item.name, categoryNameForFallback, branch?.name || '')
              }
              alt={item.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />

            <button
              type="button"
              onClick={(e: React.MouseEvent) => onToggleFavItem(e, item.id)}
              className="absolute top-2 left-2 z-10 p-1.5 rounded-xl bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition-all active:scale-90"
              title={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
            </button>

            {item.isDeal && (
              <span className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-lg bg-rose-600/90 backdrop-blur-md text-white text-[10px] font-black flex items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" />
                <span>عرض</span>
              </span>
            )}

            {item.stockQuantity !== null && item.stockQuantity !== undefined && item.stockQuantity <= 10 && (
              <span
                className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-lg backdrop-blur-md text-white text-[10px] font-black ${
                  item.stockQuantity <= 0 ? 'bg-rose-600/95' : 'bg-amber-600/90'
                }`}
              >
                {item.stockQuantity <= 0 ? 'نفدت الكمية' : `متبقي ${item.stockQuantity} فقط`}
              </span>
            )}
          </div>

          {subtitleTag && (
            <span className="inline-block text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md mb-1 truncate max-w-full">
              {subtitleTag}
            </span>
          )}

          <h4 className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
            {item.name}
          </h4>

          {item.description && (
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium line-clamp-1 mt-0.5">
              {item.description}
            </p>
          )}
        </div>

        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1 min-w-0">
            {hasMultipleSizes && <span className="text-[10px] font-bold text-slate-400">من</span>}
            <span className="text-sm font-black text-indigo-700 font-mono truncate">{displayPrice}</span>
            <span className="text-[10px] font-bold text-slate-500">ج.م</span>
          </div>

          <button
            type="button"
            disabled={!canOrder}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all flex items-center gap-1 active:scale-95 shrink-0 ${
              canOrder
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
  };

  if (mainCategories.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center text-slate-400 border border-slate-200 shadow-sm">
        <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-30 text-indigo-600" />
        <h4 className="text-sm font-bold text-slate-700">لا توجد أقسام أو منتجات متاحة حالياً</h4>
        <p className="text-xs text-slate-500 mt-1">سيتم عرض أقسام ومنتجات المتجر فور إضافتها</p>
      </div>
    );
  }

  return (
    <div id="market-storefront-top" className="space-y-4 scroll-mt-24 sm:scroll-mt-28">
      {/* Level 1: Category Cards Overview */}
      {!selectedMainCategory ? (
        <>
          {/* Store Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
              placeholder={`ابحث عن أي منتج أو قسم داخل ${branch?.name || 'المتجر'}...`}
              className="w-full pr-10 pl-9 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-2.5 p-1 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
                title="مسح البحث"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {normalizedQuery ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-black text-slate-900">
                  نتائج البحث عن &quot;{searchQuery.trim()}&quot; ({globalSearchResults.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  العودة للأقسام
                </button>
              </div>
              {globalSearchResults.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 text-xs font-bold">
                  لم يتم العثور على منتجات مطابقة لبحثك داخل هذا المتجر.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {globalSearchResults.map(({ item, categoryLabel }) =>
                    renderProductCard(item, categoryLabel, categoryLabel)
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Favorites Quick Grid if customer saved items */}
              {favoriteItemsInBranch.length > 0 && (
                <div className="bg-rose-50/50 border border-rose-100 rounded-3xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs sm:text-sm font-black text-rose-900 flex items-center gap-1.5">
                      <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                      <span>منتجاتي المفضلة في المتجر ({favoriteItemsInBranch.length})</span>
                    </h3>
                  </div>
                  <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
                    {favoriteItemsInBranch.map((favItem: any) => (
                      <div key={`fav-${favItem.id}`} className="w-[165px] sm:w-[190px] shrink-0">
                        {renderProductCard(favItem, 'مفضلتي')}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Section Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-5 bg-gradient-to-b from-indigo-500 to-cyan-500 rounded-full" />
                  <h3 className="text-sm sm:text-base font-black text-slate-900">تصفح أقسام المتجر</h3>
                  <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full">
                    {mainCategories.length}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-500">اختر قسماً لعرض منتجاته</span>
              </div>

              {/* Main Category Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {mainCategories.map((cat) => {
                  const subCount = cat.subCategories.length;
                  const subPreview = cat.subCategories
                    .slice(0, 3)
                    .map((s) => s.name)
                    .join(' • ');

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleEnterCategory(cat.id)}
                      className="text-right bg-white rounded-3xl border border-slate-200/90 hover:border-indigo-400 shadow-2xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between group cursor-pointer active:scale-[0.98]"
                    >
                      <div className="relative aspect-[4/3] w-full bg-gradient-to-br from-indigo-50 via-slate-50 to-cyan-50 overflow-hidden">
                        <img
                          src={
                            cat.coverImage
                              ? getFullImageUrl(cat.coverImage)
                              : getItemFallbackImage(cat.name, cat.name, branch?.name || '')
                          }
                          alt={cat.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent" />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-black font-mono flex items-center gap-1">
                          <Package className="w-3 h-3 text-cyan-300" />
                          <span>{cat.totalItemsCount} منتج</span>
                        </span>
                        {subCount > 0 && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-indigo-600/90 backdrop-blur-md text-white text-[10px] font-black flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            <span>{subCount} أقسام فرعية</span>
                          </span>
                        )}
                      </div>

                      <div className="p-3 sm:p-3.5 space-y-1 flex-1 flex flex-col justify-between w-full">
                        <div>
                          <h4 className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-1">
                            {cat.name}
                          </h4>
                          <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                            {subCount > 0 ? subPreview : 'اضغط لعرض المنتجات'}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        /* Level 2: Inside Main Category (Subcategories + Items Grid) */
        <div className="space-y-4 animate-fadeIn">
          {/* Drill-down Header Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleBackToCategories}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-colors cursor-pointer shrink-0"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع لكل الأقسام</span>
                </button>

                <div className="flex items-center gap-2 min-w-0">
                  {selectedMainCategory.coverImage && (
                    <img
                      src={getFullImageUrl(selectedMainCategory.coverImage)}
                      alt={selectedMainCategory.name}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                      {selectedMainCategory.name}
                    </h3>
                    <span className="text-[11px] font-bold text-slate-500 block">
                      {selectedMainCategory.totalItemsCount} منتج
                      {selectedMainCategory.subCategories.length > 0 &&
                        ` • ${selectedMainCategory.subCategories.length} قسم فرعي`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* In-category search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                placeholder={`ابحث داخل قسم ${selectedMainCategory.name}...`}
                className="w-full pr-10 pl-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 top-2 p-0.5 rounded-full hover:bg-slate-200 text-slate-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Subcategories Horizontal Selector */}
            {selectedMainCategory.subCategories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedSubCategoryId('ALL')}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedSubCategoryId === 'ALL'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  الكل ({selectedMainCategory.totalItemsCount})
                </button>

                {selectedMainCategory.directItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubCategoryId('DIRECT')}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-black whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selectedSubCategoryId === 'DIRECT'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    أصناف عامة ({selectedMainCategory.directItems.length})
                  </button>
                )}

                {selectedMainCategory.subCategories.map((sub) => {
                  const isActive = selectedSubCategoryId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubCategoryId(sub.id)}
                      className={`px-3 py-1.5 rounded-2xl text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-2 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {sub.imageUrl && (
                        <img
                          src={getFullImageUrl(sub.imageUrl)}
                          alt={sub.name}
                          className="w-5 h-5 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <span>{sub.name}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                          isActive ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {sub.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Level 2 Content Rendering */}
          {(() => {
            const filterItemsByQuery = (itemsList: any[]) => {
              if (!normalizedQuery) return itemsList;
              return itemsList.filter(
                (it) =>
                  String(it.name || '').toLowerCase().includes(normalizedQuery) ||
                  String(it.description || '').toLowerCase().includes(normalizedQuery)
              );
            };

            const hasSubcategories = selectedMainCategory.subCategories.length > 0;

            if (selectedSubCategoryId === 'ALL' && hasSubcategories) {
              const filteredDirect = filterItemsByQuery(selectedMainCategory.directItems);
              const filteredSubs = selectedMainCategory.subCategories
                .map((sub) => ({ ...sub, items: filterItemsByQuery(sub.items) }))
                .filter((sub) => sub.items.length > 0);

              if (filteredDirect.length === 0 && filteredSubs.length === 0) {
                return (
                  <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 text-xs font-bold">
                    لا توجد منتجات مطابقة داخل هذا القسم حالياً.
                  </div>
                );
              }

              return (
                <div className="space-y-6">
                  {filteredDirect.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 px-1">
                        <div className="w-1.5 h-4 bg-indigo-600 rounded-full" />
                        <h4 className="text-sm font-black text-slate-900">
                          {selectedMainCategory.name} ({filteredDirect.length})
                        </h4>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                        {filteredDirect.map((item: any) =>
                          renderProductCard(item, selectedMainCategory.name)
                        )}
                      </div>
                    </div>
                  )}

                  {filteredSubs.map((sub) => (
                    <div key={sub.id} className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-4 bg-cyan-600 rounded-full" />
                          {sub.imageUrl && (
                            <img
                              src={getFullImageUrl(sub.imageUrl)}
                              alt={sub.name}
                              className="w-6 h-6 rounded-lg object-cover border border-slate-200"
                            />
                          )}
                          <h4 className="text-sm font-black text-slate-900">{sub.name}</h4>
                          <span className="text-[11px] font-bold text-slate-400 font-mono">
                            ({sub.items.length})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSubCategoryId(sub.id)}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          عرض هذا القسم فقط
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                        {sub.items.map((item: any) => renderProductCard(item, sub.name))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            }

            let targetItems: any[] = [];
            let targetLabel = selectedMainCategory.name;
            if (selectedSubCategoryId === 'DIRECT' || !hasSubcategories) {
              targetItems = filterItemsByQuery(selectedMainCategory.directItems);
            } else {
              const foundSub = selectedMainCategory.subCategories.find(
                (s) => s.id === selectedSubCategoryId
              );
              targetItems = foundSub ? filterItemsByQuery(foundSub.items) : [];
              if (foundSub) targetLabel = foundSub.name;
            }

            if (targetItems.length === 0) {
              return (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 text-xs font-bold">
                  لا توجد منتجات مطابقة في هذا القسم الفرعي.
                </div>
              );
            }

            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {targetItems.map((item: any) => renderProductCard(item, targetLabel))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
