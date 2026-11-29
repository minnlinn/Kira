import type {Language, RecordsTab, ScreenView} from '../types/kira';
import {UI_COPY} from '../data/translations';

interface HeaderBarProps {
  language: Language;
  activeScreen: ScreenView;
  onChangeLanguage: (lang: Language) => void;
  onNavigateDashboard: () => void;
  onOpenRecords: (tab: RecordsTab) => void;
  onOpenProfile: () => void;
}

export function HeaderBar({
  language,
  activeScreen,
  onChangeLanguage,
  onNavigateDashboard,
  onOpenRecords,
  onOpenProfile,
}: HeaderBarProps) {
  const t = UI_COPY[language];

  const isHomeActive = activeScreen === 'dashboard' || activeScreen === 'annual_sales';
  const isRecordsActive =
    activeScreen === 'records' ||
    activeScreen === 'money_summary' ||
    activeScreen === 'review' ||
    activeScreen === 'warning';
  const isProfileActive = activeScreen === 'profile';

  return (
    <header className="relative z-20 bg-[#FFFDF9]/90 backdrop-blur-md border-b-2 border-[#DCD4C6] shadow-[0_4px_18px_rgba(62,50,38,0.05)]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
        {/* Hand-drawn Logo + Kira Serif Wordmark */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateDashboard}
            className="flex items-center gap-3 text-left cursor-pointer rounded-2xl"
          >
            <img
              src="/assets/aistudio/image_17096b36.png"
              alt="Kira logo"
              referrerPolicy="no-referrer"
              className="w-14 h-14 object-contain shrink-0 mix-blend-multiply"
            />
            <div>
              <h1 className="font-serif text-[30px] font-bold tracking-tight text-[#2B2520] leading-none">
                {t.brandName}
              </h1>
              <p className="text-[14px] font-semibold text-[#5E534A] mt-1">{t.brandTagline}</p>
            </div>
          </button>

          {/* Mobile Avatar Shortcut at Top Right */}
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.navProfile}
            className={`md:hidden w-11 h-11 rounded-full font-serif font-bold text-[15px] flex items-center justify-center border-2 transition-colors cursor-pointer shrink-0 ${
              isProfileActive
                ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#245536]'
                : 'bg-[#E5F2E8] text-[#245536] border-[#3B6B4C]/50 hover:bg-[#D5EAD9]'
            }`}
          >
            AH
          </button>
        </div>

        {/* Only Three Top Navigation Items + Language Switcher + Circular Profile Avatar */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
          <nav className="flex items-center gap-2" aria-label="Primary">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className={`min-h-[44px] px-4 py-2 rounded-full text-[16px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isHomeActive
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                  : 'bg-[#F4EDE2]/70 text-[#2B2520] border-[#DCD4C6] hover:bg-[#E7EFE6]'
              }`}
            >
              {t.navDashboard}
            </button>
            <button
              type="button"
              onClick={() => onOpenRecords('all')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-[16px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isRecordsActive
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                  : 'bg-[#F4EDE2]/70 text-[#2B2520] border-[#DCD4C6] hover:bg-[#E7EFE6]'
              }`}
            >
              {t.navRecords}
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className={`min-h-[44px] px-4 py-2 rounded-full text-[16px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isProfileActive
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                  : 'bg-[#F4EDE2]/70 text-[#2B2520] border-[#DCD4C6] hover:bg-[#E7EFE6]'
              }`}
            >
              {t.navProfile}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Language Switcher */}
            <div
              className="inline-flex items-center bg-[#EFE8DC] p-1 rounded-full border border-[#D6CEC2] shrink-0"
              role="group"
              aria-label="Language Selector"
            >
              {(
                [
                  {code: 'en', label: 'EN'},
                  {code: 'ms', label: 'BM'},
                  {code: 'zh', label: '中文'},
                ] as const
              ).map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onChangeLanguage(opt.code)}
                    className={`min-h-[38px] px-3 py-1 rounded-full text-[14px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FFFDF9] text-[#2B2520] shadow-sm'
                        : 'text-[#5E534A] hover:text-[#2B2520]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Circular Profile Avatar at Top Right */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={t.navProfile}
              title={t.navProfile}
              className={`hidden md:flex w-11 h-11 rounded-full font-serif font-bold text-[15px] items-center justify-center border-2 transition-colors cursor-pointer shrink-0 ${
                isProfileActive
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#245536] shadow-sm'
                  : 'bg-[#E5F2E8] text-[#245536] border-[#3B6B4C]/50 hover:bg-[#D5EAD9]'
              }`}
            >
              AH
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
