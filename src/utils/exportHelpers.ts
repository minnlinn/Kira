import type {
  AccountingCategory,
  ChitAuditResult,
  Language,
  LedgerEntry,
  MoneySummaryContext,
} from '../types/kira';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getCategoryDisplayLabel(
  category: AccountingCategory,
  lhdnStatus: 'SAFE_CONSOLIDATED' | 'ACTION_SELF_BILLED',
  lang: Language
): string {
  if (category === 'OTHER_EXPENSE_RENT') {
    return lang === 'ms' ? 'Sewa Gerai' : lang === 'zh' ? '摊位租金' : 'Stall Rent';
  }
  if (category === 'OTHER_EXPENSE_UTILITIES') {
    return lang === 'ms'
      ? 'Bil Utiliti (Air / Elektrik)'
      : lang === 'zh'
        ? '水电费'
        : 'Utilities (Water / Electric)';
  }
  if (category === 'OTHER_EXPENSE_WAGES') {
    return lang === 'ms' ? 'Gaji Pekerja' : lang === 'zh' ? '员工薪水' : 'Worker Wages';
  }
  if (category === 'OTHER_EXPENSE_SUPPLIES') {
    return lang === 'ms'
      ? 'Bekalan & Pembungkusan'
      : lang === 'zh'
        ? '包装与耗材'
        : 'Packaging & Supplies';
  }
  if (lhdnStatus === 'ACTION_SELF_BILLED' || category === 'COST_OF_FOOD_SUPPLIES') {
    return lang === 'ms' ? 'Pembelian Pembekal' : lang === 'zh' ? '供应商采购' : 'Supplier Purchase';
  }
  return lang === 'ms' ? 'Jualan Makanan' : lang === 'zh' ? '餐饮销售' : 'Food Sale';
}

