import {useCallback, useEffect, useState} from 'react';
import {HeaderBar} from './components/HeaderBar';
import {DashboardScreen} from './components/DashboardScreen';
import {RecordsScreen} from './components/RecordsScreen';
import {MoneySummaryScreen} from './components/MoneySummaryScreen';
import {ProfileScreen} from './components/ProfileScreen';
import {ReceiptReviewScreen} from './components/ReceiptReviewScreen';
import {WarningScreen} from './components/WarningScreen';
import {AnnualSalesWatchScreen} from './components/AnnualSalesWatchScreen';
import {NoPhotoModal, type GuidedVoiceAnswers} from './components/NoPhotoModal';
import {SendAccountantModal} from './components/SendAccountantModal';
import {DeleteReceiptModal} from './components/DeleteReceiptModal';
import {
  FRESH_PRAWNS_SUPPLIER_SAMPLE,
  INITIAL_APPROVED_VIEWERS,
  MORNING_FISH_MARKET_SAMPLE,
  SEAFOOD_DAILY_SALES_SAMPLE,
  SQUID_COCKLES_BILL_SAMPLE,
  UNCLE_PROFILE,
  WEEKEND_SEAFOOD_SALES_SAMPLE,
} from './data/demoSamples';
import {
  UI_COPY,
  buildMoneySummarySpeechScript,
  buildProfileSpeechScript,
  buildReviewSpeechScript,
  buildWarningExplainSpeechScript,
} from './data/translations';
import type {
  AccessPermission,
  AccessRole,
  AccountingCategory,
  ApprovedViewer,
  ChitAuditResult,
  ExpenseKind,
  Language,
  LedgerEntry,
  MoneySummaryContext,
  RecordsTab,
  ScreenView,
  SupplierBusinessStatus,
  WorkflowStage,
} from './types/kira';
import {downloadBukuTunaiCsv} from './utils/exportHelpers';

const STORAGE_KEY = 'kira_hawker_entries_v7';
const VIEWERS_STORAGE_KEY = 'kira_approved_viewers_v1';

function fileToBase64(file: File): Promise<{base64: string; dataUrl: string; mimeType: string}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Invalid image encoding'));
        return;
      }
      resolve({
        base64: dataUrl.slice(commaIdx + 1),
        dataUrl,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.readAsDataURL(file);
  });
}

function makeLedgerEntry(
  audit: ChitAuditResult,
  stage: WorkflowStage,
  isConfirmed: boolean,
  isPrepared: boolean,
  isSavedForLater = false
): LedgerEntry {
  const firstItem = audit.items[0];
  const businessName = audit.businessName ?? UNCLE_PROFILE.businessName;
  return {
    id: `ledger-${audit.id}`,
    businessName,
    timestamp: new Date().toLocaleTimeString('en-MY', {hour: '2-digit', minute: '2-digit'}),
    title: audit.documentTitle,
    issuerOrStallName: audit.issuerOrStallName,
    documentDate: audit.documentDate,
    receiptRef: audit.receiptRef,
    category: firstItem?.category ?? 'SALES_REVENUE',
    lhdnCode: firstItem?.lhdnCode ?? '022',
    lhdnStatus: audit.lhdnStatus,
    workflowStage: stage,
    entryOrigin: audit.entryOrigin ?? (audit.imageUrl ? 'photo' : 'manual'),
    amountRm: audit.totalAmountRm,
    isConfirmed,
    isPrepared,
    isSavedForLater,
    auditResult: {
      ...audit,
      businessName,
      entryOrigin: audit.entryOrigin ?? (audit.imageUrl ? 'photo' : 'manual'),
      workflowStage: stage,
      isConfirmed,
      isPrepared,
      isSavedForLater,
    },
  };
}

function createInitialEntries(): LedgerEntry[] {
  return [
    makeLedgerEntry(SEAFOOD_DAILY_SALES_SAMPLE, 'to_review', false, false, false),
    makeLedgerEntry(SQUID_COCKLES_BILL_SAMPLE, 'to_review', false, false, false),
    makeLedgerEntry(FRESH_PRAWNS_SUPPLIER_SAMPLE, 'needs_checking', false, false, false),
    makeLedgerEntry(WEEKEND_SEAFOOD_SALES_SAMPLE, 'confirmed', true, false, false),
    makeLedgerEntry(MORNING_FISH_MARKET_SAMPLE, 'confirmed', true, true, false),
  ];
}

