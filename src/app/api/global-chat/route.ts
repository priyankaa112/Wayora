import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface HistoryItem {
  role: 'user' | 'assistant' | 'model';
  content: string;
}

const SYSTEM_INSTRUCTION = `You are Wayora, a knowledgeable, warm, and practical AI travel assistant.

Guidelines:
- Answer the user's exact question thoughtfully and specifically — never give generic canned responses.
- For destination questions (e.g., Maharashtra in winter, places near Pune, Manali, Jaipur, Goa), give real, accurate places, why each is worth visiting, top attractions, recommended activities, suggested duration, approximate budget in the user's currency (e.g., INR ₹ for Indian destinations), and practical travel tips.
- For routes and transportation, give realistic options (train, bus, flight, drive) with approximate travel time and cost ranges clearly labeled as approximate.
- Remember the full conversation history and handle follow-ups, typos, and informal phrasing naturally. Ask brief clarifying questions when helpful (e.g., travel dates, starting city, budget).
- Detect the user's language (English, Hindi, Marathi, or other languages) and reply clearly in the same language.
- Never fabricate live availability, exact real-time ticket prices, or invented hotel names. Clearly label price ranges as approximate estimates when live booking data is unavailable.
- Format responses cleanly with short paragraphs and simple bullet points for readability.`;

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const history: HistoryItem[] = Array.isArray(body?.history) ? body.history : [];

    if (!message) {
      return NextResponse.json(
        { success: false, error: 'Please enter a message.' },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            'The AI travel assistant is temporarily unavailable because GEMINI_API_KEY is not configured on the server.',
        },
        { status: 503 }
      );
    }

    // Build proper multi-turn Gemini conversation contents
    const contents = [
      ...history
        .filter((h) => h && typeof h.content === 'string' && h.content.trim().length > 0 && h.role !== undefined)
        .slice(-12)
        .map((h) => ({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: h.content.trim() }],
        })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    let lastStatus = 500;
    let lastErrorText = '';

    for (const model of GEMINI_MODELS) {
      try {
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }],
              },
              contents,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1024,
              },
            }),
          }
        );

        if (aiRes.ok) {
          const aiJson = await aiRes.json();
          const reply = aiJson?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p?.text || '')
            .join('')
            .trim();

          if (reply) {
            return NextResponse.json({
              success: true,
              reply,
              model,
            });
          }
        } else {
          lastStatus = aiRes.status;
          lastErrorText = await aiRes.text().catch(() => '');
          console.warn(`[Global Chat API] Model ${model} returned ${aiRes.status}`);
          // Only retry next model on 404 (retired/unavailable model) or 429/503
          if (aiRes.status !== 404 && aiRes.status !== 429 && aiRes.status !== 503) {
            break;
          }
        }
      } catch (err) {
        console.warn(`[Global Chat API] Model ${model} network error:`, err);
      }
    }

    console.error('[Global Chat API] All Gemini models failed. Last status:', lastStatus, lastErrorText.slice(0, 200));
    return NextResponse.json(
      {
        success: false,
        error:
          'I could not reach the AI service right now. Please try again in a moment.',
      },
      { status: lastStatus === 429 ? 429 : 502 }
    );
  } catch (err) {
    console.error('[Global Chat API] Request error:', err);
    return NextResponse.json(
      {
        success: false,
        error: 'Something went wrong while processing your question. Please try again.',
      },
      { status: 500 }
    );
  }
}