export function downloadLhdnJson(audit: ChitAuditResult) {
  const isSelfBilled = audit.lhdnStatus === 'ACTION_SELF_BILLED';

  const payload = {
    _D: 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2',
    _A: 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2',
    _B: 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2',
    Invoice: [
      {
        ID: [{_: audit.receiptRef}],
        IssueDate: [{_: audit.documentDate}],
        IssueTime: [{_: new Date(audit.analyzedAtIso).toISOString().slice(11, 19) + 'Z'}],
        InvoiceTypeCode: [
          {
            _: audit.invoiceTypeCode,
            listVersionID: '1.0',
          },
        ],
        DocumentCurrencyCode: [{_: 'MYR'}],
        KiraComplianceSummary: {
          Status: audit.lhdnStatus,
          InvoiceCategory: isSelfBilled
            ? 'Self-Billed e-Invoice (Wet Market Supplier Cash Bill)'
            : 'Consolidated e-Invoice (Monthly B2C Batch < RM500)',
          IssuerOrSupplier: audit.issuerOrStallName,
        },
        AccountingSupplierParty: [
          {
            Party: [
              {
                PartyLegalEntity: [
                  {
                    RegistrationName: [
                      {
                        _: isSelfBilled
                          ? audit.issuerOrStallName
                          : 'Malaysian Hawker Stall (Consolidated General Public)',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        AccountingCustomerParty: [
          {
            Party: [
              {
                PartyLegalEntity: [
                  {
                    RegistrationName: [
                      {
                        _: isSelfBilled
                          ? 'Malaysian Hawker Stall Owner (Self-Billed Buyer)'
                          : 'General Public (B2C Consolidated)',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        LegalMonetaryTotal: [
          {
            LineExtensionAmount: [{_: Number(audit.totalAmountRm.toFixed(2)), currencyID: 'MYR'}],
            TaxExclusiveAmount: [{_: Number(audit.totalAmountRm.toFixed(2)), currencyID: 'MYR'}],
            TaxInclusiveAmount: [{_: Number(audit.totalAmountRm.toFixed(2)), currencyID: 'MYR'}],
            PayableAmount: [{_: Number(audit.totalAmountRm.toFixed(2)), currencyID: 'MYR'}],
          },
        ],
        InvoiceLine: audit.items.map((item, idx) => ({
          ID: [{_: String(idx + 1)}],
          InvoicedQuantity: [{_: item.quantityNumeric, unitCode: 'C62'}],
          LineExtensionAmount: [{_: Number(item.totalRm.toFixed(2)), currencyID: 'MYR'}],
          Item: [
            {
              Description: [
                {
                  _: `${item.translatedName.en} [Original: ${item.originalDialectText}]`,
                },
              ],
              CommodityClassification: [
                {
                  ItemClassificationCode: [
                    {
                      _: item.lhdnCode,
                      listID: 'CLASS',
                    },
                  ],
                },
              ],
            },
          ],
          Price: [
            {
              PriceAmount: [{_: Number(item.unitPriceRm.toFixed(2)), currencyID: 'MYR'}],
            },
          ],
        })),
      },
    ],
  };

  const safeRef = audit.receiptRef.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerDownload(
    `LHDN_MyInvois_${audit.invoiceTypeCode}_${safeRef}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}

function escapeCsv(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadBukuTunaiCsv(
  entries: LedgerEntry[],
  currentAudit: ChitAuditResult | null,
  lang: Language
) {
  const rowsToExport =
    entries.length > 0
      ? entries.map((e) => e.auditResult)
      : currentAudit
        ? [currentAudit]
        : [];

  if (rowsToExport.length === 0) return;

  const headers = [
    'Business',
    'Date',
    'Receipt_Ref',
    'Document_Title',
    'Status',
    'Category',
    'Item',
    'Quantity',
    'Unit_Price_RM',
    'Line_Total_RM',
    'Photo_Attached',
  ];

  const lines: string[] = [headers.join(',')];

  for (const doc of rowsToExport) {
    const statusText =
      doc.workflowStage === 'confirmed'
        ? 'Confirmed'
        : doc.workflowStage === 'needs_checking'
          ? 'Needs checking'
          : 'To review';
    for (const item of doc.items) {
      lines.push(
        [
          escapeCsv(doc.businessName || 'Ah Huat Seafood Stall'),
          escapeCsv(doc.documentDate),
          escapeCsv(doc.receiptRef),
          escapeCsv(doc.documentTitle[lang]),
          escapeCsv(statusText),
          escapeCsv(getCategoryDisplayLabel(item.category, doc.lhdnStatus, 'en')),
          escapeCsv(item.translatedName[lang]),
          escapeCsv(item.quantityDisplay),
          escapeCsv(item.unitPriceRm.toFixed(2)),
          escapeCsv(item.totalRm.toFixed(2)),
          escapeCsv(doc.imageUrl ? 'Yes' : 'No'),
        ].join(',')
      );
    }
  }

  // UTF-8 BOM so Excel opens Chinese & Malay characters cleanly
  const csvWithBom = '\uFEFF' + lines.join('\r\n');
  triggerDownload(
    `Kira_Hawker_Records_${new Date().toISOString().slice(0, 10)}.csv`,
    csvWithBom,
    'text/csv;charset=utf-8'
  );
}

async function resolveImageAsDataUrl(imageUrl?: string): Promise<string | null> {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:')) return imageUrl;
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function downloadAccountantSummaryHtml(
  entries: LedgerEntry[],
  summaryContext: MoneySummaryContext,
  lang: Language
) {
  const confirmedDocs = entries
    .filter((e) => e.workflowStage === 'confirmed')
    .map((e) => e.auditResult);

  const docsWithImages = await Promise.all(
    confirmedDocs.map(async (doc) => ({
      doc,
      embeddedImage: await resolveImageAsDataUrl(doc.imageUrl),
    }))
  );

  const cardsHtml = docsWithImages
    .map(({doc, embeddedImage}) => {
      const cat = getCategoryDisplayLabel(
        doc.items[0]?.category ??
          (doc.lhdnStatus === 'ACTION_SELF_BILLED' ? 'COST_OF_FOOD_SUPPLIES' : 'SALES_REVENUE'),
        doc.lhdnStatus,
        lang
      );
      const photoHtml = embeddedImage
        ? `<img src="${embeddedImage}" alt="${escapeHtml(doc.documentTitle[lang])}" style="width:140px;height:auto;border-radius:10px;border:1px solid #d6cec2;object-fit:cover;" />`
        : `<div style="width:140px;padding:16px;border:1px dashed #cfc6b8;border-radius:10px;text-align:center;color:#5e534a;font-size:12px;">No photo attached</div>`;

      return `
        <div style="border:1px solid #d6cec2;border-radius:14px;padding:16px;margin-bottom:14px;background:#fffdf9;display:flex;gap:16px;align-items:flex-start;">
          ${photoHtml}
          <div style="flex:1;">
            <div style="font-size:18px;font-weight:700;color:#2b2520;">${escapeHtml(doc.documentTitle[lang])}</div>
            <div style="font-size:14px;color:#5e534a;margin-top:4px;">${escapeHtml(doc.documentDate)} · ${escapeHtml(doc.issuerOrStallName)} · ${escapeHtml(cat)}</div>
            <div style="font-size:20px;font-weight:800;color:#2b2520;margin-top:8px;">RM ${doc.totalAmountRm.toFixed(2)}</div>
          </div>
        </div>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Kira — My Money Summary (${escapeHtml(summaryContext.periodLabel)})</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#f7f3ea;color:#2b2520;margin:0;padding:28px;">
  <div style="max-width:780px;margin:0 auto;">
    <h1 style="margin:0;font-size:28px;">My Money Summary — Ah Huat Seafood Stall</h1>
    <p style="margin:4px 0 20px;color:#5e534a;font-size:15px;">Based on records saved in Kira · ${escapeHtml(summaryContext.periodLabel)}</p>

    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px;">
      <div style="background:#fffdf9;border:1px solid #d6cec2;border-radius:14px;padding:16px;">
        <div style="font-size:13px;color:#5e534a;font-weight:700;">Money received</div>
        <div style="font-size:24px;font-weight:800;color:#245536;margin-top:4px;">RM ${summaryContext.moneyReceivedRm.toFixed(2)}</div>
      </div>
      <div style="background:#fffdf9;border:1px solid #d6cec2;border-radius:14px;padding:16px;">
        <div style="font-size:13px;color:#5e534a;font-weight:700;">Business purchases</div>
        <div style="font-size:24px;font-weight:800;color:#2b2520;margin-top:4px;">RM ${summaryContext.businessPurchasesRm.toFixed(2)}</div>
      </div>
      <div style="background:#fffdf9;border:1px solid #d6cec2;border-radius:14px;padding:16px;">
        <div style="font-size:13px;color:#5e534a;font-weight:700;">Estimated balance</div>
        <div style="font-size:24px;font-weight:800;color:#26466d;margin-top:4px;">RM ${summaryContext.estimatedBalanceRm.toFixed(2)}</div>
      </div>
    </div>

    <p style="font-size:14px;color:#5e534a;margin-bottom:20px;">
      Receipts still to review (not included in totals): <strong>${summaryContext.unconfirmedCount}</strong><br />
      Your estimated balance is based only on records saved and confirmed in Kira. Check with your accountant before using this for tax filing.
    </p>

    <h2 style="font-size:20px;margin-bottom:12px;">Confirmed Receipts & Photos (${confirmedDocs.length})</h2>
    ${cardsHtml || '<p style="color:#5e534a;">No confirmed receipts for this period.</p>'}
  </div>
</body>
</html>`;

  triggerDownload(
    `Kira_Money_Summary_${summaryContext.monthPrefix}.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function buildAccountantShareText(
  entries: LedgerEntry[],
  focusAudit: ChitAuditResult | null,
  lang: Language,
  summaryContext?: MoneySummaryContext | null
): {subject: string; body: string} {
  const docs = focusAudit ? [focusAudit] : entries.map((e) => e.auditResult);
  const totalSum = docs.reduce((sum, d) => sum + d.totalAmountRm, 0);
  const businessLabel = docs[0]?.businessName || 'Ah Huat Seafood Stall';

  const itemLines = docs.map((doc, i) => {
    const firstCat =
      doc.items[0]?.category ??
      (doc.lhdnStatus === 'ACTION_SELF_BILLED' ? 'COST_OF_FOOD_SUPPLIES' : 'SALES_REVENUE');
    const kind = getCategoryDisplayLabel(firstCat, doc.lhdnStatus, lang);
    const photoNote = doc.imageUrl
      ? lang === 'ms'
        ? 'Foto dilampirkan'
        : lang === 'zh'
          ? '已附照片'
          : 'Photo attached'
      : lang === 'ms'
        ? 'Tiada foto'
        : lang === 'zh'
          ? '无照片'
          : 'No photo';

    return `${i + 1}. ${doc.documentDate} | ${doc.documentTitle[lang]} (${doc.issuerOrStallName}) | ${kind} | RM ${doc.totalAmountRm.toFixed(2)} [${photoNote}]`;
  });

  if (summaryContext) {
    if (lang === 'ms') {
      return {
        subject: `Ringkasan Wang Kira — ${businessLabel} (${summaryContext.periodLabel})`,
        body: [
          `Salam / Hai, ini Ringkasan Wang Saya daripada Kira untuk ${businessLabel} (${summaryContext.periodLabel}):`,
          '',
          `• Wang diterima (jualan disahkan): RM ${summaryContext.moneyReceivedRm.toFixed(2)}`,
          `• Pembelian perniagaan (pembekal/belanja disahkan): RM ${summaryContext.businessPurchasesRm.toFixed(2)}`,
          `• Baki anggaran: RM ${summaryContext.estimatedBalanceRm.toFixed(2)}`,
          `• Resit masih perlu disemak (tidak termasuk dalam jumlah): ${summaryContext.unconfirmedCount}`,
          '',
          `Rekod disahkan (${docs.length}):`,
          ...(itemLines.length > 0 ? itemLines : ['- Tiada rekod disahkan lagi']),
          '',
          'Nota: Baki anggaran ini berdasarkan rekod yang disimpan dan disahkan dalam Kira sahaja. Sila semak sebelum pemfailan cukai. Terima kasih!',
        ].join('\n'),
      };
    }

    if (lang === 'zh') {
      return {
        subject: `Kira 收支简表 — ${businessLabel}（${summaryContext.periodLabel}）`,
        body: [
          `您好，这是 ${businessLabel} 在 Kira 的「我的收支简表」（${summaryContext.periodLabel}）：`,
          '',
          `• 实收金额（仅已确认销售）：RM ${summaryContext.moneyReceivedRm.toFixed(2)}`,
          `• 营业采购与开销（仅已确认单据）：RM ${summaryContext.businessPurchasesRm.toFixed(2)}`,
          `• 预计结余：RM ${summaryContext.estimatedBalanceRm.toFixed(2)}`,
          `• 待核对单据（暂未计入总额）：${summaryContext.unconfirmedCount} 张`,
          '',
          `已确认单据明细（${docs.length} 张）：`,
          ...(itemLines.length > 0 ? itemLines : ['- 暂无已确认单据']),
          '',
          '提醒：预计结余仅根据 Kira 中已保存并确认的记录计算。正式报税前请由会计师核实，谢谢！',
        ].join('\n'),
      };
    }

    return {
      subject: `Kira Money Summary — ${businessLabel} (${summaryContext.periodLabel})`,
      body: [
        `Hi, here is My Money Summary from Kira for ${businessLabel} (${summaryContext.periodLabel}):`,
        '',
        `• Money received (confirmed sales): RM ${summaryContext.moneyReceivedRm.toFixed(2)}`,
        `• Business purchases (confirmed supplier & expense receipts): RM ${summaryContext.businessPurchasesRm.toFixed(2)}`,
        `• Estimated balance: RM ${summaryContext.estimatedBalanceRm.toFixed(2)}`,
        `• Receipts still to review (not included in totals): ${summaryContext.unconfirmedCount}`,
        '',
        `Confirmed receipts (${docs.length}):`,
        ...(itemLines.length > 0 ? itemLines : ['- No confirmed receipts yet']),
        '',
        'Note: Estimated balance is based only on records saved and confirmed in Kira. Please review before tax filing. Thank you!',
      ].join('\n'),
    };
  }

  if (lang === 'ms') {
    return {
      subject: `Rekod Kira — ${businessLabel} (${docs.length} resit · RM ${totalSum.toFixed(2)})`,
      body: [
        `Salam / Hai, ini rekod resit daripada Kira untuk ${businessLabel}:`,
        '',
        ...itemLines,
        '',
        `Jumlah Keseluruhan: RM ${totalSum.toFixed(2)}`,
        'Sila semak rekod ini sebelum dihantar ke MyInvois. Terima kasih!',
      ].join('\n'),
    };
  }

  if (lang === 'zh') {
    return {
      subject: `Kira 账目记录 — ${businessLabel}（${docs.length} 张单据 · RM ${totalSum.toFixed(2)}）`,
      body: [
        `您好，这是 ${businessLabel} 通过 Kira 整理的账目记录：`,
        '',
        ...itemLines,
        '',
        `总金额：RM ${totalSum.toFixed(2)}`,
        '请在提交至 MyInvois 前协助核对，谢谢！',
      ].join('\n'),
    };
  }

  return {
    subject: `Kira Records — ${businessLabel} (${docs.length} receipt${docs.length === 1 ? '' : 's'} · RM ${totalSum.toFixed(2)})`,
    body: [
      `Hi, here are the receipt records from Kira for ${businessLabel}:`,
      '',
      ...itemLines,
      '',
      `Total: RM ${totalSum.toFixed(2)}`,
      'Please help check these records before submitting to MyInvois. Thank you!',
    ].join('\n'),
  };
}
