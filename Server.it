import "dotenv/config";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { EXPENSE_CATEGORIES, type ExpenseCategory, type ExtractedReceipt } from "./src/types/receipt.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const SYSTEM_INSTRUCTION = `You are an expert US receipt and expense scanner AI for a mobile app.
Analyze the uploaded receipt image and extract details accurately in clean JSON format only.
Follow these strict rules:
1. merchant_name: Name of the store or vendor (clean, readable). Return null if unreadable or missing.
2. date: Date of purchase formatted strictly as YYYY-MM-DD. Return null if unreadable or missing.
3. total_amount: Final total charged as a standard US decimal number without currency symbols. Return null if unreadable or missing.
4. tax_amount: Sales tax or VAT amount as a standard US decimal number without currency symbols. Return null if unreadable, missing, or not explicitly listed.
5. currency: 3-letter ISO currency code (default "USD" if clearly a US receipt with $). Return null if unreadable or indeterminate.
6. category: Choose the best fit strictly from: Fuel & Gas, Vehicle Maintenance, Meals & Dining, Office Supplies, Travel, Software & Subscriptions, Equipment, Other. Return null if completely unreadable.
7. is_tax_deductible_hint: Start with "Yes", "Maybe", or "No", followed by a brief 1-line general hint for US freelancers/small businesses (noting this is general guidance, not official tax advice). Return null if unreadable.
8. summary: Short ~5-word description of items bought (e.g., "Unleaded gasoline fuel fill-up" or "Printer paper, pens, USB-C hub"). Return null if unreadable.
Never invent numbers that are not printed on the receipt.`;

function normalizeDecimal(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? Number(value.toFixed(2)) : null;
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,\s]/g, "");
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : null;
  }
  return null;
}

function normalizeString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;
  return trimmed;
}

function normalizeCategory(value: unknown): ExpenseCategory | null {
  const str = normalizeString(value);
  if (!str) return null;
  const match = EXPENSE_CATEGORIES.find(
    (cat) => cat.toLowerCase() === str.toLowerCase()
  );
  return match ?? "Other";
}

function sanitizeReceipt(raw: Record<string, unknown>): ExtractedReceipt {
  return {
    merchant_name: normalizeString(raw.merchant_name),
    date: normalizeString(raw.date),
    total_amount: normalizeDecimal(raw.total_amount),
    tax_amount: normalizeDecimal(raw.tax_amount),
    currency: normalizeString(raw.currency),
    category: normalizeCategory(raw.category),
    is_tax_deductible_hint: normalizeString(raw.is_tax_deductible_hint),
    summary: normalizeString(raw.summary),
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/scan-receipt", async (req: Request, res: Response) => {
    const startTime = Date.now();
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.",
        });
        return;
      }

      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
        res.status(400).json({ error: "Missing receipt image data." });
        return;
      }

      const normalizedMime =
        typeof mimeType === "string" && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
          ? mimeType.toLowerCase() === "image/jpg"
            ? "image/jpeg"
            : mimeType.toLowerCase()
          : "image/jpeg";

      // Strip data URL prefix if client sent one
      const base64Payload = imageBase64.includes(",")
        ? imageBase64.split(",")[1]
        : imageBase64;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: base64Payload,
              },
            },
            {
              text: "Extract the US receipt and expense details from this image in clean JSON format.",
            },
          ],
        },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              merchant_name: {
                type: Type.STRING,
                nullable: true,
                description: "Name of the store or vendor, or null if unreadable.",
              },
              date: {
                type: Type.STRING,
                nullable: true,
                description: "Purchase date formatted as YYYY-MM-DD, or null if missing.",
              },
              total_amount: {
                type: Type.NUMBER,
                nullable: true,
                description: "Final total amount as a US decimal number without currency symbols, or null.",
              },
              tax_amount: {
                type: Type.NUMBER,
                nullable: true,
                description: "Sales tax amount as a US decimal number without currency symbols, or null.",
              },
              currency: {
                type: Type.STRING,
                nullable: true,
                description: "Three-letter currency code such as USD, or null.",
              },
              category: {
                type: Type.STRING,
                nullable: true,
                enum: [...EXPENSE_CATEGORIES],
                description: "Best fitting US business expense category.",
              },
              is_tax_deductible_hint: {
                type: Type.STRING,
                nullable: true,
                description:
                  "Yes / Maybe / No followed by a brief 1-line general hint for US freelancers/small business, not official tax advice.",
              },
              summary: {
                type: Type.STRING,
                nullable: true,
                description: "Short 5-word description of items bought.",
              },
            },
            required: [
              "merchant_name",
              "date",
              "total_amount",
              "tax_amount",
              "currency",
              "category",
              "is_tax_deductible_hint",
              "summary",
            ],
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "The scanner returned an empty response. Please try a clearer receipt photo.",
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: "Could not parse structured JSON from receipt scan.",
        });
        return;
      }

      const receipt = sanitizeReceipt(parsed);
      const durationMs = Date.now() - startTime;

      res.json({
        receipt,
        durationMs,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to analyze receipt image.";
      const status =
        typeof (err as { status?: number })?.status === "number"
          ? (err as { status: number }).status
          : 500;

      if (status === 403 || message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")) {
        res.status(403).json({
          error:
            "Gemini API key was rejected or missing. Please verify your API key in Settings > Secrets.",
        });
        return;
      }

      if (status === 429 || message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "Rate limit reached. Please wait a moment and scan again.",
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`LedgerSnap server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
