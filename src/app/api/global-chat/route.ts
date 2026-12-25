import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { message, history } = await req.json();

    if (!message) {
      return NextResponse.json({ success: false, error: 'Message is required' }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY;

    if (!geminiKey) {
      // Fallback for demo mode if no API key is provided
      const lowerMsg = message.toLowerCase();
      let reply = "I'm your Wayora travel assistant. I can help you plan your trip, estimate costs, and suggest destinations! (Demo Mode: Add GEMINI_API_KEY for live AI response)";

      if (lowerMsg.includes('tokyo') || lowerMsg.includes('japan')) {
        reply = "Tokyo is an incredible destination! You should visit the Senso-ji Temple, Shibuya Crossing, and try the local sushi at Tsukiji. A 5-day trip usually costs around $2,500 - $3,500 depending on your tier.";
      } else if (lowerMsg.includes('budget') || lowerMsg.includes('cost') || lowerMsg.includes('expense')) {
        reply = "Travel expenses vary by destination. For a moderate tier, budget around $150-$250 per day including accommodation and food. Wayora's budget optimizer can help you refine this accurately!";
      } else if (lowerMsg.includes('paris') || lowerMsg.includes('france')) {
        reply = "Paris is the city of light and art. Don't miss the Louvre, the Eiffel Tower, and a sunset cruise on the Seine. It's perfect for those interested in architecture and gastronomy.";
      } else if (lowerMsg.includes('flight') || lowerMsg.includes('transport')) {
        reply = "Wayora compares flights, trains, and buses to find the most efficient route. In Europe, high-speed trains are often faster and more scenic than short flights!";
      }

      return NextResponse.json({ success: true, reply });
    }

    // Call Gemini API for real AI response
    const prompt = `You are a world-class travel expert for Wayora, a calm and organized travel planning platform. 
    Users ask you about travel destinations, tourist attractions, trip planning, accommodation, transportation, expenses, and recommendations.
    Maintain a modern, helpful, and professional tone consistent with a premium travel brand.
    Keep responses concise but highly informative.
    
    User History: ${JSON.stringify(history)}
    Current Message: ${message}`;

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!aiRes.ok) {
      throw new Error(`Gemini API error: ${aiRes.status}`);
    }

    const aiJson = await aiRes.json();
    const reply = aiJson.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't process that. Please try again.";

    return NextResponse.json({ success: true, reply });
  } catch (err: any) {
    console.error('[Global Chat API] Error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
