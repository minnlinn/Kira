import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Keyboard,
  Mic,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  AccountingCategory,
  ChitAuditResult,
  ChitLineItem,
  ExpenseKind,
  Language,
} from '../types/kira';
import {LHDN_GUIDANCE_URL, UI_COPY} from '../data/translations';
import {FloralLeafAccent} from './HawkerLineArt';

interface ReceiptReviewScreenProps {
  language: Language;
  draftAudit: ChitAuditResult;
  isSpeaking: boolean;
  speechError: string | null;
  onUpdateDraft: (updated: ChitAuditResult) => void;
  onToggleSpeak: () => void;
  onConfirmDetails: () => void;
  onSaveForLater: () => void;
  onOpenSendAccountant: () => void;
  onRequestDelete: () => void;
  onBackRecords: () => void;
}

export function ReceiptReviewScreen({
  language,
  draftAudit,
  isSpeaking,
  speechError,
  onUpdateDraft,
  onToggleSpeak,
  onConfirmDetails,
  onSaveForLater,
  onOpenSendAccountant,
  onRequestDelete,
  onBackRecords,
}: ReceiptReviewScreenProps) {
  const t = UI_COPY[language];
  const isConfirmedSale =
    draftAudit.workflowStage === 'confirmed' && draftAudit.lhdnStatus === 'SAFE_CONSOLIDATED';

  const currentStep = isConfirmedSale ? 3 : 2;
  const isManualNoPhoto = !draftAudit.imageUrl && draftAudit.entryOrigin === 'manual';

  const [isEditing, setIsEditing] = useState<boolean>(isManualNoPhoto && !isConfirmedSale);
  const [showExpenseKinds, setShowExpenseKinds] = useState<boolean>(
    Boolean(draftAudit.expenseKind && draftAudit.expenseKind !== 'ingredients')
  );

  useEffect(() => {
    setIsEditing(!draftAudit.imageUrl && draftAudit.entryOrigin === 'manual' && !isConfirmedSale);
    setShowExpenseKinds(
      Boolean(draftAudit.expenseKind && draftAudit.expenseKind !== 'ingredients')
    );
  }, [
    draftAudit.id,
    draftAudit.imageUrl,
    draftAudit.entryOrigin,
    draftAudit.expenseKind,
    isConfirmedSale,
  ]);

  const recalcTotal = (items: ChitLineItem[]) =>
    Number(items.reduce((sum, item) => sum + (Number(item.totalRm) || 0), 0).toFixed(2));

  const handleItemChange = (
    idx: number,
    field: 'name' | 'qty' | 'totalRm',
    value: string
  ) => {
    const nextItems = draftAudit.items.map((item, i) => {
      if (i !== idx) return item;
      if (field === 'name') {
        return {
          ...item,
          translatedName: {
            ...item.translatedName,
            [language]: value,
          },
        };
      }
      if (field === 'qty') {
        const parsedQty = parseFloat(value);
        return {
          ...item,
          quantityDisplay: value,
          quantityNumeric: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : item.quantityNumeric,
        };
      }
      const parsedAmount = parseFloat(value);
      const safeAmount = Number.isFinite(parsedAmount) && parsedAmount >= 0 ? parsedAmount : 0;
      return {
        ...item,
        totalRm: safeAmount,
        unitPriceRm: item.quantityNumeric > 0 ? safeAmount / item.quantityNumeric : safeAmount,
      };
    });

    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      items: nextItems,
      totalAmountRm: recalcTotal(nextItems),
    });
  };

  const handleAddItem = () => {
    const isSale = draftAudit.lhdnStatus === 'SAFE_CONSOLIDATED';
    const newItem: ChitLineItem = {
      id: `custom-item-${Date.now()}`,
      originalDialectText: 'Added manually',
      translatedName: {en: 'New Item', ms: 'Item Baharu', zh: '新增项目'},
      dialectNote: {en: 'Edited', ms: 'Disunting', zh: '已修改'},
      quantityDisplay: '1',
      quantityNumeric: 1,
      unitPriceRm: 0,
      totalRm: 0,
      category: isSale ? 'SALES_REVENUE' : 'COST_OF_FOOD_SUPPLIES',
      lhdnCode: isSale ? '022' : '001',
      lhdnCodeLabel: isSale
        ? {en: 'Food & Drink (022)', ms: 'Makanan & Minuman (022)', zh: '餐饮服务 (022)'}
        : {en: 'Raw Ingredients (001)', ms: 'Bahan Mentah (001)', zh: '食品原料 (001)'},
    };
    const nextItems = [...draftAudit.items, newItem];
    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      items: nextItems,
      totalAmountRm: recalcTotal(nextItems),
    });
  };

  const handleRemoveItem = (idx: number) => {
    const nextItems = draftAudit.items.filter((_, i) => i !== idx);
    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      items: nextItems,
      totalAmountRm: recalcTotal(nextItems),
    });
  };

  const handleTypeChange = (type: 'SAFE_CONSOLIDATED' | 'ACTION_SELF_BILLED') => {
    const isSale = type === 'SAFE_CONSOLIDATED';
    const nextItems = draftAudit.items.map((item) => ({
      ...item,
      category: (isSale ? 'SALES_REVENUE' : 'COST_OF_FOOD_SUPPLIES') as AccountingCategory,
      lhdnCode: (isSale ? '022' : '001') as '022' | '001',
    }));
    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      lhdnStatus: type,
      invoiceTypeCode: isSale ? '01' : '11',
      expenseKind: isSale ? undefined : draftAudit.expenseKind ?? 'ingredients',
      items: nextItems,
    });
  };

  const handleExpenseKindChange = (kind: ExpenseKind) => {
    const catMap: Record<ExpenseKind, AccountingCategory> = {
      ingredients: 'COST_OF_FOOD_SUPPLIES',
      rent: 'OTHER_EXPENSE_RENT',
      utilities: 'OTHER_EXPENSE_UTILITIES',
      wages: 'OTHER_EXPENSE_WAGES',
      supplies: 'OTHER_EXPENSE_SUPPLIES',
    };
    const nextCategory = catMap[kind];
    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      expenseKind: kind,
      items: draftAudit.items.map((item) => ({
        ...item,
        category: nextCategory,
        lhdnCode: '001',
      })),
    });
  };

  const handleConfirmMoneyDirection = (direction: 'money_in' | 'money_out') => {
    const isSale = direction === 'money_in';
    const nextItems = draftAudit.items.map((item) => {
      if (!isSale && item.category.startsWith('OTHER_EXPENSE_')) {
        return item;
      }
      return {
        ...item,
        category: (isSale ? 'SALES_REVENUE' : 'COST_OF_FOOD_SUPPLIES') as AccountingCategory,
        lhdnCode: (isSale ? '022' : '001') as '022' | '001',
      };
    });
    onUpdateDraft({
      ...draftAudit,
      workflowStage: 'to_review',
      isConfirmed: false,
      isSavedForLater: false,
      categoryConfirmed: true,
      lhdnStatus: isSale ? 'SAFE_CONSOLIDATED' : 'ACTION_SELF_BILLED',
      invoiceTypeCode: isSale ? '01' : '11',
      expenseKind: isSale ? undefined : draftAudit.expenseKind ?? 'ingredients',
      items: nextItems,
    });
  };

  const suggestedDirection =
    draftAudit.suggestedMoneyCategory ??
    (draftAudit.lhdnStatus === 'ACTION_SELF_BILLED' ? 'money_out' : 'money_in');
  const isCategoryConfirmed = Boolean(draftAudit.categoryConfirmed);
  const chosenIsMoneyIn = draftAudit.lhdnStatus === 'SAFE_CONSOLIDATED';

  const noPhotoLabel =
    draftAudit.entryOrigin === 'voice' ? t.voiceEntryLabel : t.manualEntryLabel;
  const businessLabel = draftAudit.businessName || 'Ah Huat Seafood Stall';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackRecords}
          className="min-h-[48px] px-5 py-2 rounded-full bg-[#FFFDF9] border-2 border-[#D6CEC2] hover:bg-[#F4EDE2] text-[#2B2520] font-bold text-[17px] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.backRecords}</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[15px] font-bold">
            <span className="px-3.5 py-1.5 rounded-full bg-[#E5F2E8] text-[#245536]">
              {t.step1Label}
            </span>
            <span aria-hidden="true" className="text-[#6A5F55]">
              →
            </span>
            <span
              className={`px-3.5 py-1.5 rounded-full ${
                currentStep === 2
                  ? 'bg-[#3B6B4C] text-[#FFFDF9]'
                  : 'bg-[#E5F2E8] text-[#245536]'
              }`}
            >
              {t.step2Label}
            </span>
            <span aria-hidden="true" className="text-[#6A5F55]">
              →
            </span>
            <span
              className={`px-3.5 py-1.5 rounded-full ${
                currentStep === 3
                  ? 'bg-[#245536] text-[#FFFDF9]'
                  : 'bg-[#FFFDF9] text-[#5E534A] border border-[#D6CEC2]'
              }`}
            >
              {t.step3Label}
            </span>
          </div>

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
      </div>

      {/* Saved for later reassuring notice */}
      {draftAudit.isSavedForLater && !isConfirmedSale && (
        <section
          role="status"
          className="diary-card p-5 bg-[#FAF7F0] border-[#D6CEC2] flex items-center gap-3 text-[#2B2520] font-bold text-[18px]"
        >
          <Bookmark className="w-6 h-6 text-[#5E534A] shrink-0" aria-hidden="true" />
          <span>{t.savedForLaterMsg}</span>
        </section>
      )}

      {/* Confirmed Green Handmade Stamp Card */}
      {isConfirmedSale && (
        <section
          role="status"
          className="diary-card p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 border-[#3B6B4C]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <span className="stamp-disahkan px-4 py-2 rounded-full text-[16px] font-extrabold whitespace-nowrap self-start sm:self-center -rotate-1">
              {t.stampSafeTitle}
            </span>
            <div>
              <h2 className="text-[22px] font-bold text-[#245536]">{t.stampSafeSub}</h2>
              <p className="text-[18px] font-semibold text-[#2B2520] mt-0.5">{t.stampSafeBody}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSendAccountant}
            className="min-h-[56px] px-6 py-3 rounded-full bg-[#26466D] hover:bg-[#1D3756] text-[#FFFDF9] font-extrabold text-[18px] inline-flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(38,70,109,0.20)] transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.sendAccountantBtn}</span>
          </button>
        </section>
      )}

      {/* Side-by-Side Original Photo (or Honest No-Photo Notice) & Extracted Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 diary-card p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[21px] font-bold text-[#2B2520]">
              {draftAudit.imageUrl
                ? t.originalPhotoTitle
                : draftAudit.entryOrigin === 'voice'
                  ? t.voiceBadgeShort
                  : t.manualBadgeShort}
            </h2>
            <span className="text-[14px] font-bold text-[#5E534A] tabular-nums">
              {draftAudit.receiptRef}
            </span>
          </div>

          {draftAudit.imageUrl ? (
            <div className="p-2 rounded-2xl bg-[#FAF7F0] border border-[#D6CEC2]">
              <img
                src={draftAudit.imageUrl}
                alt={draftAudit.documentTitle[language]}
                referrerPolicy="no-referrer"
                className="w-full max-h-[500px] rounded-xl object-contain bg-white"
              />
            </div>
          ) : (
            <div className="p-7 rounded-2xl border-2 border-dashed border-[#D6CEC2] bg-[#FAF7F0] flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-full bg-[#DCE8F5] text-[#26466D] flex items-center justify-center">
                {draftAudit.entryOrigin === 'voice' ? (
                  <Mic className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Keyboard className="w-7 h-7 text-[#3B6B4C]" aria-hidden="true" />
                )}
              </div>
              <p className="text-[18px] font-bold text-[#2B2520]">{noPhotoLabel}</p>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 diary-card p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FloralLeafAccent className="w-8 h-6 shrink-0" />
              <h2 className="text-[23px] font-bold text-[#2B2520]">
                {isManualNoPhoto && isEditing ? t.manualDetailsTitle : t.extractedTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="min-h-[48px] px-4 py-2 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[15px] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isEditing ? t.doneEditingBtn : t.editDetailsToggle}</span>
              </button>
            </div>
          </div>

          {speechError && (
            <p className="text-[16px] font-semibold text-[#9A3424]" role="status">
              {speechError}
            </p>
          )}

          {!isEditing ? (
            /* Read-only AI-extracted Summary — No typing required unless user taps Edit */
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0]">
                <div className="sm:col-span-2">
                  <p className="text-[13px] font-bold text-[#6A5F55]">{t.fieldBusiness}</p>
                  <p className="text-[18px] font-extrabold text-[#3B6B4C] mt-0.5">
                    {businessLabel}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#6A5F55]">{t.fieldTitle}</p>
                  <p className="text-[19px] font-bold text-[#2B2520] mt-0.5">
                    {draftAudit.documentTitle[language]}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#6A5F55]">{t.fieldStall}</p>
                  <p className="text-[19px] font-bold text-[#2B2520] mt-0.5">
                    {draftAudit.issuerOrStallName}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#6A5F55]">{t.fieldDate}</p>
                  <p className="text-[18px] font-semibold text-[#2B2520] tabular-nums mt-0.5">
                    {draftAudit.documentDate}
                  </p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#6A5F55]">{t.fieldType}</p>
                  <p className="text-[18px] font-semibold text-[#2B2520] mt-0.5">
                    {draftAudit.lhdnStatus === 'ACTION_SELF_BILLED' ? t.typePurchase : t.typeSale}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#D6CEC2] bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4EDE2]/60 border-b border-[#D6CEC2] text-[14px] font-bold text-[#5E534A]">
                      <th className="py-3 px-4">{t.colItem}</th>
                      <th className="py-3 px-4 text-right">{t.colQty}</th>
                      <th className="py-3 px-4 text-right">{t.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE5D9]">
                    {draftAudit.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 px-4 text-[17px] font-semibold text-[#2B2520]">
                          {item.translatedName[language]}
                        </td>
                        <td className="py-3 px-4 text-right text-[17px] font-semibold text-[#5E534A] tabular-nums whitespace-nowrap">
                          {item.quantityDisplay}
                        </td>
                        <td className="py-3 px-4 text-right text-[18px] font-bold text-[#2B2520] tabular-nums whitespace-nowrap">
                          RM {item.totalRm.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Editable Fields — Only shown when user wants to fix something or chose manual entry */
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[15px] font-bold text-[#4B4138]">{t.fieldTitle}</span>
                  <input
                    type="text"
                    value={draftAudit.documentTitle[language]}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draftAudit,
                        workflowStage: 'to_review',
                        isConfirmed: false,
                        isSavedForLater: false,
                        documentTitle: {
                          ...draftAudit.documentTitle,
                          [language]: e.target.value,
                        },
                      })
                    }
                    className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#CFC6B8] text-[18px] font-semibold text-[#2B2520] bg-[#FAF7F0] focus:bg-white"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[15px] font-bold text-[#4B4138]">{t.fieldStall}</span>
                  <input
                    type="text"
                    value={draftAudit.issuerOrStallName}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draftAudit,
                        workflowStage: 'to_review',
                        isConfirmed: false,
                        isSavedForLater: false,
                        issuerOrStallName: e.target.value,
                      })
                    }
                    className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#CFC6B8] text-[18px] font-semibold text-[#2B2520] bg-[#FAF7F0] focus:bg-white"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[15px] font-bold text-[#4B4138]">{t.fieldDate}</span>
                  <input
                    type="date"
                    value={draftAudit.documentDate}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draftAudit,
                        workflowStage: 'to_review',
                        isConfirmed: false,
                        isSavedForLater: false,
                        documentDate: e.target.value,
                      })
                    }
                    className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#CFC6B8] text-[18px] font-semibold text-[#2B2520] bg-[#FAF7F0] focus:bg-white tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[15px] font-bold text-[#4B4138]">{t.fieldType}</span>
                  <select
                    value={draftAudit.lhdnStatus}
                    onChange={(e) =>
                      handleTypeChange(
                        e.target.value === 'ACTION_SELF_BILLED'
                          ? 'ACTION_SELF_BILLED'
                          : 'SAFE_CONSOLIDATED'
                      )
                    }
                    className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#CFC6B8] text-[17px] font-bold text-[#2B2520] bg-[#FAF7F0] focus:bg-white"
                  >
                    <option value="SAFE_CONSOLIDATED">{t.typeSale}</option>
                    <option value="ACTION_SELF_BILLED">{t.typePurchase}</option>
                  </select>
                </label>

                {draftAudit.lhdnStatus === 'ACTION_SELF_BILLED' && (
                  <div className="sm:col-span-2">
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
                        ).map((opt) => {
                          const currentKind = draftAudit.expenseKind ?? 'ingredients';
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => handleExpenseKindChange(opt.key)}
                              className={`px-3.5 py-1.5 rounded-full text-[14px] font-bold border cursor-pointer ${
                                currentKind === opt.key
                                  ? 'bg-[#26466D] text-[#FFFDF9] border-[#26466D]'
                                  : 'bg-[#FAF7F0] text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 pt-2 border-t border-[#E4DDD0]">
                <div className="grid grid-cols-12 gap-2 text-[14px] font-bold text-[#5E534A] px-1">
                  <span className="col-span-6">{t.colItem}</span>
                  <span className="col-span-2">{t.colQty}</span>
                  <span className="col-span-3">{t.colAmount}</span>
                  <span className="col-span-1" />
                </div>

                {draftAudit.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={item.translatedName[language]}
                      onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                      aria-label={`${t.colItem} ${idx + 1}`}
                      className="col-span-6 min-h-[46px] px-3 py-2 rounded-xl border border-[#CFC6B8] text-[17px] font-semibold text-[#2B2520] bg-white"
                    />
                    <input
                      type="text"
                      value={item.quantityDisplay}
                      onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                      aria-label={`${t.colQty} ${idx + 1}`}
                      className="col-span-2 min-h-[46px] px-2.5 py-2 rounded-xl border border-[#CFC6B8] text-[17px] font-semibold text-[#2B2520] text-right bg-white tabular-nums"
                    />
                    <input
                      type="number"
                      step="0.10"
                      min="0"
                      value={item.totalRm}
                      onChange={(e) => handleItemChange(idx, 'totalRm', e.target.value)}
                      aria-label={`${t.colAmount} ${idx + 1}`}
                      className="col-span-3 min-h-[46px] px-2.5 py-2 rounded-xl border border-[#CFC6B8] text-[17px] font-bold text-[#2B2520] text-right bg-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      aria-label="Remove item"
                      className="col-span-1 min-h-[46px] rounded-xl text-[#6A5F55] hover:text-[#9A3424] hover:bg-[#FDF0E6] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddItem}
                  className="self-start min-h-[44px] px-4 py-2 rounded-full bg-[#F4EDE2] hover:bg-[#EAE0D0] text-[#2B2520] border border-[#D6CEC2] font-bold text-[16px] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>{t.addItemBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Total + Clear Next Action + Red Delete Record Button */}
          <div className="pt-4 border-t-2 border-[#E4DDD0] flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[16px] font-bold text-[#5E534A]">{t.totalLabel}</p>
              <div className="text-[36px] font-extrabold text-[#2B2520] tabular-nums leading-tight">
                RM {draftAudit.totalAmountRm.toFixed(2)}
              </div>
            </div>

            {!isConfirmedSale && (
              <div className="flex flex-col gap-4">
                {/* Large Simple Automatic Category Confirmation */}
                <div className="p-5 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2] flex flex-col gap-3.5">
                  <p className="text-[20px] font-bold text-[#2B2520]">
                    {suggestedDirection === 'unsure'
                      ? t.catCheckUnsureQuestion
                      : suggestedDirection === 'money_out'
                        ? t.catCheckSpentQuestion
                        : t.catCheckReceivedQuestion}
                  </p>

                  {suggestedDirection === 'money_out' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && !chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_out')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && !chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catCheckYesSpent}
                      </button>
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_in')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catCheckNoReceived}
                      </button>
                    </div>
                  ) : suggestedDirection === 'money_in' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_in')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catCheckYesReceived}
                      </button>
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && !chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_out')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && !chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catCheckNoSpent}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_in')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catChoiceReceived}
                      </button>
                      <button
                        type="button"
                        aria-pressed={isCategoryConfirmed && !chosenIsMoneyIn}
                        onClick={() => handleConfirmMoneyDirection('money_out')}
                        className={`min-h-[56px] px-5 py-3 rounded-full font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                          isCategoryConfirmed && !chosenIsMoneyIn
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white hover:bg-[#EFE8DC] text-[#2B2520] border-[#D6CEC2]'
                        }`}
                      >
                        {t.catChoiceSpent}
                      </button>
                    </div>
                  )}
                </div>

                {!isCategoryConfirmed && (
                  <p className="text-[15px] font-bold text-[#9A3424]" role="status">
                    {t.catPickBeforeConfirmHint}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={!isCategoryConfirmed}
                    onClick={onConfirmDetails}
                    className="flex-1 min-h-[62px] px-8 py-3.5 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[20px] inline-flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(36,85,54,0.22)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <span>{t.confirmBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSaveForLater}
                    className="min-h-[62px] px-6 py-3.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[18px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.saveForLaterBtn}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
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
