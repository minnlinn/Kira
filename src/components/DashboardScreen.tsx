import {useRef, useState} from 'react';
import type {DragEvent, ChangeEvent} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Camera,
  FileCheck,
  FilePlus2,
  Loader2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {Language, LedgerEntry} from '../types/kira';
import {UI_COPY} from '../data/translations';
import {MamakStallSketch} from './HawkerLineArt';
import {
  EINVOICE_THRESHOLD_RM,
  SST_FOOD_THRESHOLD_RM,
  computeAnnualConfirmedSales,
  formatCompactRm,
  getLevelState,
} from './AnnualSalesWatchCard';

interface DashboardScreenProps {
  language: Language;
  entries: LedgerEntry[];
  isScanning: boolean;
  errorMessage: string | null;
  onUploadFile: (file: File) => void;
  onOpenNoPhoto: () => void;
  onOpenToReview: () => void;
  onOpenNeedsChecking: () => void;
  onOpenMoneySummary: () => void;
  onOpenAnnualSales: () => void;
}

export function DashboardScreen({
  language,
  entries,
  isScanning,
  errorMessage,
  onUploadFile,
  onOpenNoPhoto,
  onOpenToReview,
  onOpenNeedsChecking,
  onOpenMoneySummary,
  onOpenAnnualSales,
}: DashboardScreenProps) {
  const t = UI_COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const toReviewCount = entries.filter((e) => e.workflowStage === 'to_review').length;
  const needsCheckingCount = entries.filter((e) => e.workflowStage === 'needs_checking').length;

  const currentMonthPrefix = new Date().toISOString().slice(0, 7);
  const confirmedThisMonth = entries.filter(
    (e) =>
      e.workflowStage === 'confirmed' &&
      e.auditResult.categoryConfirmed !== false &&
      e.documentDate.startsWith(currentMonthPrefix)
  );
  const moneyInRm = confirmedThisMonth
    .filter((e) => e.category === 'SALES_REVENUE' || e.lhdnStatus === 'SAFE_CONSOLIDATED')
    .reduce((sum, e) => sum + e.amountRm, 0);
  const moneyOutRm = confirmedThisMonth
    .filter((e) => e.category !== 'SALES_REVENUE' && e.lhdnStatus !== 'SAFE_CONSOLIDATED')
    .reduce((sum, e) => sum + e.amountRm, 0);
  const moneyLeftRm = moneyInRm - moneyOutRm;
  const annualSalesRm = computeAnnualConfirmedSales(entries);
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

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadFile(file);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const reviewLabel = toReviewCount === 1 ? t.homeReviewSingle : t.homeReviewPlural;

  return (
    <div className="flex flex-col gap-7 max-w-3xl mx-auto w-full py-1">
      <div className="px-1">
        <p className="text-[20px] font-bold text-[#3B6B4C]">Ah Huat Seafood Stall</p>
      </div>

      {/* Simple Home Action Card */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`diary-card p-7 sm:p-9 transition-colors ${
          isDragging ? 'border-[#3B6B4C] bg-[#E7EFE6]/90' : ''
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.scanBtn}
        />

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-7">
          <div className="flex-1 flex flex-col items-start gap-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              className="w-full sm:w-auto min-h-[82px] px-9 py-4 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[24px] sm:text-[27px] inline-flex items-center justify-center gap-3.5 shadow-[0_10px_24px_rgba(36,85,54,0.25)] transition-all cursor-pointer disabled:opacity-60"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-7 h-7 animate-spin shrink-0" aria-hidden="true" />
                  <span>{t.scanningTitle}</span>
                </>
              ) : (
                <>
                  <Camera className="w-7 h-7 shrink-0" aria-hidden="true" />
                  <span>{t.scanBtn}</span>
                </>
              )}
            </button>

            <p className="text-[21px] font-semibold text-[#2B2520]">{t.scanSub}</p>

            {/* One Smaller Secondary Option */}
            <button
              type="button"
              onClick={onOpenNoPhoto}
              disabled={isScanning}
              className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#4B4138] border border-[#D6CEC2] font-bold text-[17px] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.addWithoutPhotoBtn}</span>
            </button>
          </div>

          <MamakStallSketch className="w-36 h-28 hidden md:block shrink-0" />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 p-4 rounded-2xl bg-[#FDF0E6] border-2 border-[#9A3424]/40 text-[#9A3424] flex items-center gap-3"
          >
            <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="text-[17px] font-bold">
              {t.errorPrefix} {errorMessage}
            </span>
          </div>
        )}
      </section>

      {/* Clean Large Action & Summary Cards */}
      <section aria-label="Home Summary" className="flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={onOpenToReview}
            className="text-left diary-card hover:border-[#26466D] p-6 sm:p-7 transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#DCE8F5] text-[#26466D] flex items-center justify-center shrink-0">
                <FileCheck className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="text-[24px] font-extrabold text-[#2B2520] tabular-nums leading-snug">
                {toReviewCount} {reviewLabel}
              </div>
            </div>
            <ArrowRight className="w-6 h-6 text-[#26466D] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenNeedsChecking}
            className="text-left diary-card border-[#DFB9A6] hover:border-[#9A3424] p-6 sm:p-7 transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#FDF0E6] text-[#9A3424] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="text-[24px] font-extrabold text-[#9A3424] tabular-nums leading-snug">
                {needsCheckingCount} {t.homeCheckingLabel}
              </div>
            </div>
            <ArrowRight className="w-6 h-6 text-[#9A3424] shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Third Large Card: My Money */}
        <button
          type="button"
          onClick={onOpenMoneySummary}
          className="text-left diary-card border-[#B8D0BF] hover:border-[#3B6B4C] p-7 transition-all flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-full bg-[#E5F2E8] text-[#245536] flex items-center justify-center shrink-0">
              <Wallet className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[22px] font-bold text-[#2B2520] leading-tight">
                {t.homeMoneyTitle}
              </p>
              <div className="text-[34px] font-extrabold text-[#245536] tabular-nums leading-tight mt-1">
                RM{moneyLeftRm.toFixed(2)}
              </div>
            </div>
          </div>
          <ArrowRight className="w-6 h-6 text-[#245536] shrink-0" aria-hidden="true" />
        </button>

        {/* Fourth Clean Card: Your 2026 Sales */}
        <button
          type="button"
          onClick={onOpenAnnualSales}
          className="text-left diary-card border-[#D6CEC2] hover:border-[#3B6B4C] p-7 transition-all flex flex-col gap-6 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-full bg-[#E5F2E8] text-[#245536] flex items-center justify-center shrink-0">
                <TrendingUp className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[22px] font-bold text-[#2B2520] leading-tight">
                  {t.annualWatchTitle}
                </p>
                <div className="text-[36px] font-extrabold text-[#245536] tabular-nums leading-tight mt-1">
                  {formatCompactRm(annualSalesRm)}
                </div>
              </div>
            </div>
            <ArrowRight className="w-6 h-6 text-[#245536] shrink-0" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-5 pt-4 border-t border-[#E4DDD0]">
            {/* Bar 1: e-Invoice */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[21px] font-bold text-[#2B2520]">
                  {t.annualWatchHomeEinvoiceLabel}
                </span>
                <span className="text-[20px] font-extrabold text-[#5E534A] tabular-nums">
                  {t.annualWatchHomeEinvoiceEnd}
                </span>
              </div>
              <div className="w-full h-4 rounded-full bg-[#E8E1D3] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor(einvoiceState)}`}
                  style={{
                    width: annualSalesRm > 0 ? `${Math.max(2, einvoicePct)}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Bar 2: SST for food stall */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[21px] font-bold text-[#2B2520]">
                  {t.annualWatchHomeSstLabel}
                </span>
                <span className="text-[20px] font-extrabold text-[#5E534A] tabular-nums">
                  {t.annualWatchHomeSstEnd}
                </span>
              </div>
              <div className="w-full h-4 rounded-full bg-[#E8E1D3] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor(sstState)}`}
                  style={{
                    width: annualSalesRm > 0 ? `${Math.max(2, sstPct)}%` : '0%',
                  }}
                />
              </div>
            </div>
          </div>
        </button>
      </section>
    </div>
  );
}
