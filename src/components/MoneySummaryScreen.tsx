import {useRef, useState} from 'react';
import type {ChangeEvent} from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  Keyboard,
  Loader2,
  Mic,
  Send,
  Wallet,
} from 'lucide-react';
import type {
  Language,
  LedgerEntry,
  MoneySummaryContext,
  SummaryPeriod,
} from '../types/kira';
import {LHDN_GUIDANCE_URL, UI_COPY} from '../data/translations';
import {getCategoryDisplayLabel} from '../utils/exportHelpers';

interface MoneySummaryScreenProps {
  language: Language;
  entries: LedgerEntry[];
  isScanning: boolean;
  isSpeaking: boolean;
  speechError: string | null;
  onToggleSpeak: (periodLabel: string, moneyInRm: number, moneyOutRm: number, moneyLeftRm: number, notCountedCount: number) => void;
  onUploadFile: (file: File) => void;
  onOpenNoPhotoWithExpenses: () => void;
  onOpenEntry: (entry: LedgerEntry) => void;
  onOpenToReview: () => void;
  onOpenSendSummary: (context: MoneySummaryContext, periodEntries: LedgerEntry[]) => void;
  onBackDashboard: () => void;
}

function getMonthPrefix(period: SummaryPeriod): string {
  const now = new Date();
  if (period === 'this_month') {
    return now.toISOString().slice(0, 7);
  }
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const year = prev.getFullYear();
  const month = String(prev.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function MoneySummaryScreen({
  language,
  entries,
  isScanning,
  isSpeaking,
  speechError,
  onToggleSpeak,
  onUploadFile,
  onOpenNoPhotoWithExpenses,
  onOpenEntry,
  onOpenToReview,
  onOpenSendSummary,
  onBackDashboard,
}: MoneySummaryScreenProps) {
  const t = UI_COPY[language];
  const [period, setPeriod] = useState<SummaryPeriod>('this_month');
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [showOtherExpenses, setShowOtherExpenses] = useState(false);
  const billInputRef = useRef<HTMLInputElement>(null);

  const monthPrefix = getMonthPrefix(period);
  const periodLabel = period === 'this_month' ? t.periodThisMonth : t.periodLastMonth;

  const periodEntries = entries.filter((e) => e.documentDate.startsWith(monthPrefix));

  const confirmedSales = periodEntries.filter(
    (e) =>
      e.workflowStage === 'confirmed' &&
      e.auditResult.categoryConfirmed !== false &&
      (e.category === 'SALES_REVENUE' || e.lhdnStatus === 'SAFE_CONSOLIDATED')
  );
  const confirmedPurchases = periodEntries.filter(
    (e) =>
      e.workflowStage === 'confirmed' &&
      e.auditResult.categoryConfirmed !== false &&
      e.category !== 'SALES_REVENUE' &&
      e.lhdnStatus !== 'SAFE_CONSOLIDATED'
  );
  const unconfirmedEntries = periodEntries.filter(
    (e) => e.workflowStage !== 'confirmed' || e.auditResult.categoryConfirmed === false
  );

  const moneyInRm = confirmedSales.reduce((sum, e) => sum + e.amountRm, 0);
  const moneyOutRm = confirmedPurchases.reduce((sum, e) => sum + e.amountRm, 0);
  const moneyLeftRm = moneyInRm - moneyOutRm;
  const confirmedInPeriod = [...confirmedSales, ...confirmedPurchases];

  const summaryContext: MoneySummaryContext = {
    periodLabel,
    monthPrefix,
    moneyReceivedRm: moneyInRm,
    businessPurchasesRm: moneyOutRm,
    estimatedBalanceRm: moneyLeftRm,
    unconfirmedCount: unconfirmedEntries.length,
  };

  const handleBillFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const notCountedLabel =
    unconfirmedEntries.length === 1 ? t.summaryNotCountedSingle : t.summaryNotCountedPlural;

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackDashboard}
          className="min-h-[48px] px-5 py-2 rounded-full bg-[#FFFDF9] border-2 border-[#D6CEC2] hover:bg-[#F4EDE2] text-[#2B2520] font-bold text-[17px] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.backDashboard}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onToggleSpeak(
              periodLabel,
              moneyInRm,
              moneyOutRm,
              moneyLeftRm,
              unconfirmedEntries.length
            )
          }
          className={`min-h-[50px] px-5 py-2.5 rounded-full font-bold text-[17px] inline-flex items-center gap-2 border-2 transition-colors cursor-pointer ${
            isSpeaking
              ? 'stamp-belum'
              : 'bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-[#A7C0DC]'
          }`}
        >
          <span>{isSpeaking ? t.stopReadingBtn : t.readAloudBtn}</span>
        </button>
      </div>

      {speechError && (
        <p className="text-[16px] font-semibold text-[#9A3424]" role="status">
          {speechError}
        </p>
      )}

      {/* Main My Money Card — Large Simple Numbers Only */}
      <section className="diary-card p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E4DDD0]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#E5F2E8] text-[#245536] flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-[30px] sm:text-[34px] font-bold text-[#2B2520] leading-tight">
                {t.moneySummaryTitle}
              </h1>
              <p className="text-[15px] font-semibold text-[#5E534A]">Ah Huat Seafood Stall</p>
            </div>
          </div>

          {/* Period Selector: This month / Last month */}
          <div
            className="inline-flex items-center bg-[#EFE8DC] p-1 rounded-full border border-[#D6CEC2] self-start shrink-0"
            role="group"
            aria-label="Summary Period"
          >
            <button
              type="button"
              onClick={() => setPeriod('this_month')}
              className={`min-h-[44px] px-4 py-1.5 rounded-full text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                period === 'this_month'
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] shadow-sm'
                  : 'text-[#4B4138] hover:text-[#2B2520]'
              }`}
            >
              {t.periodThisMonth}
            </button>
            <button
              type="button"
              onClick={() => setPeriod('last_month')}
              className={`min-h-[44px] px-4 py-1.5 rounded-full text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                period === 'last_month'
                  ? 'bg-[#3B6B4C] text-[#FFFDF9] shadow-sm'
                  : 'text-[#4B4138] hover:text-[#2B2520]'
              }`}
            >
              {t.periodLastMonth}
            </button>
          </div>
        </div>

        {/* Money in / Money out / Money left */}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2]">
              <p className="text-[19px] font-bold text-[#5E534A]">{t.summaryMoneyReceived}</p>
              <div className="text-[38px] font-extrabold text-[#245536] tabular-nums leading-tight mt-1">
                RM {moneyInRm.toFixed(2)}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2]">
              <p className="text-[19px] font-bold text-[#5E534A]">{t.summaryBusinessPurchases}</p>
              <div className="text-[38px] font-extrabold text-[#2B2520] tabular-nums leading-tight mt-1">
                RM {moneyOutRm.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-7 rounded-2xl bg-[#E5F2E8]/75 border-2 border-[#3B6B4C]/45 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-[22px] font-bold text-[#245536]">{t.summaryEstimatedBalance}</p>
              <p className="text-[15px] font-semibold text-[#3B6B4C] italic mt-0.5">
                {t.summaryEstimatedBalanceSub}
              </p>
            </div>
            <div className="text-[42px] font-extrabold text-[#245536] tabular-nums leading-none">
              RM {moneyLeftRm.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Small Badge: X receipts not counted yet */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenToReview}
            className="px-4 py-2 rounded-full bg-[#FDF0E6] hover:bg-[#FCE2CF] border border-[#E6C7B3] text-[#9A3424] font-bold text-[15px] tabular-nums cursor-pointer"
          >
            {unconfirmedEntries.length} {notCountedLabel}
          </button>

          <button
            type="button"
            onClick={() => setShowMoreDetails((prev) => !prev)}
            aria-expanded={showMoreDetails}
            className="min-h-[42px] px-4 py-1.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#4B4138] border border-[#D6CEC2] font-bold text-[15px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{showMoreDetails ? t.summaryHideDetailsBtn : t.summaryMoreDetailsBtn}</span>
            {showMoreDetails ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Large Send Summary to Accountant Button */}
        <button
          type="button"
          onClick={() => onOpenSendSummary(summaryContext, confirmedInPeriod)}
          className="w-full min-h-[66px] px-7 py-4 rounded-full bg-[#26466D] hover:bg-[#1D3756] text-[#FFFDF9] font-extrabold text-[21px] inline-flex items-center justify-center gap-3 shadow-[0_8px_20px_rgba(38,70,109,0.22)] transition-colors cursor-pointer"
        >
          <Send className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{t.sendSummaryAccountantBtn}</span>
        </button>
      </section>

      {/* Hidden Under "More details" Button */}
      {showMoreDetails && (
        <div className="flex flex-col gap-5">
          <section className="diary-card p-6 flex flex-col gap-4">
            <h2 className="text-[20px] font-bold text-[#2B2520]">
              {t.summaryConfirmedRecordsHeading} ({confirmedInPeriod.length})
            </h2>

            {confirmedInPeriod.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#FAF7F0] border border-dashed border-[#D6CEC2] text-center text-[16px] font-semibold text-[#5E534A]">
                {t.summaryEmptyPeriod}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {confirmedInPeriod.map((entry) => {
                  const photoUrl = entry.auditResult.imageUrl;
                  const origin = entry.entryOrigin ?? entry.auditResult.entryOrigin;
                  const categoryLabel = getCategoryDisplayLabel(
                    entry.category,
                    entry.lhdnStatus,
                    language
                  );
                  const isSale =
                    entry.category === 'SALES_REVENUE' ||
                    entry.lhdnStatus === 'SAFE_CONSOLIDATED';

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onOpenEntry(entry)}
                      className="text-left p-4 rounded-2xl border border-[#D6CEC2] bg-[#FAF7F0] hover:bg-[#FFFDF9] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={entry.title[language]}
                            referrerPolicy="no-referrer"
                            className="w-12 h-14 rounded-lg object-cover border border-[#D6CEC2] bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-14 rounded-lg border border-dashed border-[#CFC6B8] bg-white flex items-center justify-center shrink-0">
                            {origin === 'voice' ? (
                              <Mic className="w-4 h-4 text-[#26466D]" aria-hidden="true" />
                            ) : (
                              <Keyboard className="w-4 h-4 text-[#3B6B4C]" aria-hidden="true" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[18px] font-bold text-[#2B2520] truncate">
                            {entry.title[language]}
                          </p>
                          <p className="text-[14px] font-semibold text-[#5E534A] mt-0.5">
                            <span className="tabular-nums">{entry.documentDate}</span> ·{' '}
                            {categoryLabel}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[20px] font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                          isSale ? 'text-[#245536]' : 'text-[#2B2520]'
                        }`}
                      >
                        {isSale ? '+' : '−'} RM {entry.amountRm.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="diary-card p-5">
            <input
              ref={billInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleBillFileChange}
              className="sr-only"
              aria-label={t.otherExpenseScanBtn}
            />

            <button
              type="button"
              onClick={() => setShowOtherExpenses((prev) => !prev)}
              aria-expanded={showOtherExpenses}
              className="w-full flex items-center justify-between gap-3 text-left font-bold text-[16px] text-[#4B4138] hover:text-[#2B2520] cursor-pointer"
            >
              <span>{t.otherExpensesToggle}</span>
              {showOtherExpenses ? (
                <ChevronUp className="w-5 h-5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-5 h-5 shrink-0" aria-hidden="true" />
              )}
            </button>

            {showOtherExpenses && (
              <div className="mt-4 pt-4 border-t border-[#E4DDD0] flex flex-col gap-3.5">
                <p className="text-[15px] font-medium text-[#5E534A]">{t.otherExpensesSub}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={() => billInputRef.current?.click()}
                    className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-bold text-[16px] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isScanning ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{t.otherExpenseScanBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenNoPhotoWithExpenses}
                    className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border border-[#D6CEC2] font-bold text-[16px] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.otherExpenseNoPhotoBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className="p-4 rounded-2xl bg-[#FFFDF9]/85 border border-[#D6CEC2] text-[14px] font-semibold text-[#5E534A] text-center space-y-1">
            <p>{t.summaryCaution1}</p>
            <p>
              {t.summaryCaution2}{' '}
              <a
                href={LHDN_GUIDANCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756]"
              >
                {t.officialGuidanceLink}
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
