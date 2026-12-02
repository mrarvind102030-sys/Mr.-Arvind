import React, { useRef, useState } from "react";
import { Camera, Upload, RotateCcw, FileImage, Trash2 } from "lucide-react";
import { SAMPLE_RECEIPTS } from "../utils/receiptHelpers";
import type { SampleReceiptOption } from "../types/receipt";

interface ReceiptCapturePanelProps {
  previewUrl: string | null;
  isScanning: boolean;
  onSelectFile: (file: File) => void;
  onSelectSample: (sample: SampleReceiptOption) => void;
  onRescan: () => void;
  onClear: () => void;
}

export const ReceiptCapturePanel: React.FC<ReceiptCapturePanelProps> = ({
  previewUrl,
  isScanning,
  onSelectFile,
  onSelectSample,
  onRescan,
  onClear,
}) => {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [failedSamples, setFailedSamples] = useState<Record<string, boolean>>({});

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onSelectFile(file);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      {/* Hidden file inputs for upload & mobile camera capture */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload receipt image"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Take photo of receipt"
      />

      {/* Capture / Preview Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Receipt Photo</h2>
            <p className="text-xs text-slate-500">
              JPEG, PNG, WebP, or mobile camera photo
            </p>
          </div>
          {previewUrl && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRescan}
                disabled={isScanning}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rescan</span>
              </button>
              <button
                type="button"
                onClick={onClear}
                disabled={isScanning}
                aria-label="Remove receipt photo"
                className="min-h-[40px] min-w-[40px] p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center justify-center disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {previewUrl ? (
          <div className="relative bg-slate-100/80 flex flex-col items-center justify-center p-4 sm:p-6 min-h-[340px] lg:min-h-[420px]">
            <div className="relative inline-block overflow-hidden rounded-lg border border-slate-200/80 shadow-sm">
              <img
                src={previewUrl}
                alt="Uploaded receipt preview"
                referrerPolicy="no-referrer"
                className="max-h-[440px] w-auto object-contain block"
              />
              {isScanning && (
                <div
                  className="absolute inset-0 bg-slate-950/20 pointer-events-none"
                  aria-live="polite"
                >
                  {/* Sweeping GPU-composited green laser beam */}
                  <div className="absolute inset-0 animate-scan-laser flex flex-col justify-end">
                    <div className="h-16 w-full bg-gradient-to-b from-transparent via-emerald-400/15 to-emerald-400/45" />
                    <div className="h-[3px] w-full bg-emerald-400 shadow-[0_0_16px_3px_rgba(16,185,129,0.9)]" />
                  </div>
                </div>
              )}
            </div>

            {isScanning && (
              <div className="mt-4 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium tracking-wide shadow-sm">
                Scanning merchant, totals, and tax…
              </div>
            )}
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`p-6 sm:p-8 min-h-[300px] lg:min-h-[360px] flex flex-col items-center justify-center text-center transition-colors ${
              isDragging ? "bg-emerald-50/60" : "bg-slate-50/40"
            }`}
          >
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-4 text-slate-600">
              <FileImage className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              Drop a US receipt or snap a photo
            </h3>
            <p className="text-sm text-slate-500 max-w-xs mb-6 leading-relaxed">
              Extracts store name, date, total, sales tax, category, and freelancer deductibility in seconds.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-medium rounded-xl transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Take Photo</span>
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="min-h-[44px] px-5 py-2.5 bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-800 border border-slate-300 text-sm font-medium rounded-xl transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Upload Image</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Sample Receipts Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Test With Sample US Receipts
          </h3>
          <span className="text-xs text-slate-400">Live scan</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {SAMPLE_RECEIPTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isScanning}
              onClick={() => onSelectSample(sample)}
              className="group text-left rounded-xl border border-slate-200 hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 bg-slate-50/50 hover:bg-white p-2 transition-all disabled:opacity-50"
            >
              <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-slate-100 mb-2 border border-slate-200/70">
                {failedSamples[sample.id] ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-slate-100 text-slate-500">
                    <FileImage className="w-5 h-5 mb-1" aria-hidden="true" />
                    <span className="text-[11px] font-medium leading-tight">
                      {sample.merchant}
                    </span>
                  </div>
                ) : (
                  <img
                    src={sample.imagePath}
                    alt={`${sample.merchant} sample receipt`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedSamples((prev) => ({ ...prev, [sample.id]: true }))
                    }
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                )}
              </div>
              <p className="text-xs font-medium text-slate-900 truncate">
                {sample.label}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {sample.category}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
