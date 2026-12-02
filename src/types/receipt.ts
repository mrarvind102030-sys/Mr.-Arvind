export const EXPENSE_CATEGORIES = [
  "Fuel & Gas",
  "Vehicle Maintenance",
  "Meals & Dining",
  "Office Supplies",
  "Travel",
  "Software & Subscriptions",
  "Equipment",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type AppMode = "solo" | "team";

export type ApprovalStatus = "Pending" | "Approved";

export interface ExtractedReceipt {
  merchant_name: string | null;
  date: string | null;
  total_amount: number | null;
  tax_amount: number | null;
  currency: string | null;
  category: ExpenseCategory | null;
  is_tax_deductible_hint: string | null;
  summary: string | null;
}

export interface SavedExpense extends ExtractedReceipt {
  id: string;
  mode?: AppMode;
  scannedAt: string;
  durationMs?: number;
  imagePreview?: string;
  submitted_by?: string | null;
  approval_status?: ApprovalStatus;
}

export interface SampleReceiptOption {
  id: string;
  label: string;
  merchant: string;
  category: ExpenseCategory;
  imagePath: string;
}