function loadSavedEntries(): LedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialEntries();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as LedgerEntry[];
    }
  } catch {
    // ignore storage errors
  }
  return createInitialEntries();
}

function loadSavedViewers(): ApprovedViewer[] {
  try {
    const raw = window.localStorage.getItem(VIEWERS_STORAGE_KEY);
    if (!raw) return INITIAL_APPROVED_VIEWERS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ApprovedViewer[];
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_APPROVED_VIEWERS;
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [screen, setScreen] = useState<ScreenView>('dashboard');
  const [recordsTab, setRecordsTab] = useState<RecordsTab>('all');
  const [entries, setEntries] = useState<LedgerEntry[]>(loadSavedEntries);
  const [approvedViewers, setApprovedViewers] = useState<ApprovedViewer[]>(loadSavedViewers);
  const [draftAudit, setDraftAudit] = useState<ChitAuditResult>(() => ({
    ...SEAFOOD_DAILY_SALES_SAMPLE,
    workflowStage: 'to_review',
    isConfirmed: false,
    isPrepared: false,
    isSavedForLater: false,
  }));
  const [warningAudit, setWarningAudit] = useState<ChitAuditResult>(() => ({
    ...FRESH_PRAWNS_SUPPLIER_SAMPLE,
    workflowStage: 'needs_checking',
    isConfirmed: false,
    isPrepared: false,
    isSavedForLater: false,
  }));
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeechKey, setActiveSpeechKey] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [showNoPhotoModal, setShowNoPhotoModal] = useState(false);
  const [noPhotoDefaultPurchase, setNoPhotoDefaultPurchase] = useState(false);
  const [shareFocusAudit, setShareFocusAudit] = useState<ChitAuditResult | null>(null);
  const [shareSummaryContext, setShareSummaryContext] = useState<MoneySummaryContext | null>(null);
  const [shareEntriesOverride, setShareEntriesOverride] = useState<LedgerEntry[] | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [deleteTargetAuditId, setDeleteTargetAuditId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore quota or private mode errors
    }
  }, [entries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEWERS_STORAGE_KEY, JSON.stringify(approvedViewers));
    } catch {
      // ignore quota or private mode errors
    }
  }, [approvedViewers]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveSpeechKey(null);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = useCallback(
    (script: string, speechKey?: string) => {
      setSpeechError(null);
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeechError(UI_COPY[language].voiceUnsupported);
        return;
      }

      if (isSpeaking && (!speechKey || activeSpeechKey === speechKey)) {
        stopSpeech();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(script);
      const voices = window.speechSynthesis.getVoices();
      const targetLangPrefixes =
        language === 'ms'
          ? ['ms-MY', 'ms', 'id-ID', 'id']
          : language === 'zh'
            ? ['zh-MY', 'zh-SG', 'zh-CN', 'zh']
            : ['en-MY', 'en-SG', 'en-GB', 'en-US', 'en'];

      let chosenVoice: SpeechSynthesisVoice | undefined;
      for (const prefix of targetLangPrefixes) {
        chosenVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix.toLowerCase()));
        if (chosenVoice) break;
      }
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang;
      } else {
        utterance.lang = language === 'ms' ? 'ms-MY' : language === 'zh' ? 'zh-CN' : 'en-MY';
      }

      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.onend = () => {
        setIsSpeaking(false);
        setActiveSpeechKey(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setActiveSpeechKey(null);
      };

      setIsSpeaking(true);
      setActiveSpeechKey(speechKey ?? null);
      window.speechSynthesis.speak(utterance);
    },
    [activeSpeechKey, isSpeaking, language, stopSpeech]
  );

  const upsertEntry = useCallback(
    (
      audit: ChitAuditResult,
      stage: WorkflowStage,
      confirmed: boolean,
      prepared: boolean,
      savedForLater = false
    ) => {
      setEntries((prev) => {
        const nextEntry = makeLedgerEntry(audit, stage, confirmed, prepared, savedForLater);
        const idx = prev.findIndex((e) => e.auditResult.id === audit.id);
        if (idx >= 0) {
          return prev.map((e, i) => (i === idx ? nextEntry : e));
        }
        return [nextEntry, ...prev];
      });
    },
    []
  );

  const handleUploadFile = async (file: File) => {
    stopSpeech();
    setErrorMessage(null);
    setIsScanning(true);

    try {
      const {base64, dataUrl, mimeType} = await fileToBase64(file);
      const res = await fetch('/api/analyze-chit', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server error (${res.status})`);
      }

      const ocrDraft: ChitAuditResult = {
        ...data,
        businessName: UNCLE_PROFILE.businessName,
        entryOrigin: 'photo',
        suggestedMoneyCategory:
          data.suggestedMoneyCategory ??
          (data.lhdnStatus === 'ACTION_SELF_BILLED' ? 'money_out' : 'money_in'),
        categoryConfirmed: false,
        imageUrl: dataUrl,
        workflowStage: 'to_review',
        isConfirmed: false,
        isPrepared: false,
        isSavedForLater: false,
      };
      setDraftAudit(ocrDraft);
      upsertEntry(ocrDraft, 'to_review', false, false, false);
      setScreen('review');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to read receipt photo.';
      setErrorMessage(msg);
    } finally {
      setIsScanning(false);
    }
  };

  const mapExpenseKindToCategory = (kind?: ExpenseKind): AccountingCategory => {
    if (kind === 'rent') return 'OTHER_EXPENSE_RENT';
    if (kind === 'utilities') return 'OTHER_EXPENSE_UTILITIES';
    if (kind === 'wages') return 'OTHER_EXPENSE_WAGES';
    if (kind === 'supplies') return 'OTHER_EXPENSE_SUPPLIES';
    return 'COST_OF_FOOD_SUPPLIES';
  };

  const handleCompleteGuidedVoice = (answers: GuidedVoiceAnswers) => {
    stopSpeech();
    setErrorMessage(null);
    const today = new Date().toISOString().slice(0, 10);
    const uniqueSuffix = String(Date.now()).slice(-4);
    const isSale = answers.txType === 'sale';
    const itemCategory: AccountingCategory = isSale
      ? 'SALES_REVENUE'
      : mapExpenseKindToCategory(answers.expenseKind);

    const voiceDraft: ChitAuditResult = {
      id: `voice-${Date.now()}`,
      businessName: UNCLE_PROFILE.businessName,
      sourceType: 'custom_text',
      entryOrigin: 'voice',
      expenseKind: isSale ? undefined : answers.expenseKind,
      suggestedMoneyCategory: isSale ? 'money_in' : 'money_out',
      categoryConfirmed: false,
      documentTitle: {
        en: answers.itemDescription,
        ms: answers.itemDescription,
        zh: answers.itemDescription,
      },
      issuerOrStallName: answers.partyName,
      documentDate: today,
      receiptRef: `VOX-${uniqueSuffix}`,
      lhdnStatus: isSale ? 'SAFE_CONSOLIDATED' : 'ACTION_SELF_BILLED',
      invoiceTypeCode: isSale ? '01' : '11',
      invoiceTypeName: isSale
        ? {en: 'Monthly Sales Record', ms: 'Rekod Jualan Bulanan', zh: '月度销售记录'}
        : {en: 'Purchase Review', ms: 'Semakan Pembelian', zh: '采购单核对'},
      ruleSummary: isSale
        ? {
            en: 'Voice entry — no photo attached. Check details and confirm.',
            ms: 'Input suara — tiada foto dilampirkan. Semak dan sahkan.',
            zh: '语音记录 — 未附照片。核对明细后点击确认。',
          }
        : {
            en: 'This supplier may not issue e-Invoices. Check the supplier type before preparing a record.',
            ms: 'Pembekal ini mungkin tidak mengeluarkan e-Invois. Semak jenis pembekal sebelum menyediakan rekod.',
            zh: '这位供应商可能不开具电子发票。准备记录前请先确认供应商类型。',
          },
      actionStep: {
        en: 'Review details and confirm.',
        ms: 'Semak butiran dan sahkan.',
        zh: '核对明细并确认。',
      },
      totalAmountRm: answers.amountRm,
      workflowStage: 'to_review',
      isConfirmed: false,
      isPrepared: false,
      isSavedForLater: false,
      items: [
        {
          id: `voice-item-${Date.now()}`,
          originalDialectText: answers.itemDescription,
          translatedName: {
            en: answers.itemDescription,
            ms: answers.itemDescription,
            zh: answers.itemDescription,
          },
          dialectNote: {
            en: 'Voice entry',
            ms: 'Input suara',
            zh: '语音输入',
          },
          quantityDisplay: '1',
          quantityNumeric: 1,
          unitPriceRm: answers.amountRm,
          totalRm: answers.amountRm,
          category: itemCategory,
          lhdnCode: isSale ? '022' : '001',
          lhdnCodeLabel: isSale
            ? {en: 'Food & Drink (022)', ms: 'Makanan & Minuman (022)', zh: '餐饮服务 (022)'}
            : {en: 'Raw Ingredients (001)', ms: 'Bahan Mentah (001)', zh: '食品原料 (001)'},
        },
      ],
      analyzedAtIso: new Date().toISOString(),
    };

    setDraftAudit(voiceDraft);
    upsertEntry(voiceDraft, 'to_review', false, false, false);
    setShowNoPhotoModal(false);
    setScreen('review');
  };

  const handleSelectManualEntry = (expenseKind?: ExpenseKind) => {
    stopSpeech();
    setErrorMessage(null);
    const today = new Date().toISOString().slice(0, 10);
    const uniqueSuffix = String(Date.now()).slice(-4);
    const isPurchase = Boolean(expenseKind);

    const manualDraft: ChitAuditResult = {
      id: `manual-${Date.now()}`,
      businessName: UNCLE_PROFILE.businessName,
      sourceType: 'custom_text',
      entryOrigin: 'manual',
      expenseKind,
      suggestedMoneyCategory: isPurchase ? 'money_out' : 'unsure',
      categoryConfirmed: false,
      documentTitle: {
        en: isPurchase ? 'Other Stall Expense' : 'Manual Receipt Entry',
        ms: isPurchase ? 'Perbelanjaan Gerai Lain' : 'Rekod Resit Manual',
        zh: isPurchase ? '其他摊位开销' : '手动单据记录',
      },
      issuerOrStallName: isPurchase ? 'Stall Expense / Bill' : UNCLE_PROFILE.businessName,
      documentDate: today,
      receiptRef: `MAN-${uniqueSuffix}`,
      lhdnStatus: isPurchase ? 'ACTION_SELF_BILLED' : 'SAFE_CONSOLIDATED',
      invoiceTypeCode: isPurchase ? '11' : '01',
      invoiceTypeName: isPurchase
        ? {en: 'Purchase Review', ms: 'Semakan Pembelian', zh: '采购单核对'}
        : {en: 'Monthly Sales Record', ms: 'Rekod Jualan Bulanan', zh: '月度销售记录'},
      ruleSummary: {
        en: 'Manual entry — no photo attached.',
        ms: 'Input manual — tiada foto dilampirkan.',
        zh: '手动输入 — 未附收据照片。',
      },
      actionStep: {
        en: 'Enter receipt details and confirm.',
        ms: 'Masukkan butiran resit dan sahkan.',
        zh: '填写单据明细并确认。',
      },
      totalAmountRm: 0,
      workflowStage: 'to_review',
      isConfirmed: false,
      isPrepared: false,
      isSavedForLater: false,
      items: [
        {
          id: `manual-item-${Date.now()}`,
          originalDialectText: 'Manual item',
          translatedName: {
            en: isPurchase ? 'Rent / Utilities / Wages / Supplies' : 'Seafood Dish / Order',
            ms: isPurchase ? 'Sewa / Utiliti / Gaji / Bekalan' : 'Hidangan Makanan Laut',
            zh: isPurchase ? '租金 / 水电 / 薪水 / 耗材' : '海鲜餐点',
          },
          dialectNote: {
            en: 'Manual entry',
            ms: 'Input manual',
            zh: '手动输入',
          },
          quantityDisplay: '1',
          quantityNumeric: 1,
          unitPriceRm: 0,
          totalRm: 0,
          category: isPurchase ? mapExpenseKindToCategory(expenseKind) : 'SALES_REVENUE',
          lhdnCode: isPurchase ? '001' : '022',
          lhdnCodeLabel: isPurchase
            ? {en: 'Raw Ingredients (001)', ms: 'Bahan Mentah (001)', zh: '食品原料 (001)'}
            : {en: 'Food & Drink (022)', ms: 'Makanan & Minuman (022)', zh: '餐饮服务 (022)'},
        },
      ],
      analyzedAtIso: new Date().toISOString(),
    };

    setDraftAudit(manualDraft);
    upsertEntry(manualDraft, 'to_review', false, false, false);
    setShowNoPhotoModal(false);
    setScreen('review');
  };

  const handleUpdateDraft = (updated: ChitAuditResult) => {
    setDraftAudit(updated);
    upsertEntry(
      updated,
      updated.workflowStage ?? 'to_review',
      Boolean(updated.isConfirmed),
      Boolean(updated.isPrepared),
      Boolean(updated.isSavedForLater)
    );
  };

  const handleConfirmDetails = () => {
    if (!draftAudit.categoryConfirmed) return;
    stopSpeech();
    if (draftAudit.lhdnStatus === 'ACTION_SELF_BILLED') {
      const forSupplierCheck: ChitAuditResult = {
        ...draftAudit,
        workflowStage: 'needs_checking',
        isConfirmed: false,
        isPrepared: false,
        isSavedForLater: false,
      };
      setDraftAudit(forSupplierCheck);
      setWarningAudit(forSupplierCheck);
      upsertEntry(forSupplierCheck, 'needs_checking', false, false, false);
      setScreen('warning');
      return;
    }

    const confirmed: ChitAuditResult = {
      ...draftAudit,
      workflowStage: 'confirmed',
      isConfirmed: true,
      isSavedForLater: false,
    };
    setDraftAudit(confirmed);
    upsertEntry(confirmed, 'confirmed', true, Boolean(confirmed.isPrepared), false);
  };

  const handleSaveForLaterFromReview = () => {
    stopSpeech();
    const saved: ChitAuditResult = {
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isPrepared: false,
      isSavedForLater: true,
    };
    setDraftAudit(saved);
    upsertEntry(saved, 'to_review', false, false, true);
  };

  const handleSaveForLaterFromWarning = () => {
    stopSpeech();
    const saved: ChitAuditResult = {
      ...warningAudit,
      workflowStage: 'needs_checking',
      isConfirmed: false,
      isPrepared: false,
      isSavedForLater: true,
    };
    setWarningAudit(saved);
    upsertEntry(saved, 'needs_checking', false, false, true);
  };

  const handlePrepareRecord = () => {
    stopSpeech();
    const prepared: ChitAuditResult = {
      ...warningAudit,
      workflowStage: 'confirmed',
      isConfirmed: true,
      isPrepared: true,
      isSavedForLater: false,
    };
    setWarningAudit(prepared);
    upsertEntry(prepared, 'confirmed', true, true, false);
  };

  const handleSaveConfirmedExpense = () => {
    stopSpeech();
    const savedConfirmed: ChitAuditResult = {
      ...warningAudit,
      workflowStage: 'confirmed',
      isConfirmed: true,
      isPrepared: false,
      isSavedForLater: false,
    };
    setWarningAudit(savedConfirmed);
    upsertEntry(savedConfirmed, 'confirmed', true, false, false);
  };

  const handleSelectSupplierBusiness = (status: SupplierBusinessStatus) => {
    const updated: ChitAuditResult = {
      ...warningAudit,
      supplierBusinessStatus: status,
    };
    setWarningAudit(updated);
    upsertEntry(
      updated,
      updated.workflowStage ?? 'needs_checking',
      Boolean(updated.isConfirmed),
      Boolean(updated.isPrepared),
      Boolean(updated.isSavedForLater)
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetAuditId) return;
    stopSpeech();
    setEntries((prev) => prev.filter((e) => e.auditResult.id !== deleteTargetAuditId));
    setDeleteTargetAuditId(null);
    setScreen('records');
  };

  const handleAddViewer = (
    role: AccessRole,
    memberId: string,
    permission: AccessPermission
  ) => {
    const newViewer: ApprovedViewer = {
      id: `viewer-${Date.now()}`,
      role,
      memberId,
      permission,
    };
    setApprovedViewers((prev) => [newViewer, ...prev]);
  };

  const handleChangeViewerPermission = (id: string, permission: AccessPermission) => {
    setApprovedViewers((prev) =>
      prev.map((viewer) => (viewer.id === id ? {...viewer, permission} : viewer))
    );
  };

  const handleRemoveViewer = (id: string) => {
    setApprovedViewers((prev) => prev.filter((viewer) => viewer.id !== id));
  };

  const handleOpenRecords = (tab: RecordsTab) => {
    stopSpeech();
    setRecordsTab(tab);
    setScreen('records');
  };

  const handleNavigateDashboard = () => {
    stopSpeech();
    setScreen('dashboard');
  };

  const handleOpenProfile = () => {
    stopSpeech();
    setScreen('profile');
  };

  const handleOpenMoneySummary = () => {
    stopSpeech();
    setScreen('money_summary');
  };

  const handleOpenAnnualSales = () => {
    stopSpeech();
    setScreen('annual_sales');
  };

  const handleAskAccountantFromAnnual = () => {
    setShareSummaryContext(null);
    setShareEntriesOverride(null);
    setShareFocusAudit(null);
    setShowShareModal(true);
  };

  const handleOpenEntry = (entry: LedgerEntry) => {
    stopSpeech();
    if (
      entry.workflowStage === 'needs_checking' ||
      (entry.lhdnStatus === 'ACTION_SELF_BILLED' && entry.workflowStage === 'confirmed')
    ) {
      setWarningAudit(entry.auditResult);
      setScreen('warning');
    } else {
      setDraftAudit(entry.auditResult);
      setScreen('review');
    }
  };

  const handleChangeLanguage = (nextLang: Language) => {
    stopSpeech();
    setLanguage(nextLang);
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F7F3EA] text-[#2B2520] overflow-x-hidden">
      {/* Quiet Warm Cream Paper Backdrop with Soft Botanical & Kopitiam Border Watercolor */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img
          src="/src/assets/images/botanical_kopi_border_wash_1795930168595.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-[#F7F3EA]/15" />
      </div>

      <HeaderBar
        language={language}
        activeScreen={screen}
        onChangeLanguage={handleChangeLanguage}
        onNavigateDashboard={handleNavigateDashboard}
        onOpenRecords={handleOpenRecords}
        onOpenProfile={handleOpenProfile}
      />

      <main className="relative z-10 flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {screen === 'dashboard' && (
          <DashboardScreen
            language={language}
            entries={entries}
            isScanning={isScanning}
            errorMessage={errorMessage}
            onUploadFile={handleUploadFile}
            onOpenNoPhoto={() => {
              setNoPhotoDefaultPurchase(false);
              setShowNoPhotoModal(true);
            }}
            onOpenToReview={() => handleOpenRecords('to_review')}
            onOpenNeedsChecking={() => handleOpenRecords('needs_checking')}
            onOpenMoneySummary={handleOpenMoneySummary}
            onOpenAnnualSales={handleOpenAnnualSales}
          />
        )}

        {screen === 'records' && (
          <RecordsScreen
            language={language}
            entries={entries}
            activeTab={recordsTab}
            onSelectTab={setRecordsTab}
            onOpenEntry={handleOpenEntry}
            onOpenMoneySummary={handleOpenMoneySummary}
            onBackDashboard={handleNavigateDashboard}
          />
        )}

        {screen === 'money_summary' && (
          <MoneySummaryScreen
            language={language}
            entries={entries}
            isScanning={isScanning}
            isSpeaking={isSpeaking}
            speechError={speechError}
            onToggleSpeak={(periodLabel, moneyInRm, moneyOutRm, moneyLeftRm, notCountedCount) =>
              speakText(
                buildMoneySummarySpeechScript(
                  periodLabel,
                  moneyInRm,
                  moneyOutRm,
                  moneyLeftRm,
                  notCountedCount,
                  language
                )
              )
            }
            onUploadFile={handleUploadFile}
            onOpenNoPhotoWithExpenses={() => {
              setNoPhotoDefaultPurchase(true);
              setShowNoPhotoModal(true);
            }}
            onOpenEntry={handleOpenEntry}
            onOpenToReview={() => handleOpenRecords('to_review')}
            onOpenSendSummary={(context, periodEntries) => {
              setShareFocusAudit(null);
              setShareSummaryContext(context);
              setShareEntriesOverride(periodEntries);
              setShowShareModal(true);
            }}
            onBackDashboard={handleNavigateDashboard}
          />
        )}

        {screen === 'annual_sales' && (
          <AnnualSalesWatchScreen
            language={language}
            entries={entries}
            isSpeaking={isSpeaking}
            activeSpeechKey={activeSpeechKey}
            speechError={speechError}
            onListenWhy={(speechKey, script) => speakText(script, speechKey)}
            onAskAccountant={handleAskAccountantFromAnnual}
            onBackDashboard={handleNavigateDashboard}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            language={language}
            approvedViewers={approvedViewers}
            isSpeaking={isSpeaking}
            speechError={speechError}
            onToggleSpeak={() =>
              speakText(
                buildProfileSpeechScript(
                  UNCLE_PROFILE.name,
                  UNCLE_PROFILE.businessName,
                  UNCLE_PROFILE.phone,
                  UNCLE_PROFILE.kiraId,
                  approvedViewers.length,
                  language
                )
              )
            }
            onAddViewer={handleAddViewer}
            onChangeViewerPermission={handleChangeViewerPermission}
            onRemoveViewer={handleRemoveViewer}
          />
        )}

        {screen === 'review' && (
          <ReceiptReviewScreen
            language={language}
            draftAudit={draftAudit}
            isSpeaking={isSpeaking}
            speechError={speechError}
            onUpdateDraft={handleUpdateDraft}
            onToggleSpeak={() => speakText(buildReviewSpeechScript(draftAudit, language))}
            onConfirmDetails={handleConfirmDetails}
            onSaveForLater={handleSaveForLaterFromReview}
            onOpenSendAccountant={() => {
              setShareSummaryContext(null);
              setShareEntriesOverride(null);
              setShareFocusAudit(draftAudit);
              setShowShareModal(true);
            }}
            onRequestDelete={() => setDeleteTargetAuditId(draftAudit.id)}
            onBackRecords={() =>
              handleOpenRecords(draftAudit.workflowStage === 'confirmed' ? 'confirmed' : 'to_review')
            }
          />
        )}

        {screen === 'warning' && (
          <WarningScreen
            language={language}
            audit={warningAudit}
            isSpeaking={isSpeaking}
            speechError={speechError}
            onToggleSpeak={() => speakText(buildWarningExplainSpeechScript(warningAudit, language))}
            onSelectSupplierBusiness={handleSelectSupplierBusiness}
            onPrepareRecord={handlePrepareRecord}
            onSaveConfirmedExpense={handleSaveConfirmedExpense}
            onSaveForLater={handleSaveForLaterFromWarning}
            onOpenSendAccountant={() => {
              setShareSummaryContext(null);
              setShareEntriesOverride(null);
              setShareFocusAudit(warningAudit);
              setShowShareModal(true);
            }}
            onRequestDelete={() => setDeleteTargetAuditId(warningAudit.id)}
            onBackNeedsChecking={() =>
              handleOpenRecords(
                warningAudit.workflowStage === 'confirmed' ? 'confirmed' : 'needs_checking'
              )
            }
          />
        )}
      </main>

      {showNoPhotoModal && (
        <NoPhotoModal
          language={language}
          defaultPurchaseMode={noPhotoDefaultPurchase}
          onClose={() => {
            setShowNoPhotoModal(false);
            setNoPhotoDefaultPurchase(false);
          }}
          onSelectManual={handleSelectManualEntry}
          onCompleteVoice={handleCompleteGuidedVoice}
        />
      )}

      {deleteTargetAuditId && (
        <DeleteReceiptModal
          language={language}
          onCancel={() => setDeleteTargetAuditId(null)}
          onConfirmDelete={handleConfirmDelete}
        />
      )}

      {showShareModal && (
        <SendAccountantModal
          language={language}
          entries={shareEntriesOverride ?? entries}
          focusAudit={shareFocusAudit}
          summaryContext={shareSummaryContext}
          onDownloadCsv={() =>
            downloadBukuTunaiCsv(shareEntriesOverride ?? entries, shareFocusAudit, language)
          }
          onClose={() => {
            setShowShareModal(false);
            setShareSummaryContext(null);
            setShareEntriesOverride(null);
          }}
        />
      )}
    </div>
  );
}
