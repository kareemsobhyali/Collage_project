import React from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronUp } from 'lucide-react';

interface CheckoutAccordionSectionProps {
  sectionRef?: React.RefObject<HTMLDivElement | null>;
  stepNumber: number;
  title: string;
  summary?: string;
  isOpen: boolean;
  isCompleted?: boolean;
  hasWarning?: boolean;
  onToggle: () => void;
  nextLabel?: string;
  onNext?: () => void;
  children: React.ReactNode;
}

/**
 * غلاف قسم قابل للطي والتوسيع (Accordion) في صفحة إتمام الطلب
 * مع زر إخفاء/عرض صريح وملخص سريع وزر "التالي" للانتقال للقسم التالي تلقائياً.
 */
export const CheckoutAccordionSection: React.FC<CheckoutAccordionSectionProps> = ({
  sectionRef,
  stepNumber,
  title,
  summary,
  isOpen,
  isCompleted = false,
  hasWarning = false,
  onToggle,
  nextLabel,
  onNext,
  children,
}) => {
  return (
    <div
      ref={sectionRef}
      className={`bg-white rounded-2xl border transition-all shadow-2xs overflow-hidden ${
        hasWarning
          ? 'border-amber-300 ring-2 ring-amber-200/70'
          : isOpen
          ? 'border-indigo-200 ring-1 ring-indigo-100'
          : 'border-slate-200/90 hover:border-indigo-200'
      }`}
    >
      {/* شريط رأس القسم */}
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={`w-full px-3.5 py-3 flex items-center justify-between gap-2.5 cursor-pointer select-none transition-colors ${
          isOpen ? 'bg-slate-50/80 border-b border-slate-100' : 'bg-white hover:bg-slate-50/60'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 transition-colors ${
              hasWarning
                ? 'bg-amber-500 text-white'
                : isCompleted && !isOpen
                ? 'bg-emerald-600 text-white'
                : isOpen
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-100 text-indigo-700'
            }`}
          >
            {isCompleted && !isOpen && !hasWarning ? (
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            ) : (
              stepNumber
            )}
          </span>

          <div className="min-w-0 flex-1">
            <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
              {title}
            </h4>
            {!isOpen && summary && (
              <p
                className={`text-[11px] font-bold truncate mt-0.5 ${
                  hasWarning ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                {summary}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onToggle();
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
            isOpen
              ? 'bg-slate-200/80 hover:bg-slate-300/80 text-slate-700'
              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70'
          }`}
        >
          <span>{isOpen ? 'إخفاء' : 'عرض'}</span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* محتوى القسم + زر التالي */}
      {isOpen && (
        <div className="p-3.5 space-y-3 animate-fadeIn">
          {children}

          {nextLabel && onNext && (
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onNext}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-xs sm:text-sm font-black shadow-sm shadow-indigo-600/20 flex items-center justify-between transition-all cursor-pointer"
              >
                <span>{nextLabel}</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
