import {ArrowLeft, ArrowRight, Building2, Keyboard, Mic, Wallet} from 'lucide-react';
import type {Language, LedgerEntry, RecordsTab} from '../types/kira';
import {LHDN_GUIDANCE_URL, UI_COPY} from '../data/translations';

interface RecordsScreenProps {
  language: Language;
  entries: LedgerEntry[];
  activeTab: RecordsTab;
  onSelectTab: (tab: RecordsTab) => void;
  onOpenEntry: (entry: LedgerEntry) => void;
  onOpenMoneySummary: () => void;
  onBackDashboard: () => void;
}

export function RecordsScreen({
  language,
  entries,
  activeTab,
  onSelectTab,
  onOpenEntry,
  onOpenMoneySummary,
  onBackDashboard,
}: RecordsScreenProps) {
  const t = UI_COPY[language];

  const toReviewEntries = entries.filter((e) => e.workflowStage === 'to_review');
  const needsCheckingEntries = entries.filter((e) => e.workflowStage === 'needs_checking');
  const confirmedEntries = entries.filter((e) => e.workflowStage === 'confirmed');

  const filteredEntries =
    activeTab === 'to_review'
      ? toReviewEntries
      : activeTab === 'needs_checking'
        ? needsCheckingEntries
        : activeTab === 'confirmed'
          ? confirmedEntries
          : entries;

  const tabs: Array<{key: RecordsTab; label: string; count: number}> = [
    {key: 'all', label: t.tabAll, count: entries.length},
    {key: 'to_review', label: t.tabToReview, count: toReviewEntries.length},
    {key: 'needs_checking', label: t.tabNeedsChecking, count: needsCheckingEntries.length},
    {key: 'confirmed', label: t.tabConfirmed, count: confirmedEntries.length},
  ];

  return (
    <div className="flex flex-col gap-6">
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
          onClick={onOpenMoneySummary}
          className="min-h-[48px] px-5 py-2 rounded-full bg-[#FAF7F0] border-2 border-[#D6CEC2] hover:bg-[#EFE8DC] text-[#26466D] font-bold text-[16px] inline-flex items-center gap-2 cursor-pointer"
        >
          <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.viewMoneySummaryLink}</span>
        </button>
      </div>

      <section className="diary-card p-6 sm:p-8 flex flex-col gap-5">
        <div>
          <div className="flex items-center gap-2 text-[15px] font-bold text-[#3B6B4C] mb-1">
            <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ah Huat Seafood Stall</span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#2B2520] leading-tight">
            {t.recordsScreenTitle}
          </h1>
          <p className="text-[17px] font-semibold text-[#5E534A] mt-1">{t.recordsScreenSub}</p>
        </div>

        {/* Four Easy Tabs Only */}
        <div
          className="flex flex-wrap gap-2.5 pt-1"
          role="tablist"
          aria-label={t.recordsScreenTitle}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            const isWarnTab = tab.key === 'needs_checking';
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.key)}
                className={`min-h-[48px] px-4 py-2 rounded-full text-[16px] font-bold inline-flex items-center gap-2 border-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? isWarnTab
                      ? 'bg-[#9A3424] text-[#FFFDF9] border-[#9A3424]'
                      : 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                    : isWarnTab && tab.count > 0
                      ? 'bg-[#FDF0E6] hover:bg-[#FCE2CF] text-[#9A3424] border-[#E6C7B3]'
                      : 'bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[13px] font-extrabold tabular-nums ${
                    isWarnTab
                      ? isActive
                        ? 'bg-[#FFFDF9] text-[#9A3424]'
                        : 'bg-[#9A3424] text-[#FFFDF9]'
                      : isActive
                        ? 'bg-[#FFFDF9]/20 text-[#FFFDF9]'
                        : 'bg-[#EFE8DC] text-[#4B4138]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Receipt Rows */}
        {filteredEntries.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FAF7F0] border-2 border-dashed border-[#D6CEC2] text-center text-[18px] font-semibold text-[#5E534A]">
            {t.emptyTabRecords}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredEntries.map((entry) => {
              const stage = entry.workflowStage;
              const isToReview = stage === 'to_review';
              const isNeedsChecking = stage === 'needs_checking';
              const origin = entry.entryOrigin ?? entry.auditResult.entryOrigin;
              const photoUrl = entry.auditResult.imageUrl;

              const statusText =
                stage === 'confirmed'
                  ? entry.isPrepared
                    ? t.statusPrepared
                    : t.statusConfirmed
                  : isNeedsChecking
                    ? entry.isSavedForLater
                      ? t.statusSavedLater
                      : t.statusWarning
                    : entry.isSavedForLater
                      ? t.statusSavedLater
                      : t.statusReview;

              const actionLabel = isToReview
                ? t.actionReviewDetails
                : isNeedsChecking
                  ? t.actionCheckSupplier
                  : t.actionViewReceipt;

              return (
                <div
                  key={entry.id}
                  className="p-4 sm:p-5 rounded-2xl border-2 border-[#D6CEC2] bg-[#FAF7F0] hover:bg-[#FFFDF9] transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={entry.title[language]}
                        referrerPolicy="no-referrer"
                        className="w-14 h-16 rounded-xl object-cover border-2 border-[#D6CEC2] shadow-sm shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-14 h-16 rounded-xl border-2 border-dashed border-[#CFC6B8] bg-white flex flex-col items-center justify-center gap-1 text-[#5E534A] shrink-0 px-1 text-center">
                        {origin === 'voice' ? (
                          <Mic className="w-5 h-5 text-[#26466D]" aria-hidden="true" />
                        ) : (
                          <Keyboard className="w-5 h-5 text-[#3B6B4C]" aria-hidden="true" />
                        )}
                        <span className="text-[10px] font-bold leading-tight">
                          {origin === 'voice' ? t.voiceBadgeShort : t.manualBadgeShort}
                        </span>
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-[20px] font-bold text-[#2B2520]">
                          {entry.title[language]}
                        </h2>
                        <span
                          className={`px-3 py-0.5 rounded-full text-[13px] font-extrabold ${
                            stage === 'confirmed'
                              ? 'stamp-disahkan'
                              : isNeedsChecking
                                ? 'stamp-belum'
                                : 'bg-[#DCE8F5] text-[#26466D]'
                          }`}
                        >
                          {statusText}
                        </span>
                      </div>

                      <p className="text-[15px] font-semibold text-[#5E534A] mt-1">
                        {entry.issuerOrStallName} ·{' '}
                        <span className="tabular-nums">{entry.documentDate}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-[#E4DDD0]">
                    <span className="text-[22px] font-extrabold text-[#2B2520] tabular-nums whitespace-nowrap">
                      RM {entry.amountRm.toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenEntry(entry)}
                      className={`min-h-[50px] px-5 py-2.5 rounded-full font-extrabold text-[17px] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isNeedsChecking
                          ? 'bg-[#9A3424] hover:bg-[#7D291C] text-[#FFFDF9]'
                          : isToReview
                            ? 'bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2]'
                      }`}
                    >
                      <span>{actionLabel}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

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
