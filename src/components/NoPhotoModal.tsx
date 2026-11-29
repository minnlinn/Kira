import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Keyboard,
  Mic,
  MicOff,
  X,
} from 'lucide-react';
import type {ExpenseKind, Language} from '../types/kira';
import {UI_COPY} from '../data/translations';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface GuidedVoiceAnswers {
  txType: 'sale' | 'purchase';
  expenseKind?: ExpenseKind;
  amountRm: number;
  itemDescription: string;
  partyName: string;
}

interface NoPhotoModalProps {
  language: Language;
  defaultPurchaseMode?: boolean;
  onClose: () => void;
  onSelectManual: (expenseKind?: ExpenseKind) => void;
  onCompleteVoice: (answers: GuidedVoiceAnswers) => void;
}

function parseSpokenAmount(text: string): string {
  const match = text.replace(/,/g, '').match(/\d+(\.\d{1,2})?/);
  return match ? match[0] : '';
}

export function NoPhotoModal({
  language,
  defaultPurchaseMode = false,
  onClose,
  onSelectManual,
  onCompleteVoice,
}: NoPhotoModalProps) {
  const t = UI_COPY[language];
  const [mode, setMode] = useState<'choose' | 'voice'>('choose');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [txType, setTxType] = useState<'sale' | 'purchase'>(
    defaultPurchaseMode ? 'purchase' : 'sale'
  );
  const [expenseKind, setExpenseKind] = useState<ExpenseKind>('ingredients');
  const [showExpenseKinds, setShowExpenseKinds] = useState<boolean>(defaultPurchaseMode);
  const [amountInput, setAmountInput] = useState('');
  const [itemText, setItemText] = useState('');
  const [partyText, setPartyText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setMicSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setIsListening(false);
  };

  const toggleMicForCurrentStep = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setMicSupported(false);
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.lang = language === 'ms' ? 'ms-MY' : language === 'zh' ? 'zh-CN' : 'en-MY';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript + ' ';
      }
      const spoken = combined.trim();
      if (!spoken) return;

      if (step === 1) {
        const lower = spoken.toLowerCase();
        if (
          lower.includes('purchase') ||
          lower.includes('buy') ||
          lower.includes('beli') ||
          lower.includes('supplier') ||
          lower.includes('pembekal') ||
          lower.includes('买') ||
          lower.includes('采购')
        ) {
          setTxType('purchase');
        } else if (
          lower.includes('sale') ||
          lower.includes('sell') ||
          lower.includes('jual') ||
          lower.includes('customer') ||
          lower.includes('卖') ||
          lower.includes('销售')
        ) {
          setTxType('sale');
        }
      } else if (step === 2) {
        const num = parseSpokenAmount(spoken);
        if (num) setAmountInput(num);
      } else if (step === 3) {
        setItemText(spoken);
      } else if (step === 4) {
        setPartyText(spoken);
      }
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleNext = () => {
    stopListening();
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleBack = () => {
    stopListening();
    if (step > 1) {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    } else {
      setMode('choose');
    }
  };

  const handleFinish = () => {
    stopListening();
    const parsedAmount = parseFloat(amountInput);
    onCompleteVoice({
      txType,
      expenseKind: txType === 'purchase' ? expenseKind : undefined,
      amountRm: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0,
      itemDescription:
        itemText.trim() || (txType === 'sale' ? 'Hawker Food & Drink' : 'Market Ingredients'),
      partyName:
        partyText.trim() || (txType === 'sale' ? t.voiceQ4QuickSale : t.voiceQ4QuickPurchase),
    });
  };

  const canProceed =
    step === 1 ||
    (step === 2 && parseFloat(amountInput) > 0) ||
    (step === 3 && itemText.trim().length > 0) ||
    step === 4;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2520]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="no-photo-modal-title"
    >
      <div className="diary-card w-full max-w-xl p-6 sm:p-7 flex flex-col gap-5 bg-[#FFFDF9]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="no-photo-modal-title" className="text-[24px] font-bold text-[#2B2520]">
              {mode === 'choose' ? t.noPhotoTitle : t.speakTransactionBtn}
            </h2>
            <p className="text-[16px] font-medium text-[#5E534A] mt-1">
              {mode === 'choose'
                ? t.noPhotoSub
                : `${t.voiceStepLabel} ${step} ${t.voiceOfLabel}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            aria-label={t.closeModalBtn}
            className="min-w-[44px] min-h-[44px] rounded-full border border-[#D6CEC2] bg-[#FAF7F0] hover:bg-[#EFE8DC] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-[#2B2520]" aria-hidden="true" />
          </button>
        </div>

        {mode === 'choose' ? (
          <div className="grid grid-cols-1 gap-3.5">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setMode('voice');
              }}
              className="text-left p-5 rounded-2xl border-2 border-[#A7C0DC] bg-[#DCE8F5]/75 hover:bg-[#DCE8F5] transition-colors flex items-center gap-4 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-[#26466D] text-[#FFFDF9] flex items-center justify-center shrink-0">
                <Mic className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[20px] font-extrabold text-[#2B2520]">
                  {t.speakTransactionBtn}
                </div>
                <div className="text-[15px] font-semibold text-[#4B4138]">
                  {t.speakTransactionSub}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectManual(defaultPurchaseMode ? expenseKind : undefined)}
              className="text-left p-5 rounded-2xl border-2 border-[#D6CEC2] bg-[#FAF7F0] hover:bg-[#EFE8DC] transition-colors flex items-center gap-4 cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-[#3B6B4C] text-[#FFFDF9] flex items-center justify-center shrink-0">
                <Keyboard className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[20px] font-extrabold text-[#2B2520]">{t.typeMyselfBtn}</div>
                <div className="text-[15px] font-semibold text-[#4B4138]">{t.typeMyselfSub}</div>
              </div>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Step Progress Dots */}
            <div className="flex items-center gap-2" aria-hidden="true">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className={`h-2.5 flex-1 rounded-full ${
                    num <= step ? 'bg-[#3B6B4C]' : 'bg-[#E4DDD0]'
                  }`}
                />
              ))}
            </div>

            {step === 1 && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#2B2520]">{t.voiceQ1}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={txType === 'sale'}
                    onClick={() => setTxType('sale')}
                    className={`min-h-[60px] px-5 py-3 rounded-2xl font-extrabold text-[18px] border-2 transition-colors cursor-pointer ${
                      txType === 'sale'
                        ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                        : 'bg-[#FAF7F0] text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {t.voiceQ1Sale}
                  </button>
                  <button
                    type="button"
                    aria-pressed={txType === 'purchase'}
                    onClick={() => setTxType('purchase')}
                    className={`min-h-[60px] px-5 py-3 rounded-2xl font-extrabold text-[18px] border-2 transition-colors cursor-pointer ${
                      txType === 'purchase'
                        ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                        : 'bg-[#FAF7F0] text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {t.voiceQ1Purchase}
                  </button>
                </div>

                {txType === 'purchase' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowExpenseKinds((prev) => !prev)}
                      className="text-[14px] font-bold text-[#26466D] underline underline-offset-4 cursor-pointer"
                    >
                      {t.moreExpenseTypesToggle}
                    </button>

                    {showExpenseKinds && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {(
                          [
                            {key: 'ingredients', label: t.expenseKindIngredients},
                            {key: 'rent', label: t.expenseKindRent},
                            {key: 'utilities', label: t.expenseKindUtilities},
                            {key: 'wages', label: t.expenseKindWages},
                            {key: 'supplies', label: t.expenseKindSupplies},
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setExpenseKind(opt.key)}
                            className={`px-3.5 py-1.5 rounded-full text-[14px] font-bold border cursor-pointer ${
                              expenseKind === opt.key
                                ? 'bg-[#26466D] text-[#FFFDF9] border-[#26466D]'
                                : 'bg-[#FAF7F0] text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#2B2520]">{t.voiceQ2}</h3>
                <div className="flex items-center gap-3">
                  <span className="text-[26px] font-extrabold text-[#5E534A]">RM</span>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={t.voiceQ2Placeholder}
                    className="flex-1 min-h-[58px] px-4 py-2 rounded-2xl border-2 border-[#CFC6B8] bg-white text-[26px] font-extrabold text-[#2B2520] tabular-nums"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#2B2520]">{t.voiceQ3}</h3>
                <input
                  type="text"
                  value={itemText}
                  onChange={(e) => setItemText(e.target.value)}
                  placeholder={t.voiceQ3Placeholder}
                  className="w-full min-h-[56px] px-4 py-2 rounded-2xl border-2 border-[#CFC6B8] bg-white text-[20px] font-semibold text-[#2B2520]"
                />
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#2B2520]">{t.voiceQ4}</h3>
                <input
                  type="text"
                  value={partyText}
                  onChange={(e) => setPartyText(e.target.value)}
                  placeholder={
                    txType === 'sale' ? t.voiceQ4PlaceholderSale : t.voiceQ4PlaceholderPurchase
                  }
                  className="w-full min-h-[56px] px-4 py-2 rounded-2xl border-2 border-[#CFC6B8] bg-white text-[20px] font-semibold text-[#2B2520]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPartyText(txType === 'sale' ? t.voiceQ4QuickSale : t.voiceQ4QuickPurchase)
                  }
                  className="self-start px-4 py-2 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] border border-[#D6CEC2] text-[15px] font-bold text-[#2B2520] cursor-pointer"
                >
                  {txType === 'sale' ? t.voiceQ4QuickSale : t.voiceQ4QuickPurchase}
                </button>
              </div>
            )}

            {/* Voice Mic Action for Current Question */}
            {micSupported ? (
              <button
                type="button"
                onClick={toggleMicForCurrentStep}
                className={`w-full min-h-[54px] px-5 py-2.5 rounded-full font-bold text-[18px] inline-flex items-center justify-center gap-2.5 border-2 transition-colors cursor-pointer ${
                  isListening
                    ? 'stamp-belum'
                    : 'bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-[#A7C0DC]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.voiceStopBtn}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.voiceStartBtn}</span>
                  </>
                )}
              </button>
            ) : (
              <p className="text-[14px] font-semibold text-[#5E534A]">{t.voiceUnsupportedHint}</p>
            )}

            {isListening && (
              <p className="text-[15px] font-bold text-[#245536] text-center" role="status">
                {t.voiceListening}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E4DDD0]">
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[54px] px-5 py-2.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[17px] inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.voiceBackBtn}</span>
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!canProceed}
                  className="min-h-[54px] px-7 py-2.5 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[18px] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{t.voiceNextBtn}</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="min-h-[54px] px-7 py-2.5 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[18px] inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.voiceFinishBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
