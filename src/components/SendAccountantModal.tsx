import {useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDown,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import type {
  ChitAuditResult,
  Language,
  LedgerEntry,
  MoneySummaryContext,
} from '../types/kira';
import {UI_COPY} from '../data/translations';
import {
  buildAccountantShareText,
  downloadAccountantSummaryHtml,
} from '../utils/exportHelpers';

interface SendAccountantModalProps {
  language: Language;
  entries: LedgerEntry[];
  focusAudit: ChitAuditResult | null;
  summaryContext?: MoneySummaryContext | null;
  onDownloadCsv: () => void;
  onClose: () => void;
}

type ShareChannel = 'whatsapp' | 'email';

function formatSummaryRm(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return isWhole
    ? `RM${Math.round(amount).toLocaleString('en-MY')}`
    : `RM${amount.toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
}

export function SendAccountantModal({
  language,
  entries,
  focusAudit,
  summaryContext = null,
  onDownloadCsv,
  onClose,
}: SendAccountantModalProps) {
  const t = UI_COPY[language];
  const [showWhatShared, setShowWhatShared] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<ShareChannel | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);

  const confirmedEntries = entries.filter(
    (e) => e.workflowStage === 'confirmed' && e.auditResult.categoryConfirmed !== false
  );

  const currentMonthPrefix = new Date().toISOString().slice(0, 7);

  const resolvedContext: MoneySummaryContext = summaryContext ?? (() => {
    if (focusAudit) {
      const isSale =
        focusAudit.items[0]?.category === 'SALES_REVENUE' ||
        focusAudit.lhdnStatus === 'SAFE_CONSOLIDATED';
      const salesIn = isSale ? focusAudit.totalAmountRm : 0;
      const moneyOut = isSale ? 0 : focusAudit.totalAmountRm;
      return {
        periodLabel: t.periodThisMonth,
        monthPrefix: focusAudit.documentDate.slice(0, 7) || currentMonthPrefix,
        moneyReceivedRm: salesIn,
        businessPurchasesRm: moneyOut,
        estimatedBalanceRm: salesIn - moneyOut,
        unconfirmedCount: 0,
      };
    }

    const salesIn = confirmedEntries
      .filter((e) => e.category === 'SALES_REVENUE' || e.lhdnStatus === 'SAFE_CONSOLIDATED')
      .reduce((sum, e) => sum + e.amountRm, 0);
    const moneyOut = confirmedEntries
      .filter((e) => e.category !== 'SALES_REVENUE' && e.lhdnStatus !== 'SAFE_CONSOLIDATED')
      .reduce((sum, e) => sum + e.amountRm, 0);

    return {
      periodLabel: t.periodThisMonth,
      monthPrefix: currentMonthPrefix,
      moneyReceivedRm: salesIn,
      businessPurchasesRm: moneyOut,
      estimatedBalanceRm: salesIn - moneyOut,
      unconfirmedCount: entries.filter((e) => e.workflowStage !== 'confirmed').length,
    };
  })();

  const photoCount = focusAudit
    ? focusAudit.imageUrl
      ? 1
      : 0
    : confirmedEntries.filter((e) => Boolean(e.auditResult.imageUrl)).length;

  const whatSharedText =
    photoCount === 0
      ? t.shareWhatSharedZero
      : photoCount === 1
        ? t.shareWhatSharedSingle
        : `${photoCount} ${t.shareWhatSharedPlural}`;

  const {subject, body} = buildAccountantShareText(
    entries,
    focusAudit,
    language,
    resolvedContext
  );
  const cleanPhone = phone.replace(/[^\d]/g, '');
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(body)}`
    : `https://wa.me/?text=${encodeURIComponent(body)}`;
  const mailtoUrl = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadFullSummary = async () => {
    setDownloadingHtml(true);
    try {
      await downloadAccountantSummaryHtml(entries, resolvedContext, language);
    } finally {
      setDownloadingHtml(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2520]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="diary-card w-full max-w-lg p-7 sm:p-8 flex flex-col gap-5 bg-[#FFFDF9]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-modal-title"
              className="text-[26px] sm:text-[28px] font-bold text-[#2B2520] leading-tight"
            >
              {t.shareModalTitle}
            </h2>
            <p className="text-[17px] font-semibold text-[#5E534A] mt-1">
              {t.shareModalSub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModalBtn}
            className="min-w-[44px] min-h-[44px] rounded-full border border-[#D6CEC2] bg-[#FAF7F0] hover:bg-[#EFE8DC] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-[#2B2520]" aria-hidden="true" />
          </button>
        </div>

        {/* One Simple Summary Row */}
        <div className="w-full grid grid-cols-3 gap-3 p-4 rounded-2xl bg-[#E5F2E8]/60 border border-[#3B6B4C]/25 text-center">
          <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#D6CEC2]">
            <p className="text-[14px] font-bold text-[#5E534A]">{t.shareSalesInLabel}:</p>
            <p className="text-[20px] font-extrabold text-[#245536] tabular-nums mt-0.5">
              {formatSummaryRm(resolvedContext.moneyReceivedRm)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#D6CEC2]">
            <p className="text-[14px] font-bold text-[#5E534A]">{t.shareMoneyOutLabel}:</p>
            <p className="text-[20px] font-extrabold text-[#2B2520] tabular-nums mt-0.5">
              {formatSummaryRm(resolvedContext.businessPurchasesRm)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#D6CEC2]">
            <p className="text-[14px] font-bold text-[#5E534A]">{t.shareMoneyLeftLabel}:</p>
            <p className="text-[20px] font-extrabold text-[#26466D] tabular-nums mt-0.5">
              {formatSummaryRm(resolvedContext.estimatedBalanceRm)}
            </p>
          </div>
        </div>

        {/* Closed Expandable Row: What will be shared? */}
        <div className="w-full rounded-2xl bg-[#FAF7F0] border border-[#D6CEC2]">
          <button
            type="button"
            onClick={() => setShowWhatShared((prev) => !prev)}
            aria-expanded={showWhatShared}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left font-bold text-[17px] text-[#2B2520] cursor-pointer"
          >
            <span>{t.shareWhatSharedToggle}</span>
            {showWhatShared ? (
              <ChevronUp className="w-5 h-5 text-[#5E534A] shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#5E534A] shrink-0" aria-hidden="true" />
            )}
          </button>
          {showWhatShared && (
            <p className="px-4 pb-3.5 text-[16px] font-semibold text-[#4B4138]">
              {whatSharedText}
            </p>
          )}
        </div>

        {/* Two Large Equal-Sized Aligned Buttons */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => setSelectedChannel('whatsapp')}
            className={`w-full min-h-[64px] px-4 py-3 rounded-2xl bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[18px] inline-flex items-center justify-center gap-2.5 shadow-[0_6px_16px_rgba(36,85,54,0.18)] transition-all cursor-pointer ${
              selectedChannel === 'whatsapp' ? 'ring-4 ring-[#3B6B4C]/30' : ''
            }`}
          >
            <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.shareWhatsappBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedChannel('email')}
            className={`w-full min-h-[64px] px-4 py-3 rounded-2xl bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-2 border-[#A7C0DC] font-extrabold text-[18px] inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
              selectedChannel === 'email' ? 'ring-4 ring-[#26466D]/25' : ''
            }`}
          >
            <Mail className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.shareEmailBtn}</span>
          </button>
        </div>

        {/* Relevant Input + Final Large Confirmation Button */}
        {selectedChannel && (
          <div className="w-full p-4 rounded-2xl bg-[#FDF0E6]/60 border border-[#E5C9B6] flex flex-col gap-4">
            {selectedChannel === 'whatsapp' ? (
              <label className="w-full flex flex-col gap-1.5">
                <span className="text-[16px] font-bold text-[#2B2520]">{t.sharePhoneLabel}</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="60123456789"
                  className="w-full min-h-[52px] px-4 py-2.5 rounded-xl border-2 border-[#CFC6B8] text-[18px] font-semibold text-[#2B2520] bg-white tabular-nums"
                />
              </label>
            ) : (
              <label className="w-full flex flex-col gap-1.5">
                <span className="text-[16px] font-bold text-[#2B2520]">{t.shareEmailLabel}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="accountant@example.com"
                  className="w-full min-h-[52px] px-4 py-2.5 rounded-xl border-2 border-[#CFC6B8] text-[18px] font-semibold text-[#2B2520] bg-white"
                />
              </label>
            )}

            <a
              href={selectedChannel === 'whatsapp' ? whatsappUrl : mailtoUrl}
              target={selectedChannel === 'whatsapp' ? '_blank' : undefined}
              rel={selectedChannel === 'whatsapp' ? 'noopener noreferrer' : undefined}
              className="w-full min-h-[60px] px-6 py-3 rounded-full bg-[#245536] hover:bg-[#1B4229] text-[#FFFDF9] font-extrabold text-[19px] inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors"
            >
              <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.shareSendSummaryBtn}</span>
            </a>
          </div>
        )}

        {/* Small Collapsed More Options Section */}
        <div className="w-full pt-1 border-t border-[#E4DDD0] flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setShowMoreOptions((prev) => !prev)}
            aria-expanded={showMoreOptions}
            className="w-full min-h-[40px] px-3 py-1.5 text-[15px] font-bold text-[#5E534A] hover:text-[#2B2520] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{t.shareMoreOptionsBtn}</span>
            {showMoreOptions ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showMoreOptions && (
            <div className="w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onDownloadCsv}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border border-[#D6CEC2] font-bold text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.shareCsvBtn}</span>
              </button>

              <button
                type="button"
                disabled={downloadingHtml}
                onClick={handleDownloadFullSummary}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border border-[#D6CEC2] font-bold text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.shareDownloadFullBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border border-[#D6CEC2] font-bold text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#245536] shrink-0" aria-hidden="true" />
                    <span className="text-[#245536]">{t.shareCopiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.shareCopyBtn}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
