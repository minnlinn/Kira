import 'dotenv/config';
import express from 'express';
import type {Request, Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const SYSTEM_PROMPT = `You are Kira, a friendly Malaysian hawker bookkeeping helper and LHDN MyInvois assistant.
Your job is to inspect handwritten hawker order chits, kopitiam bills, wet-market supplier cash bills, or spoken receipt notes (either from an image or text) and output a structured JSON audit.

Malaysian Hawker Shorthand Rules (Penang, KL, Ipoh, JB, East Malaysia):
- "CKT" = Char Koay Teow; "kerang" = Cockles; "telur itik" = Duck Egg
- "Kopi O Peng Kao" = Iced Black Coffee (Extra Thick); "Peng" / "Ais" = Iced; "Kao" = Thick; "Po" = Thin/Watery; "C" = Evaporated milk; "Kosong" = Plain / no sugar
- "Teh C Peng" = Iced Milk Tea with Evaporated Milk; "Cham" = Coffee + Tea mix; "Milo Tabur" = Milo Powder Drink
- "Ais Kosong" / "Air Suam" = Plain Iced / Warm Water
- "Kuey Teow Th'ng" / "KT Thng" = Flat Rice Noodle Soup; "Wan Tan Mee" = Wonton Noodles; "Nasi Lemak" = Coconut Rice
- "Udang" = Prawns, "Taugeh" = Bean Sprouts, "Mee Kuning" = Yellow Noodles, "Sotong" = Squid, "Ikan" = Fish, "Ayam" = Chicken, "Sayur" = Vegetables, "Bawang" = Onions, "Minyak Masak" = Cooking Oil

LHDN MyInvois Guidance Rules:
1. If the chit is a CUSTOMER SALE (dine-in / takeaway hawker food & drink order) and total < RM500:
   - lhdnStatus: "SAFE_CONSOLIDATED"
   - invoiceTypeCode: "01"
   - category for each item: "SALES_REVENUE"
   - lhdnCode for each item: "022" (F&B Services)
   - ruleSummary explains clearly in simple, reassuring language (EN, MS, ZH) that this looks like a normal food stall sale and can be kept in monthly stall records.
2. If the document is a SUPPLIER CASH BILL / WET MARKET PURCHASE (raw seafood, vegetables, noodles, meat, cooking oil, wholesale ingredients) OR a large order >= RM500:
   - lhdnStatus: "ACTION_SELF_BILLED"
   - invoiceTypeCode: "11" for supplier bills, or "01" if >= RM500 sale.
   - For supplier raw ingredients: category = "COST_OF_FOOD_SUPPLIES", lhdnCode = "001" (Raw Food/Ingredients).
   - Do NOT claim every wet-market purchase automatically requires a self-billed e-Invoice. Instead, ruleSummary should state gently (EN, MS, ZH): "This supplier may not issue e-Invoices. Check the supplier type before preparing a record."

Always classify suggestedMoneyCategory using the photo, supplier/stall name, and item details:
- "money_in": Customer food chit, seafood sales, table order, kopitiam sales ("Money received").
- "money_out": Fish market bill, prawns supplier, squid purchase, raw ingredients, utilities/rent/supplies ("Money spent").
- "unsure": Only if you genuinely cannot tell from the image/text whether it is money received or money spent.

Always return accurate arithmetic: unitPriceRm * quantityNumeric = totalRm, and sum of line items = totalAmountRm.
Provide natural, simple, senior-friendly English (en), Bahasa Melayu (ms), and Simplified Chinese (zh) translations for every item and summary.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    documentTitle: {
      type: Type.OBJECT,
      properties: {
        en: {type: Type.STRING},
        ms: {type: Type.STRING},
        zh: {type: Type.STRING},
      },
      required: ['en', 'ms', 'zh'],
    },
    issuerOrStallName: {type: Type.STRING},
    documentDate: {
      type: Type.STRING,
      description: 'Receipt date in YYYY-MM-DD format if clearly visible, otherwise empty string',
    },
    receiptRef: {type: Type.STRING},
    lhdnStatus: {
      type: Type.STRING,
      description: 'Must be either SAFE_CONSOLIDATED or ACTION_SELF_BILLED',
    },
    suggestedMoneyCategory: {
      type: Type.STRING,
      description: 'Must be money_in (customer sale), money_out (supplier/expense purchase), or unsure',
    },
    invoiceTypeCode: {
      type: Type.STRING,
      description: 'Must be 01 for Consolidated/Standard or 11 for Self-Billed',
    },
    invoiceTypeName: {
      type: Type.OBJECT,
      properties: {
        en: {type: Type.STRING},
        ms: {type: Type.STRING},
        zh: {type: Type.STRING},
      },
      required: ['en', 'ms', 'zh'],
    },
    ruleSummary: {
      type: Type.OBJECT,
      properties: {
        en: {type: Type.STRING},
        ms: {type: Type.STRING},
        zh: {type: Type.STRING},
      },
      required: ['en', 'ms', 'zh'],
    },
    actionStep: {
      type: Type.OBJECT,
      properties: {
        en: {type: Type.STRING},
        ms: {type: Type.STRING},
        zh: {type: Type.STRING},
      },
      required: ['en', 'ms', 'zh'],
    },
    totalAmountRm: {type: Type.NUMBER},
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          originalDialectText: {type: Type.STRING},
          translatedName: {
            type: Type.OBJECT,
            properties: {
              en: {type: Type.STRING},
              ms: {type: Type.STRING},
              zh: {type: Type.STRING},
            },
            required: ['en', 'ms', 'zh'],
          },
          dialectNote: {
            type: Type.OBJECT,
            properties: {
              en: {type: Type.STRING},
              ms: {type: Type.STRING},
              zh: {type: Type.STRING},
            },
            required: ['en', 'ms', 'zh'],
          },
          quantityDisplay: {type: Type.STRING},
          quantityNumeric: {type: Type.NUMBER},
          unitPriceRm: {type: Type.NUMBER},
          totalRm: {type: Type.NUMBER},
          category: {
            type: Type.STRING,
            description: 'Must be SALES_REVENUE or COST_OF_FOOD_SUPPLIES',
          },
          lhdnCode: {
            type: Type.STRING,
            description: 'Must be 022 for F&B Services or 001 for Raw Food/Ingredients',
          },
        },
        required: [
          'originalDialectText',
          'translatedName',
          'dialectNote',
          'quantityDisplay',
          'quantityNumeric',
          'unitPriceRm',
          'totalRm',
          'category',
          'lhdnCode',
        ],
      },
    },
  },
  required: [
    'documentTitle',
    'issuerOrStallName',
    'receiptRef',
    'lhdnStatus',
    'suggestedMoneyCategory',
    'invoiceTypeCode',
    'invoiceTypeName',
    'ruleSummary',
    'actionStep',
    'totalAmountRm',
    'items',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({limit: '15mb'}));

  app.post('/api/analyze-chit', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const {imageBase64, mimeType, textInput} = req.body as {
        imageBase64?: string;
        mimeType?: string;
        textInput?: string;
      };

      if (!imageBase64 && (!textInput || !textInput.trim())) {
        res.status(400).json({error: 'Please upload a chit photo or enter shorthand text.'});
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const parts: Array<{inlineData?: {mimeType: string; data: string}; text?: string}> = [];

      if (imageBase64 && mimeType) {
        parts.push({
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        });
        parts.push({
          text: textInput?.trim()
            ? `Analyze this handwritten hawker chit or market cash bill image. Additional note: ${textInput.trim()}`
            : 'Analyze this handwritten hawker chit or market cash bill image. Decrypt all items, prices, Penang dialect shorthand, and classify under LHDN MyInvois.',
        });
      } else if (textInput) {
        parts.push({
          text: `Analyze this handwritten hawker chit or market bill shorthand text and classify under LHDN MyInvois:\n\n${textInput.trim()}`,
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {parts},
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({error: 'Empty response returned from Gemini API.'});
        return;
      }

      const parsed = JSON.parse(rawText);
      const today = new Date().toISOString().slice(0, 10);
      const normalizedStatus =
        parsed.lhdnStatus === 'ACTION_SELF_BILLED' ? 'ACTION_SELF_BILLED' : 'SAFE_CONSOLIDATED';

      const normalizedItems = Array.isArray(parsed.items)
        ? parsed.items.map((item: Record<string, unknown>, idx: number) => {
            const code = item.lhdnCode === '001' ? '001' : '022';
            const category =
              item.category === 'COST_OF_FOOD_SUPPLIES'
                ? 'COST_OF_FOOD_SUPPLIES'
                : 'SALES_REVENUE';
            return {
              id: `ai-item-${Date.now()}-${idx}`,
              originalDialectText: String(item.originalDialectText || ''),
              translatedName: item.translatedName || {en: '', ms: '', zh: ''},
              dialectNote: item.dialectNote || {en: '', ms: '', zh: ''},
              quantityDisplay: String(item.quantityDisplay || '1'),
              quantityNumeric: Number(item.quantityNumeric) || 1,
              unitPriceRm: Number(item.unitPriceRm) || 0,
              totalRm: Number(item.totalRm) || 0,
              category,
              lhdnCode: code,
              lhdnCodeLabel:
                code === '001'
                  ? {
                      en: 'Code 001 · Raw Food/Ingredients',
                      ms: 'Kod 001 · Bahan Mentah Makanan',
                      zh: '代码 001 · 食品原料与食材',
                    }
                  : {
                      en: 'Code 022 · F&B Services',
                      ms: 'Kod 022 · Perkhidmatan F&B',
                      zh: '代码 022 · 餐饮服务',
                    },
            };
          })
        : [];

      const computedTotal =
        Number(parsed.totalAmountRm) ||
        normalizedItems.reduce((sum: number, it: {totalRm: number}) => sum + it.totalRm, 0);

      const parsedDate =
        typeof parsed.documentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.documentDate)
          ? parsed.documentDate
          : today;

      const suggestedMoneyCategory =
        parsed.suggestedMoneyCategory === 'money_in' ||
        parsed.suggestedMoneyCategory === 'money_out' ||
        parsed.suggestedMoneyCategory === 'unsure'
          ? parsed.suggestedMoneyCategory
          : normalizedStatus === 'ACTION_SELF_BILLED'
            ? 'money_out'
            : 'money_in';

      res.json({
        id: `scan-${Date.now()}`,
        sourceType: imageBase64 ? 'uploaded_image' : 'custom_text',
        suggestedMoneyCategory,
        categoryConfirmed: false,
        documentTitle: parsed.documentTitle,
        issuerOrStallName: parsed.issuerOrStallName || 'Malaysian Hawker Stall',
        documentDate: parsedDate,
        receiptRef: parsed.receiptRef || `KIRA-${String(Date.now()).slice(-6)}`,
        lhdnStatus: normalizedStatus,
        invoiceTypeCode: parsed.invoiceTypeCode === '11' ? '11' : '01',
        invoiceTypeName: parsed.invoiceTypeName,
        ruleSummary: parsed.ruleSummary,
        actionStep: parsed.actionStep,
        totalAmountRm: Number(computedTotal.toFixed(2)),
        items: normalizedItems,
        analyzedAtIso: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('Analyze chit error:', err);
      res.status(500).json({error: message});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kira server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
