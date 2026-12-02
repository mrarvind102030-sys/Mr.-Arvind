import type {
  AppMode,
  ExtractedReceipt,
  SampleReceiptOption,
  SavedExpense,
} from "../types/receipt";

export const SAMPLE_RECEIPTS: SampleReceiptOption[] = [
  {
    id: "fuel-shell",
    label: "Gas Station",
    merchant: "Shell Station #4821",
    category: "Fuel & Gas",
    imagePath: "/src/assets/images/sample_receipt_fuel_1796055853370.jpg",
  },
  {
    id: "office-staples",
    label: "Office Store",
    merchant: "Staples #1142",
    category: "Office Supplies",
    imagePath: "/src/assets/images/sample_receipt_office_1796055854412.jpg",
  },
  {
    id: "dining-bistro",
    label: "Client Lunch",
    merchant: "Bistro Verde",
    category: "Meals & Dining",
    imagePath: "/src/assets/images/sample_receipt_dining_1796055855125.jpg",
  },
];

const LEGACY_STORAGE_KEY = "ledgersnap_expenses_v1";
const STORAGE_KEYS: Record<AppMode, string> = {
  solo: "ledgersnap_expenses_solo_v1",
  team: "ledgersnap_expenses_team_v1",
};

export function loadLedgerFromStorage(mode: AppMode): SavedExpense[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[mode]);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }

    // One-time clean separation if legacy shared storage exists
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed)) {
        return legacyParsed.filter((item: SavedExpense) => {
          const inferredMode: AppMode =
            item.mode ?? (item.submitted_by ? "team" : "solo");
          return inferredMode === mode;
        });
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveLedgerToStorage(
  mode: AppMode,
  expenses: SavedExpense[]
): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(expenses));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function formatMoney(amount: number | null, currency: string | null = "USD"): string {
  if (amount === null || !Number.isFinite(amount)) return "—";
  const code = currency && currency.length === 3 ? currency.toUpperCase() : "USD";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function parseDeductibilityStatus(hint: string | null): {
  badge: "Yes" | "Maybe" | "No" | "Unknown";
  detail: string;
} {
  if (!hint) {
    return { badge: "Unknown", detail: "Deductibility could not be determined from this image." };
  }
  const trimmed = hint.trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("yes")) {
    return { badge: "Yes", detail: trimmed };
  }
  if (lower.startsWith("maybe")) {
    return { badge: "Maybe", detail: trimmed };
  }
  if (lower.startsWith("no")) {
    return { badge: "No", detail: trimmed };
  }
  return { badge: "Unknown", detail: trimmed };
}

export function toCleanReceiptJson(receipt: ExtractedReceipt): ExtractedReceipt {
  return {
    merchant_name: receipt.merchant_name ?? null,
    date: receipt.date ?? null,
    total_amount: receipt.total_amount ?? null,
    tax_amount: receipt.tax_amount ?? null,
    currency: receipt.currency ?? null,
    category: receipt.category ?? null,
    is_tax_deductible_hint: receipt.is_tax_deductible_hint ?? null,
    summary: receipt.summary ?? null,
  };
}

export async function blobToOptimizedPayload(
  blob: Blob
): Promise<{ imageBase64: string; mimeType: string; previewUrl: string }> {
  const originalDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read receipt image file."));
    reader.readAsDataURL(blob);
  });

  // Attempt lightweight canvas resize for oversized camera photos (max 1600px)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = originalDataUrl;
    });

    const maxWidth = 1024;
    const maxHeight = 1600;
    const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        imageBase64: originalDataUrl,
        mimeType: blob.type || "image/jpeg",
        previewUrl: originalDataUrl,
      };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const compressedUrl = canvas.toDataURL("image/jpeg", 0.8);
    return {
      imageBase64: compressedUrl,
      mimeType: "image/jpeg",
      previewUrl: compressedUrl,
    };
  } catch {
    // Fallback for formats like HEIC that browser canvas may not decode directly
    return {
      imageBase64: originalDataUrl,
      mimeType: blob.type || "image/jpeg",
      previewUrl: originalDataUrl,
    };
  }
}

export function computeSubtotal(
  totalAmount: number | null,
  taxAmount: number | null
): number | null {
  if (totalAmount === null || !Number.isFinite(totalAmount)) return null;
  const tax = taxAmount !== null && Number.isFinite(taxAmount) ? taxAmount : 0;
  return Number(Math.max(0, totalAmount - tax).toFixed(2));
}

export function buildReceiptSummaryText(receipt: ExtractedReceipt): string {
  const subtotal = computeSubtotal(receipt.total_amount, receipt.tax_amount);
  const currency = receipt.currency || "USD";
  const divider = "----------------------------------------";

  return [
    "LEDGERSNAP DIGITAL RECEIPT SUMMARY",
    divider,
    `Store Name:         ${receipt.merchant_name || "Not specified"}`,
    `Date:               ${receipt.date || "Not specified"}`,
    `Category:           ${receipt.category || "Other"}`,
    divider,
    `Subtotal:           ${formatMoney(subtotal, currency)}`,
    `Sales Tax:          ${formatMoney(receipt.tax_amount, currency)}`,
    `Total Amount (USD): ${formatMoney(receipt.total_amount, "USD")}`,
    divider,
    `Item Summary:       ${receipt.summary || "Not specified"}`,
    `Tax Deduction Note: ${receipt.is_tax_deductible_hint || "Not available"}`,
    divider,
    "For expense tracking only; consult a CPA for official tax advice.",
  ].join("\n");
}

export function downloadReceiptSummary(receipt: ExtractedReceipt): void {
  const content = buildReceiptSummaryText(receipt);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const slug = (receipt.merchant_name || "receipt")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  link.download = `ledgersnap-summary-${slug || "receipt"}-${receipt.date || "scan"}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportExpensesToCsv(expenses: SavedExpense[]): void {
  const headers = [
    "Date",
    "Merchant",
    "Category",
    "Total Amount",
    "Tax Amount",
    "Currency",
    "Summary",
    "Tax Deductible Hint",
    "Submitted By",
    "Approval Status",
  ];

  const rows = expenses.map((item) =>
    [
      item.date,
      item.merchant_name,
      item.category,
      item.total_amount !== null ? item.total_amount.toFixed(2) : "",
      item.tax_amount !== null ? item.tax_amount.toFixed(2) : "",
      item.currency,
      item.summary,
      item.is_tax_deductible_hint,
      item.submitted_by ?? "",
      item.approval_status ?? "Pending",
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  const csvContent = [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ledgersnap-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

