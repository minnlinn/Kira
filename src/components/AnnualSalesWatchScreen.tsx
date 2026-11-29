import {ArrowLeft} from 'lucide-react';
import type {Language, LedgerEntry} from '../types/kira';
import {UI_COPY} from '../data/translations';
import {
  AnnualSalesWatchCard,
  computeAnnualConfirmedSales,
} from './AnnualSalesWatchCard';

interface AnnualSalesWatchScreenProps {
  language: Language;
  entries: LedgerEntry[];
  isSpeaking: boolean;
  activeSpeechKey: string | null;
  speechError: string | null;
  onListenWhy: (speechKey: 'annual_why_einvoice' | 'annual_why_sst', script: string) => void;
  onAskAccountant: () => void;
  onBackDashboard: () => void;
}

export function AnnualSalesWatchScreen({
  language,
  entries,
  isSpeaking,
  activeSpeechKey,
  speechError,
  onListenWhy,
  onAskAccountant,
  onBackDashboard,
}: AnnualSalesWatchScreenProps) {
  const t = UI_COPY[language];
  const annualSalesRm = computeAnnualConfirmedSales(entries);

  return (
    <div className="flex flex-col gap-5 max-w-3xl mx-auto w-full">
      <div>
        <button
          type="button"
          onClick={onBackDashboard}
          className="min-h-[48px] px-5 py-2 rounded-full bg-[#FFFDF9] border-2 border-[#D6CEC2] hover:bg-[#F4EDE2] text-[#2B2520] font-bold text-[17px] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.backDashboard}</span>
        </button>
      </div>

      {speechError && (
        <p className="text-[16px] font-semibold text-[#9A3424]" role="status">
          {speechError}
        </p>
      )}

      <AnnualSalesWatchCard
        language={language}
        annualSalesRm={annualSalesRm}
        activeSpeechKey={activeSpeechKey}
        isSpeaking={isSpeaking}
        onListenWhy={onListenWhy}
        onAskAccountant={onAskAccountant}
      />

      <p className="text-center text-[15px] font-semibold text-[#5E534A]">
        {t.annualWatchGuidanceOnlyFooter}
      </p>
    </div>
  );
}
