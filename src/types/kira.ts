export type Language = 'en' | 'ms' | 'zh';

export type AccountingCategory =
  | 'SALES_REVENUE'
  | 'COST_OF_FOOD_SUPPLIES'
  | 'OTHER_EXPENSE_RENT'
  | 'OTHER_EXPENSE_UTILITIES'
  | 'OTHER_EXPENSE_WAGES'
  | 'OTHER_EXPENSE_SUPPLIES';

export type ExpenseKind = 'ingredients' | 'rent' | 'utilities' | 'wages' | 'supplies';

export type MoneyDirection = 'money_in' | 'money_out' | 'unsure';

export type LhdnStatus = 'SAFE_CONSOLIDATED' | 'ACTION_SELF_BILLED';

export type WorkflowStage = 'to_review' | 'needs_checking' | 'confirmed';

export type RecordsTab = 'all' | 'to_review' | 'needs_checking' | 'confirmed';

export type ScreenView =
  | 'dashboard'
  | 'records'
  | 'money_summary'
  | 'annual_sales'
  | 'profile'
  | 'review'
  | 'warning';

export type SummaryPeriod = 'this_month' | 'last_month';

export type SupplierBusinessStatus = 'yes' | 'no' | 'not_sure';

export type EntryOrigin = 'photo' | 'voice' | 'manual';

export type AccessRole = 'accountant' | 'family';

export type AccessPermission = 'view_only' | 'can_review';

export interface ApprovedViewer {
  id: string;
  role: AccessRole;
  memberId: string;
  permission: AccessPermission;
}

export interface LocalizedText {
  en: string;
  ms: string;
  zh: string;
}

export interface ChitLineItem {
  id: string;
  originalDialectText: string;
  translatedName: LocalizedText;
  dialectNote: LocalizedText;
  quantityDisplay: string;
  quantityNumeric: number;
  unitPriceRm: number;
  totalRm: number;
  category: AccountingCategory;
  lhdnCode: '022' | '001';
  lhdnCodeLabel: LocalizedText;
}

export interface ChitAuditResult {
  id: string;
  businessName?: string;
  sourceType: 'demo_hawker' | 'demo_market' | 'uploaded_image' | 'custom_text';
  entryOrigin?: EntryOrigin;
  expenseKind?: ExpenseKind;
  suggestedMoneyCategory?: MoneyDirection;
  categoryConfirmed?: boolean;
  documentTitle: LocalizedText;
  issuerOrStallName: string;
  documentDate: string;
  receiptRef: string;
  imageUrl?: string;
  lhdnStatus: LhdnStatus;
  invoiceTypeCode: '01' | '11';
  invoiceTypeName: LocalizedText;
  ruleSummary: LocalizedText;
  actionStep: LocalizedText;
  totalAmountRm: number;
  items: ChitLineItem[];
  analyzedAtIso: string;
  workflowStage?: WorkflowStage;
  isConfirmed?: boolean;
  isPrepared?: boolean;
  isSavedForLater?: boolean;
  supplierBusinessStatus?: SupplierBusinessStatus;
}

export interface LedgerEntry {
  id: string;
  businessName: string;
  timestamp: string;
  title: LocalizedText;
  issuerOrStallName: string;
  documentDate: string;
  receiptRef: string;
  category: AccountingCategory;
  expenseKind?: ExpenseKind;
  lhdnCode: '022' | '001';
  lhdnStatus: LhdnStatus;
  workflowStage: WorkflowStage;
  entryOrigin?: EntryOrigin;
  amountRm: number;
  isConfirmed: boolean;
  isPrepared: boolean;
  isSavedForLater?: boolean;
  auditResult: ChitAuditResult;
}

export interface MoneySummaryContext {
  periodLabel: string;
  monthPrefix: string;
  moneyReceivedRm: number;
  businessPurchasesRm: number;
  estimatedBalanceRm: number;
  unconfirmedCount: number;
}
