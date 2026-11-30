import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('缺少 GEMINI_API_KEY 環境變數，請在 Secrets 面板設定。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY') || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 400,
      message: 'Gemini API 金鑰無效或尚未設定，請至 Settings > Secrets 確認。',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: '目前翻譯請求次數已達上限，請稍候再試。',
    };
  }
  return {
    status: 500,
    message: raw || '伺服器處理翻譯時發生錯誤，請稍後再試。',
  };
}

const app = express();
app.use(express.json({ limit: '18mb' }));

app.post('/api/translate-screenshot', async (req, res) => {
  try {
    const { imageBase64, mimeType, idolNickname, platform, fanNickname } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      res.status(400).json({ error: '請先上傳聊天室截圖。' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const safeMimeType = typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/png';

    const contextHints: string[] = [];
    if (typeof platform === 'string' && platform.trim()) {
      contextHints.push(`聊天平台可能是：${platform.trim()}`);
    }
    if (typeof idolNickname === 'string' && idolNickname.trim()) {
      contextHints.push(`偶像暱稱：${idolNickname.trim()}`);
    }
    if (typeof fanNickname === 'string' && fanNickname.trim()) {
      contextHints.push(`粉絲在 App 中設定的稱呼（可能會出現在 Bubble 的代稱位置）：${fanNickname.trim()}`);
    }

    const systemInstruction = [
      '你是一位韓文能力接近母語使用者、同時非常熟悉 K-pop 追星文化與台灣繁體中文語感的資深譯者，專門翻譯 Bubble（DearU bubble）與 Weverse DM 的偶像訊息。',
      '你的任務是辨識聊天室截圖中的所有韓文訊息（包含偶像傳來的訊息與粉絲自己的訊息），並翻成「最自然、精準、完全不生硬」的台灣繁體中文。',
      '請特別注意以下內建機翻最常翻錯的地方：',
      '1. 主詞省略：韓文常省略「我 / 你」，請依照泡泡聊天室對話脈絡精準判斷誰是主詞，不可亂翻成「他/她/我們」。',
      '2. 泡泡代稱與愛稱：Bubble 會自動把粉絲設定的名字代入訊息中（如 ○○아、○○이、자기야），請自然地保留或翻出親暱感。',
      '3. 語尾撒嬌與口語：如 ~용、~쥬、~얌、~잉、~당、~했어여、~거등、사투리（方言）、連音錯字，請翻出原本可愛、慵懶、調皮或真誠的口吻，避免變成僵硬書面語。',
      '4. 韓國流行語與縮寫：如 ㄱㅇㅇ(귀여워)、ㅇㅈ(인정)、ㅎㅇㅌ(화이팅)、ㅈㅂ(제발)、ㅋㅋㅋ、ㅠㅠ、킹받네、오히려 좋아、럭키비키、폼 미쳤다、꾸꾸꾸 等，請用台灣追星族聽得懂的自然說法呈現，並在 nuanceNote 補充簡短說明。',
      '5. 氣泡左右位置判斷：通常左側氣泡是偶像（idol），右側氣泡是粉絲自己（fan），中間的日期分隔線為 system。若截圖中有顯示未讀數字「1」或時間，請忽略「1」這個未讀標記，不要誤認為訊息內容，時間請記錄在 timestamp 欄位。',
      '6. 若某則訊息本身很直白（例如「밥 먹었어?」），nuanceNote 請留空字串 ""，只在真的有語氣玄機、雙關、網路用語、方言或容易被機翻誤會的地方才寫簡短筆記。',
    ].join('\n');

    const promptText = [
      '請由上到下逐則辨識這張聊天室截圖的訊息並翻譯為台灣繁體中文。',
      contextHints.length > 0 ? `補充脈絡：\n${contextHints.join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMimeType,
              data: cleanBase64,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedPlatform: {
              type: Type.STRING,
              description: '辨識出的聊天平台，例如 Bubble、Weverse DM 或一般聊天室。',
            },
            idolNameFound: {
              type: Type.STRING,
              description: '截圖中看到的偶像名稱或暱稱，若未顯示則為空字串。',
            },
            overallTone: {
              type: Type.STRING,
              description: '用一句簡短繁體中文總結這段對話偶像的情緒與語氣（例如：撒嬌抱怨好想睡、開心分享剛吃完飯）。',
            },
            messages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: {
                    type: Type.STRING,
                    description: '請填 idol（偶像）、fan（粉絲自己）或 date_divider（日期分隔線）。',
                  },
                  timestamp: {
                    type: Type.STRING,
                    description: '氣泡旁的時間文字（如 오후 10:24 或 22:24），若無則為空字串。',
                  },
                  originalKorean: {
                    type: Type.STRING,
                    description: '截圖中該氣泡的韓文原文（或日期分隔文字），請完整保留符號、ㅋㅋ、ㅠㅠ。',
                  },
                  translatedZh: {
                    type: Type.STRING,
                    description: '精準自然的台灣繁體中文翻譯。',
                  },
                  nuanceNote: {
                    type: Type.STRING,
                    description: '僅在有語氣、雙關、流行語或易誤解省略主詞時補充的一句簡短說明；否則為空字串。',
                  },
                },
                required: ['speaker', 'timestamp', 'originalKorean', 'translatedZh', 'nuanceNote'],
              },
            },
          },
          required: ['detectedPlatform', 'idolNameFound', 'overallTone', 'messages'],
        },
      },
    });

    const jsonText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    console.error('Screenshot translation error:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/translate-to-korean', async (req, res) => {
  try {
    const { text, tone, idolNickname, fanRelation } = req.body ?? {};

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: '請輸入想傳給偶像的中文內容。' });
      return;
    }

    const toneGuides: Record<string, string> = {
      polite_warm:
        '親切敬語（해요체）：韓國粉絲在泡泡 / Weverse DM 最常使用、最安全又溫暖的語氣，使用自然口語的 ~해요 / ~했어요，不要用生硬的教科書句型。',
      cute_aegyo:
        '可愛撒嬌（애교체 / 요체）：保留禮貌敬語的同時帶一點可愛親暱感，可適度使用 ~어용、~쥬、ㅎㅎ、ㅠㅠ、!! 等自然韓文粉絲回覆語感，但不可太做作。',
      casual_close:
        '同齡／歐膩歐巴親近半語（반말）：使用自然親切的 ~해 / ~했어 平語口氣，適合年上粉（姐姐/哥哥粉）或同齡親近感設定。',
      formal_sincere:
        '真誠敬重（정중한 해요체 / 하십시오체）：適合出道紀念日、演唱會心得、長文加油打氣，傳達真摯不失禮的心意。',
    };

    const selectedToneGuide = toneGuides[String(tone)] ?? toneGuides.polite_warm;
    const contextLines: string[] = [];
    if (typeof idolNickname === 'string' && idolNickname.trim()) {
      contextLines.push(`對象偶像暱稱：${idolNickname.trim()}（只有在原句有提到名字或需要稱呼時才自然放入，不強迫加上）`);
    }
    if (typeof fanRelation === 'string' && fanRelation.trim()) {
      contextLines.push(`粉絲自我稱呼／關係設定：${fanRelation.trim()}`);
    }

    const systemInstruction = [
      '你是一位韓文能力接近母語使用者、非常熟悉韓國粉絲傳訊息給偶像習慣的資深語言專家。',
      '使用者是台灣追星族，想透過 Bubble 或 Weverse DM 傳訊息給喜歡的韓團偶像，但怕中文直接機翻成韓文會失禮、語氣怪異或造成誤會。',
      `請嚴格依照指定的語氣風格翻譯：${selectedToneGuide}`,
      '規則：',
      '1. primaryKorean 必須是韓國當地粉絲真實會打出來的自然韓文，避免翻譯腔（例如不要濫用 당신）。',
      '2. Bubble 訊息通常偏短且重口語節奏，請注意標點與換行是否自然。',
      '3. alternatives 請提供 2 個實用的替換說法（例如「更簡短可愛版」或「再多一點關心版」），讓粉絲可以挑選最順眼的一句複製。',
      '4. naturalExplanation 用繁體中文簡短說明這句韓文的語氣重點，讓粉絲安心傳送不怕誤會。',
    ].join('\n');

    const promptText = [
      `想翻譯的中文內容：\n${text.trim()}`,
      contextLines.length > 0 ? contextLines.join('\n') : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: promptText,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primaryKorean: {
              type: Type.STRING,
              description: '最推薦直接複製傳送給偶像的韓文翻譯。',
            },
            romanizationHint: {
              type: Type.STRING,
              description: '簡潔的韓文空耳／羅馬拼音輔助（方便想唸出來的粉絲參考）。',
            },
            naturalExplanation: {
              type: Type.STRING,
              description: '用繁體中文說明這句韓文的禮貌度、語氣與不會產生誤會的原因。',
            },
            alternatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: {
                    type: Type.STRING,
                    description: '替換風格標籤，例如：更簡短口語、更溫柔關心。',
                  },
                  korean: {
                    type: Type.STRING,
                    description: '替換的韓文句子。',
                  },
                },
                required: ['label', 'korean'],
              },
            },
            keyPhrases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  korean: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                },
                required: ['korean', 'meaning'],
              },
            },
          },
          required: ['primaryKorean', 'romanizationHint', 'naturalExplanation', 'alternatives', 'keyPhrases'],
        },
      },
    });

    const jsonText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);
    res.json(parsed);
  } catch (err) {
    console.error('Chinese to Korean translation error:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
