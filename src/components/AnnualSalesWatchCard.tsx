import {useState} from 'react';
import {ExternalLink, Send, TrendingUp} from 'lucide-react';
import type {Language, LedgerEntry} from '../types/kira';
import {LHDN_GUIDANCE_URL, MYSST_GUIDANCE_URL, UI_COPY} from '../data/translations';

export const EINVOICE_THRESHOLD_RM = 3_000_000;
export const SST_FOOD_THRESHOLD_RM = 1_500_000;
export const WATCH_YEAR = 2026;

export function computeAnnualConfirmedSales(entries: LedgerEntry[], year = WATCH_YEAR): number {
  const yearPrefix = `${year}-`;
  return entries
    .filter(
      (e) =>
        e.workflowStage === 'confirmed' &&
        e.auditResult.categoryConfirmed !== false &&
        e.documentDate.startsWith(yearPrefix) &&
        (e.category === 'SALES_REVENUE' || e.lhdnStatus === 'SAFE_CONSOLIDATED')
    )
    .reduce((sum, e) => sum + e.amountRm, 0);
}

export function formatCompactRm(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return isWhole
    ? `RM${Math.round(amount).toLocaleString('en-MY')}`
    : `RM${amount.toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
}

export function getLevelState(amount: number, target: number): 'below' | 'near' | 'reached' {
  if (amount >= target) return 'reached';
  if (amount >= target * 0.8) return 'near';
  return 'below';
}

interface AnnualSalesWatchCardProps {
  language: Language;
  annualSalesRm: number;
  activeSpeechKey: string | null;
  isSpeaking: boolean;
  onListenWhy: (speechKey: 'annual_why_einvoice' | 'annual_why_sst', script: string) => void;
  onAskAccountant: () => void;
}

export function AnnualSalesWatchCard({
  language,
  annualSalesRm,
  activeSpeechKey,
  isSpeaking,
  onListenWhy,
  onAskAccountant,
}: AnnualSalesWatchCardProps) {
  const t = UI_COPY[language];
  const [showEinvoiceWhy, setShowEinvoiceWhy] = useState(false);
  const [showSstWhy, setShowSstWhy] = useState(false);

  const einvoiceState = getLevelState(annualSalesRm, EINVOICE_THRESHOLD_RM);
  const sstState = getLevelState(annualSalesRm, SST_FOOD_THRESHOLD_RM);

  const einvoicePct = Math.min(100, (annualSalesRm / EINVOICE_THRESHOLD_RM) * 100);
  const sstPct = Math.min(100, (annualSalesRm / SST_FOOD_THRESHOLD_RM) * 100);

  const barColor = (state: 'below' | 'near' | 'reached') =>
    state === 'reached'
      ? 'bg-[#9A3424]'
      : state === 'near'
        ? 'bg-[#D97706]'
        : 'bg-[#3B6B4C]';

  const hasReachedAny = einvoiceState === 'reached' || sstState === 'reached';
  const isListeningEinvoice = isSpeaking && activeSpeechKey === 'annual_why_einvoice';
  const isListeningSst = isSpeaking && activeSpeechKey === 'annual_why_sst';

  return (
    <section
      aria-label={t.annualWatchTitle}
      className="diary-card p-7 sm:p-8 flex flex-col gap-6 border-[#D6CEC2]"
    >
      {/* Header Row */}
      <div className="flex items-center gap-4 pb-5 border-b border-[#E4DDD0]">
        <div className="w-14 h-14 rounded-full bg-[#E5F2E8] text-[#245536] flex items-center justify-center shrink-0">
          <TrendingUp className="w-7 h-7" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#2B2520] leading-tight">
            {t.annualWatchTitle}
          </h1>
          <div className="text-[38px] font-extrabold text-[#245536] tabular-nums leading-tight mt-1">
            {formatCompactRm(annualSalesRm)}
          </div>
        </div>
      </div>

      {/* Two Simple Progress Bars */}
      <div className="flex flex-col gap-5">
        {/* 1. e-Invoice check */}
        <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[19px] font-bold text-[#2B2520]">
              {t.annualWatchEinvoiceTitle}
            </span>
            <span className="text-[16px] font-extrabold text-[#2B2520] tabular-nums">
              {formatCompactRm(annualSalesRm)} / RM3,000,000
            </span>
          </div>

          <div
            className="w-full h-3.5 rounded-full bg-[#E8E1D3] overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(annualSalesRm)}
            aria-valuemin={0}
            aria-valuemax={EINVOICE_THRESHOLD_RM}
            aria-label={t.annualWatchEinvoiceTitle}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor(einvoiceState)}`}
              style={{
                width: annualSalesRm > 0 ? `${Math.max(2, einvoicePct)}%` : '0%',
              }}
            />
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowEinvoiceWhy((prev) => !prev)}
              aria-expanded={showEinvoiceWhy}
              className="text-[17px] font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756] cursor-pointer"
            >
              {t.annualWatchWhyBtn}
            </button>
          </div>

          {showEinvoiceWhy && (
            <div className="mt-1 p-4 rounded-xl bg-white border border-[#D6CEC2] flex flex-col gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#2B2520]">
                  {t.annualWatchEinvoiceWhyTitle}
                </h2>
                <p className="text-[15px] font-medium text-[#3E352E] leading-relaxed mt-1">
                  {t.annualWatchEinvoiceWhy}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onListenWhy(
                      'annual_why_einvoice',
                      `${t.annualWatchEinvoiceWhyTitle} ${t.annualWatchEinvoiceWhy}`
                    )
                  }
                  className={`min-h-[44px] px-4 py-1.5 rounded-full font-bold text-[15px] inline-flex items-center gap-1.5 border-2 transition-colors cursor-pointer ${
                    isListeningEinvoice
                      ? 'stamp-belum'
                      : 'bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-[#A7C0DC]'
                  }`}
                >
                  <span>
                    {isListeningEinvoice ? t.annualWatchStopListenBtn : t.annualWatchListenBtn}
                  </span>
                </button>
                <a
                  href={LHDN_GUIDANCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[14px] font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756] inline-flex items-center gap-1"
                >
                  <span>{t.annualWatchPanelGuidanceLink}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* 2. SST check for food businesses */}
        <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[19px] font-bold text-[#2B2520]">{t.annualWatchSstTitle}</span>
            <span className="text-[16px] font-extrabold text-[#2B2520] tabular-nums">
              {formatCompactRm(annualSalesRm)} / RM1,500,000
            </span>
          </div>

          <div
            className="w-full h-3.5 rounded-full bg-[#E8E1D3] overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(annualSalesRm)}
            aria-valuemin={0}
            aria-valuemax={SST_FOOD_THRESHOLD_RM}
            aria-label={t.annualWatchSstTitle}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor(sstState)}`}
              style={{
                width: annualSalesRm > 0 ? `${Math.max(2, sstPct)}%` : '0%',
              }}
            />
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowSstWhy((prev) => !prev)}
              aria-expanded={showSstWhy}
              className="text-[17px] font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756] cursor-pointer"
            >
              {t.annualWatchWhyBtn}
            </button>
          </div>

          {showSstWhy && (
            <div className="mt-1 p-4 rounded-xl bg-white border border-[#D6CEC2] flex flex-col gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#2B2520]">
                  {t.annualWatchSstWhyTitle}
                </h2>
                <p className="text-[15px] font-medium text-[#3E352E] leading-relaxed mt-1">
                  {t.annualWatchSstWhy}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onListenWhy('annual_why_sst', `${t.annualWatchSstWhyTitle} ${t.annualWatchSstWhy}`)
                  }
                  className={`min-h-[44px] px-4 py-1.5 rounded-full font-bold text-[15px] inline-flex items-center gap-1.5 border-2 transition-colors cursor-pointer ${
                    isListeningSst
                      ? 'stamp-belum'
                      : 'bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-[#A7C0DC]'
                  }`}
                >
                  <span>
                    {isListeningSst ? t.annualWatchStopListenBtn : t.annualWatchListenBtn}
                  </span>
                </button>
                <a
                  href={MYSST_GUIDANCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[14px] font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756] inline-flex items-center gap-1"
                >
                  <span>{t.annualWatchPanelGuidanceLink}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reached-level Clear Action Buttons */}
      {hasReachedAny && (
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={onAskAccountant}
            className="min-h-[52px] px-6 py-2.5 rounded-full bg-[#26466D] hover:bg-[#1D3756] text-[#FFFDF9] font-extrabold text-[17px] inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.annualWatchAskAccountantBtn}</span>
          </button>

          <a
            href={LHDN_GUIDANCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[52px] px-5 py-2.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#26466D] border-2 border-[#D6CEC2] font-bold text-[16px] inline-flex items-center gap-2"
          >
            <span>{t.annualWatchGuidanceBtn}</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
