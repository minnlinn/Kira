import {useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Keyboard,
  Mic,
  Send,
  Trash2,
} from 'lucide-react';
import type {ChitAuditResult, Language, SupplierBusinessStatus} from '../types/kira';
import {LHDN_GUIDANCE_URL, UI_COPY} from '../data/translations';
import {WetMarketBasketSketch} from './HawkerLineArt';

interface WarningScreenProps {
  language: Language;
  audit: ChitAuditResult;
  isSpeaking: boolean;
  speechError: string | null;
  onToggleSpeak: () => void;
  onSelectSupplierBusiness: (status: SupplierBusinessStatus) => void;
  onPrepareRecord: () => void;
  onSaveConfirmedExpense: () => void;
  onSaveForLater: () => void;
  onOpenSendAccountant: () => void;
  onRequestDelete: () => void;
  onBackNeedsChecking: () => void;
}

export function WarningScreen({
  language,
  audit,
  isSpeaking,
  speechError,
  onToggleSpeak,
  onSelectSupplierBusiness,
  onPrepareRecord,
  onSaveConfirmedExpense,
  onSaveForLater,
  onOpenSendAccountant,
  onRequestDelete,
  onBackNeedsChecking,
}: WarningScreenProps) {
  const t = UI_COPY[language];
  const [showExplanation, setShowExplanation] = useState(false);

  const selectedBusiness = audit.supplierBusinessStatus;
  const isFinished = audit.workflowStage === 'confirmed';

  const businessHint =
    selectedBusiness === 'yes'
      ? t.supplierHintYes
      : selectedBusiness === 'no'
        ? t.supplierHintNo
        : selectedBusiness === 'not_sure'
          ? t.supplierHintNotSure
          : null;

  const noPhotoLabel = audit.entryOrigin === 'voice' ? t.voiceEntryLabel : t.manualEntryLabel;
  const businessLabel = audit.businessName || 'Ah Huat Seafood Stall';

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackNeedsChecking}
          className="min-h-[48px] px-5 py-2 rounded-full bg-[#FFFDF9] border-2 border-[#D6CEC2] hover:bg-[#F4EDE2] text-[#2B2520] font-bold text-[17px] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.backRecords}</span>
        </button>

        {/* Separate Read Aloud / Stop Voice Button */}
        <button
          type="button"
          onClick={onToggleSpeak}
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

      {/* Side-by-Side Original Receipt Photo & Supplier Check Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 diary-card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[21px] font-bold text-[#2B2520]">
              {audit.imageUrl
                ? t.originalPhotoTitle
                : audit.entryOrigin === 'voice'
                  ? t.voiceBadgeShort
                  : t.manualBadgeShort}
            </h2>
            <span className="text-[14px] font-bold text-[#5E534A] tabular-nums">
              {audit.receiptRef}
            </span>
          </div>

          {audit.imageUrl ? (
            <div className="p-2 rounded-2xl bg-[#FAF7F0] border border-[#D6CEC2]">
              <img
                src={audit.imageUrl}
                alt={audit.documentTitle[language]}
                referrerPolicy="no-referrer"
                className="w-full max-h-[520px] rounded-xl object-contain bg-white"
              />
            </div>
          ) : (
            <div className="p-7 rounded-2xl border-2 border-dashed border-[#D6CEC2] bg-[#FAF7F0] flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-full bg-[#DCE8F5] text-[#26466D] flex items-center justify-center">
                {audit.entryOrigin === 'voice' ? (
                  <Mic className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Keyboard className="w-7 h-7 text-[#3B6B4C]" aria-hidden="true" />
                )}
              </div>
              <p className="text-[18px] font-bold text-[#2B2520]">{noPhotoLabel}</p>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 diary-card overflow-hidden">
          <div className="bg-[#FDF0E6] border-b-2 border-[#E6C7B3] px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <WetMarketBasketSketch className="w-14 h-14 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="stamp-belum inline-block px-3.5 py-1 rounded-full text-[13px] font-extrabold tracking-wide mb-2 -rotate-1">
                {t.stampWarnTitle}
              </span>
              <h1 className="text-[23px] sm:text-[26px] font-bold text-[#2B2520] leading-snug">
                {t.stampWarnSub}
              </h1>
              <p className="text-[17px] font-semibold text-[#5E534A] mt-0.5">{t.stampWarnBody}</p>
            </div>
          </div>

          <div className="p-6 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 pb-4 border-b border-[#E4DDD0]">
              <div>
                <p className="text-[14px] font-bold text-[#3B6B4C]">{businessLabel}</p>
                <p className="text-[16px] font-bold text-[#5E534A] mt-0.5">
                  {audit.issuerOrStallName}
                </p>
                <p className="text-[18px] font-bold text-[#2B2520] mt-0.5">
                  {audit.documentTitle[language]} ·{' '}
                  <span className="tabular-nums text-[#5E534A] font-semibold">
                    {audit.documentDate}
                  </span>
                </p>
              </div>
              <div className="text-[36px] font-extrabold text-[#2B2520] tabular-nums leading-tight">
                RM {audit.totalAmountRm.toFixed(2)}
              </div>
            </div>

            {/* Extracted Purchase Items beside Photo */}
            {audit.items.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#D6CEC2] bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4EDE2]/60 border-b border-[#D6CEC2] text-[14px] font-bold text-[#5E534A]">
                      <th className="py-2.5 px-4">{t.colItem}</th>
                      <th className="py-2.5 px-4 text-right">{t.colQty}</th>
                      <th className="py-2.5 px-4 text-right">{t.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE5D9]">
                    {audit.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-4 text-[16px] font-semibold text-[#2B2520]">
                          {item.translatedName[language]}
                        </td>
                        <td className="py-2.5 px-4 text-right text-[16px] font-semibold text-[#5E534A] tabular-nums whitespace-nowrap">
                          {item.quantityDisplay}
                        </td>
                        <td className="py-2.5 px-4 text-right text-[17px] font-bold text-[#2B2520] tabular-nums whitespace-nowrap">
                          RM {item.totalRm.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Decision Step: Does this supplier run a business? */}
            <div className="p-5 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2] flex flex-col gap-3.5">
              <h2 className="text-[20px] font-bold text-[#2B2520]">{t.supplierCheckQuestion}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {value: 'yes', label: t.supplierYes},
                    {value: 'no', label: t.supplierNo},
                    {value: 'not_sure', label: t.supplierNotSure},
                  ] as const
                ).map((opt) => {
                  const active = selectedBusiness === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectSupplierBusiness(opt.value)}
                      className={`min-h-[54px] px-4 py-2.5 rounded-full font-extrabold text-[16px] border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                          : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {businessHint && (
                <p className="text-[16px] font-semibold text-[#4B4138] pt-1" role="status">
                  {businessHint}
                </p>
              )}
            </div>

            {audit.isSavedForLater && !isFinished && (
              <div
                role="status"
                className="p-4 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2] flex items-center gap-3 font-bold text-[18px] text-[#2B2520]"
              >
                <Bookmark className="w-6 h-6 text-[#5E534A] shrink-0" aria-hidden="true" />
                <span>{t.savedForLaterMsg}</span>
              </div>
            )}

            {isFinished && (
              <div
                role="status"
                className="p-4 rounded-2xl stamp-disahkan flex items-center gap-3 font-bold text-[19px]"
              >
                <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>
                  {audit.isPrepared ? t.preparedDoneBadge : t.confirmedExpenseBadge}
                </span>
              </div>
            )}

            {/* One Clear Primary Next Action Based on Decision */}
            {isFinished ? (
              <button
                type="button"
                onClick={onOpenSendAccountant}
                className="w-full min-h-[66px] px-7 py-4 rounded-full bg-[#26466D] hover:bg-[#1D3756] text-[#FFFDF9] font-extrabold text-[22px] inline-flex items-center justify-center gap-3 shadow-[0_8px_20px_rgba(38,70,109,0.22)] transition-colors cursor-pointer"
              >
                <Send className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{t.sendAccountantBtn}</span>
              </button>
            ) : selectedBusiness === 'no' ? (
              <button
                type="button"
                onClick={onSaveConfirmedExpense}
                className="w-full min-h-[66px] px-7 py-4 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[22px] inline-flex items-center justify-center gap-3 shadow-[0_8px_20px_rgba(36,85,54,0.22)] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{t.saveSimpleRecordBtn}</span>
              </button>
            ) : selectedBusiness === 'not_sure' ? (
              <button
                type="button"
                onClick={onSaveForLater}
                className="w-full min-h-[66px] px-7 py-4 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[22px] inline-flex items-center justify-center gap-3 shadow-[0_8px_20px_rgba(36,85,54,0.22)] transition-colors cursor-pointer"
              >
                <Bookmark className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{t.saveForLaterBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPrepareRecord}
                className="w-full min-h-[66px] px-7 py-4 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[22px] inline-flex items-center justify-center gap-3 shadow-[0_8px_20px_rgba(36,85,54,0.22)] transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{t.prepareRecordBtn}</span>
              </button>
            )}

            {/* Secondary Helpful Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setShowExplanation((prev) => !prev)}
                aria-expanded={showExplanation}
                className="min-h-[56px] px-5 py-3 rounded-full bg-[#F4EDE2] hover:bg-[#EAE0D0] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[18px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.explainBtn}</span>
              </button>

              {selectedBusiness === 'not_sure' && !isFinished ? (
                <button
                  type="button"
                  onClick={onPrepareRecord}
                  className="min-h-[56px] px-5 py-3 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[18px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FileCheck2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.prepareRecordBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSaveForLater}
                  className="min-h-[56px] px-5 py-3 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[18px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Bookmark className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.saveForLaterBtn}</span>
                </button>
              )}
            </div>

            {showExplanation && (
              <div className="p-5 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2] flex flex-col gap-3">
                <h2 className="text-[21px] font-bold text-[#2B2520]">{t.explainHeading}</h2>
                <ul className="space-y-2.5 text-[18px] font-medium text-[#2B2520] list-disc pl-6">
                  <li>{t.explainPoint1}</li>
                  <li>{t.explainPoint2}</li>
                  <li>{t.explainPoint3}</li>
                </ul>
                <div className="pt-1">
                  <a
                    href={LHDN_GUIDANCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[16px] font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756]"
                  >
                    {t.officialGuidanceLink}
                  </a>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#E4DDD0] flex justify-end">
              <button
                type="button"
                onClick={onRequestDelete}
                className="min-h-[48px] px-5 py-2.5 rounded-full bg-[#FDF0E6] hover:bg-[#FCE2CF] text-[#9A3424] border-2 border-[#E6C7B3] font-extrabold text-[16px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.deleteRecordBtn}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[15px] font-semibold text-[#5E534A]">
        <span>{t.disclaimer}</span>
        <a
          href={LHDN_GUIDANCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756]"
        >
          {t.officialGuidanceLink}
        </a>
      </div>
    </div>
  );
}
