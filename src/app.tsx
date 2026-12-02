import React, { useEffect, useRef, useState } from "react";
import { ScanLine, ListChecks, PieChart, Upload, User, Users } from "lucide-react";
import { ReceiptCapturePanel } from "./components/ReceiptCapturePanel";
import { ExtractionResultPanel } from "./components/ExtractionResultPanel";
import { ExpenseLedgerView } from "./components/ExpenseLedgerView";
import { ReportsView } from "./components/ReportsView";
import { ExpenseDetailModal } from "./components/ExpenseDetailModal";
import type {
  AppMode,
  ApprovalStatus,
  ExtractedReceipt,
  SampleReceiptOption,
  SavedExpense,
} from "./types/receipt";
import {
  blobToOptimizedPayload,
  exportExpensesToCsv,
  loadLedgerFromStorage,
  saveLedgerToStorage,
} from "./utils/receiptHelpers";

type ActiveSection = "scanner" | "ledger" | "reports";

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>("scanner");
  const [mode, setMode] = useState<AppMode>("solo");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    imageBase64: string;
    mimeType: string;
  } | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [extractedReceipt, setExtractedReceipt] =
    useState<ExtractedReceipt | null>(null);
  const [submittedBy, setSubmittedBy] = useState("");
  const [approvalStatus, setApprovalStatus] =
    useState<ApprovalStatus>("Pending");
  const [isCurrentSaved, setIsCurrentSaved] = useState(false);

  const [ledgerByMode, setLedgerByMode] = useState<
    Record<AppMode, SavedExpense[]>
  >(() => ({
    solo: loadLedgerFromStorage("solo"),
    team: loadLedgerFromStorage("team"),
  }));
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(
    null
  );

  const quickUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveLedgerToStorage("solo", ledgerByMode.solo);
  }, [ledgerByMode.solo]);

  useEffect(() => {
    saveLedgerToStorage("team", ledgerByMode.team);
  }, [ledgerByMode.team]);

  const expenses = ledgerByMode[mode];
  const selectedExpense =
    expenses.find((e) => e.id === selectedExpenseId) ?? null;

  const runReceiptScan = async (
    imageBase64: string,
    mimeType: string
  ): Promise<void> => {
    setIsScanning(true);
    setScanError(null);
    setIsCurrentSaved(false);
    setApprovalStatus("Pending");

    try {
      const res = await fetch("/api/scan-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to extract receipt details.");
      }

      setExtractedReceipt(data.receipt as ExtractedReceipt);
      setDurationMs(typeof data.durationMs === "number" ? data.durationMs : null);
    } catch (err: unknown) {
      setScanError(
        err instanceof Error ? err.message : "Failed to analyze receipt image."
      );
      setExtractedReceipt(null);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSelectFile = async (file: File) => {
    setActiveSection("scanner");
    setScanError(null);
    setExtractedReceipt(null);
    setDurationMs(null);

    try {
      const payload = await blobToOptimizedPayload(file);
      setPreviewUrl(payload.previewUrl);
      setLastPayload({
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType,
      });
      await runReceiptScan(payload.imageBase64, payload.mimeType);
    } catch (err: unknown) {
      setScanError(
        err instanceof Error ? err.message : "Could not read selected image."
      );
    }
  };

  const handleSelectSample = async (sample: SampleReceiptOption) => {
    setActiveSection("scanner");
    setScanError(null);
    setExtractedReceipt(null);
    setDurationMs(null);

    try {
      const response = await fetch(sample.imagePath);
      if (!response.ok) {
        throw new Error("Could not load sample receipt image.");
      }
      const blob = await response.blob();
      const payload = await blobToOptimizedPayload(blob);
      setPreviewUrl(payload.previewUrl);
      setLastPayload({
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType,
      });
      await runReceiptScan(payload.imageBase64, payload.mimeType);
    } catch (err: unknown) {
      setScanError(
        err instanceof Error ? err.message : "Failed to load sample receipt."
      );
    }
  };

  const handleRescan = async () => {
    if (!lastPayload) return;
    await runReceiptScan(lastPayload.imageBase64, lastPayload.mimeType);
  };

  const handleClear = () => {
    setPreviewUrl(null);
    setLastPayload(null);
    setExtractedReceipt(null);
    setScanError(null);
    setDurationMs(null);
    setIsCurrentSaved(false);
  };

  const handleSaveToLedger = () => {
    if (!extractedReceipt || isCurrentSaved) return;
    const newEntry: SavedExpense = {
      ...extractedReceipt,
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode,
      scannedAt: new Date().toISOString(),
      durationMs: durationMs ?? undefined,
      imagePreview: previewUrl ?? undefined,
      submitted_by:
        mode === "team" ? submittedBy.trim() || "Team Member" : null,
      approval_status: mode === "team" ? approvalStatus : "Pending",
    };
    setLedgerByMode((prev) => ({
      ...prev,
      [mode]: [newEntry, ...prev[mode]],
    }));
    setIsCurrentSaved(true);
  };

  const handleDeleteExpense = (id: string) => {
    setLedgerByMode((prev) => ({
      ...prev,
      [mode]: prev[mode].filter((item) => item.id !== id),
    }));
    if (selectedExpenseId === id) {
      setSelectedExpenseId(null);
    }
  };

  const handleToggleApproval = (id: string, nextStatus: ApprovalStatus) => {
    setLedgerByMode((prev) => ({
      ...prev,
      [mode]: prev[mode].map((item) =>
        item.id === id ? { ...item, approval_status: nextStatus } : item
      ),
    }));
  };

  const handleModeChange = (nextMode: AppMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSelectedExpenseId(null);
    setIsCurrentSaved(false);
  };

  const handleQuickUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectFile(file);
    }
    e.target.value = "";
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <input
        ref={quickUploadRef}
        type="file"
        accept="image/*"
        onChange={handleQuickUploadChange}
        className="sr-only"
        aria-label="Upload receipt from header"
      />

      {/* Desktop Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection("scanner")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            LedgerSnap
          </button>

          {/* Zone 2: Concise single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveSection("scanner")}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeSection === "scanner"
                  ? "border-emerald-600 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Scanner
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("ledger")}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeSection === "ledger"
                  ? "border-emerald-600 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Ledger ({expenses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("reports")}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeSection === "reports"
                  ? "border-emerald-600 text-slate-900"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              Reports
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => quickUploadRef.current?.click()}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scan Receipt</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (48px) */}
      <header className="md:hidden sticky top-0 z-30 h-12 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          LedgerSnap
        </span>
        {expenses.length > 0 ? (
          <button
            type="button"
            onClick={() => exportExpensesToCsv(expenses)}
            className="min-h-[44px] px-2 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0"
          >
            Export CSV
          </button>
        ) : (
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            US Expense Tracker
          </span>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-12 space-y-6">
        {/* Top Workspace Header + Solo / Driver vs. Business Team Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {activeSection === "scanner"
                ? "US Receipt & Expense Scanner"
                : activeSection === "ledger"
                ? "Expense Ledger"
                : "Spending Reports"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "solo"
                ? "Personal freelancer & driver expenses with US tax deduction hints."
                : "Team expense tracking with employee submissions and approval status."}
            </p>
          </div>

          {/* Clean Mode Switcher */}
          <div
            role="group"
            aria-label="Workspace mode"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto shrink-0"
          >
            <button
              type="button"
              onClick={() => handleModeChange("solo")}
              aria-pressed={mode === "solo"}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                mode === "solo"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Solo / Driver</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("team")}
              aria-pressed={mode === "team"}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                mode === "team"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Business Team</span>
            </button>
          </div>
        </div>

        {/* Active Section */}
        {activeSection === "ledger" ? (
          <ExpenseLedgerView
            mode={mode}
            expenses={expenses}
            onSelectExpense={(expense) => setSelectedExpenseId(expense.id)}
            onDeleteExpense={handleDeleteExpense}
            onToggleApproval={handleToggleApproval}
            onSwitchToScanner={() => setActiveSection("scanner")}
          />
        ) : activeSection === "reports" ? (
          <ReportsView
            mode={mode}
            expenses={expenses}
            onSwitchToScanner={() => setActiveSection("scanner")}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <ReceiptCapturePanel
                previewUrl={previewUrl}
                isScanning={isScanning}
                onSelectFile={handleSelectFile}
                onSelectSample={handleSelectSample}
                onRescan={handleRescan}
                onClear={handleClear}
              />
            </div>

            <div className="lg:col-span-7">
              <ExtractionResultPanel
                mode={mode}
                receipt={extractedReceipt}
                submittedBy={submittedBy}
                approvalStatus={approvalStatus}
                onSubmittedByChange={(name) => {
                  setSubmittedBy(name);
                  setIsCurrentSaved(false);
                }}
                onApprovalStatusChange={(status) => {
                  setApprovalStatus(status);
                  setIsCurrentSaved(false);
                }}
                isScanning={isScanning}
                error={scanError}
                durationMs={durationMs}
                isSaved={isCurrentSaved}
                onUpdateReceipt={(updated) => {
                  setExtractedReceipt(updated);
                  setIsCurrentSaved(false);
                }}
                onSaveToLedger={handleSaveToLedger}
                onRetry={handleRescan}
              />
            </div>
          </div>
        )}
      </main>

      {/* Quiet Legal Disclaimer Footer */}
      <footer className="hidden md:block border-t border-slate-200/80 bg-white/60 py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-slate-500">
          <span>LedgerSnap</span>
          <span>For expense tracking only; consult a CPA for official tax advice.</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (56px, total sticky <= 15% mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-3 h-14 items-center">
          <button
            type="button"
            onClick={() => setActiveSection("scanner")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSection === "scanner"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <ScanLine className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-tight">Scan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("ledger")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSection === "ledger"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <ListChecks className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-tight">
              Ledger ({expenses.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("reports")}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSection === "reports"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <PieChart className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-tight">
              Reports
            </span>
          </button>
        </div>
      </nav>

      {/* Saved Expense Detail Modal / Bottom Sheet */}
      <ExpenseDetailModal
        mode={mode}
        expense={selectedExpense}
        onClose={() => setSelectedExpenseId(null)}
        onDelete={handleDeleteExpense}
        onToggleApproval={handleToggleApproval}
      />
    </div>
  );
}
