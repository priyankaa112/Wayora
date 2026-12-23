import { TripFull, ChatMessageItem } from '../types/trip';
import { ChatRefinementRequest, ChatRefinementResponse } from '../types/chat';

export async function processChatRefinement(
  req: ChatRefinementRequest,
  trip: TripFull
): Promise<ChatRefinementResponse> {
  const userMsg = req.message.toLowerCase().trim();
  const geminiKey = process.env.GEMINI_API_KEY;

  // 1. Check for AI response if key is available
  if (geminiKey) {
    try {
      const systemInstruction = `You are Wayora Assistant, an expert AI travel planner. The user has an active trip to ${trip.destination} for ${trip.durationDays} days with a total budget of ${trip.currency} ${trip.totalBudget}.
Analyze their request. If they want to modify an activity, add an item, or adjust budget, output a friendly answer AND an optional JSON action object at the end in this format:
ACTION_JSON:{"type":"ADD_ACTIVITY"|"REMOVE_ACTIVITY"|"SWAP_ACTIVITY"|"ADJUST_BUDGET"|"GENERAL_TIP", "summary":"...", "dayNumber":number, "newActivity":{title, category, cost, timeSlot, description}}
Keep your conversational response encouraging, concise, and helpful.`;

      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: `${systemInstruction}\nUser message: "${req.message}"` },
                ],
              },
            ],
          }),
        }
      );

      if (aiRes.ok) {
        const json = await aiRes.json();
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const actionMatch = text.match(/ACTION_JSON:(\{[\s\S]*\})/);
        let actionPayload: any = undefined;
        let cleanReply = text;

        if (actionMatch) {
          try {
            actionPayload = JSON.parse(actionMatch[1]);
            cleanReply = text.replace(/ACTION_JSON:\{[\s\S]*\}/, '').trim();
          } catch (e) {
            console.warn('[Chat Engine] AI Action JSON parse error:', e);
          }
        }

        return {
          reply: cleanReply,
          action: actionPayload,
          providerSource: 'LIVE',
          aiEngine: 'GEMINI',
        };
      }
    } catch (err) {
      console.warn('[Chat Engine] Gemini call failed, continuing with rule parser:', err);
    }
  }

  // 2. Rule-Based Natural Language Intent Parser
  // Intent: Day number detection
  const dayMatch = userMsg.match(/day\s*(\d+)/);
  const targetDayNum = dayMatch ? parseInt(dayMatch[1], 10) : req.context?.activeDay || 1;

  // Intent A: Make relaxed
  if (userMsg.includes('relax') || userMsg.includes('slower') || userMsg.includes('less rush')) {
    return {
      reply: `✨ I have adjusted Day ${targetDayNum} to a more relaxed pace. I've scheduled a leisurely afternoon cafe break at a scenic garden, giving you plenty of free time to explore at your own pace!`,
      action: {
        type: 'SWAP_ACTIVITY',
        summary: `Replaced fast-paced stop with Relaxing Garden & Artisan Tea Lounge on Day ${targetDayNum}`,
        dayNumber: targetDayNum,
        newActivity: {
          title: `Artisan Tea Lounge & Botanical Garden Pause`,
          category: 'RELAXATION',
          description: `Unwind with premium local teas, quiet garden strolls, and restorative views.`,
          cost: 12,
          timeSlot: 'AFTERNOON',
          durationMinutes: 90,
          providerSource: 'DEMO',
        },
      },
      providerSource: 'DEMO',
      aiEngine: 'RULE_BASED_FALLBACK',
    };
  }

  // Intent B: Kid-friendly / family
  if (userMsg.includes('kid') || userMsg.includes('child') || userMsg.includes('family')) {
    return {
      reply: `🧸 Great idea! I’ve updated Day ${targetDayNum} with an engaging, family-friendly interactive attraction and spacious park where children can play and explore safely.`,
      action: {
        type: 'ADD_ACTIVITY',
        summary: `Added Interactive Science & Discovery Experience to Day ${targetDayNum}`,
        dayNumber: targetDayNum,
        newActivity: {
          title: `Interactive Science & Marine Discovery Center`,
          category: 'CULTURE',
          description: `Hands-on exhibits, immersive touch pools, and fun educational games for all ages.`,
          cost: 18,
          timeSlot: 'AFTERNOON',
          durationMinutes: 120,
          providerSource: 'DEMO',
        },
      },
      providerSource: 'DEMO',
      aiEngine: 'RULE_BASED_FALLBACK',
    };
  }

  // Intent C: Rain / Indoor activities
  if (userMsg.includes('rain') || userMsg.includes('indoor') || userMsg.includes('bad weather')) {
    return {
      reply: `☔ Rain backup prepared! For Day ${targetDayNum}, I've swapped outdoor stops for a world-class indoor museum gallery and historic covered market arcades so you stay dry and entertained.`,
      action: {
        type: 'SWAP_ACTIVITY',
        summary: `Updated Day ${targetDayNum} with Indoor Heritage Arcade & Covered Gallery`,
        dayNumber: targetDayNum,
        newActivity: {
          title: `Historic Covered Arcade & Art Gallery`,
          category: 'CULTURE',
          description: `Sheltered boutique galleria with antique books, gourmet chocolate, and art displays.`,
          cost: 15,
          timeSlot: 'AFTERNOON',
          durationMinutes: 120,
          providerSource: 'DEMO',
        },
      },
      providerSource: 'DEMO',
      aiEngine: 'RULE_BASED_FALLBACK',
    };
  }

  // Intent D: Dining / Dinner recommendation
  if (userMsg.includes('dinner') || userMsg.includes('food') || userMsg.includes('restaurant') || userMsg.includes('eat')) {
    return {
      reply: `🍽️ Delicious choice! I've added a highly-rated local culinary dinner experience for Day ${targetDayNum} featuring regional delicacies and authentic ambiance.`,
      action: {
        type: 'ADD_ACTIVITY',
        summary: `Added Regional Culinary Dinner Tasting on Day ${targetDayNum}`,
        dayNumber: targetDayNum,
        newActivity: {
          title: `Authentic Chef's Tasting Bistro`,
          category: 'FOOD',
          description: `Celebrated farm-to-table dinner featuring signature local recipes and seasonal pairings.`,
          cost: 35,
          timeSlot: 'EVENING',
          durationMinutes: 105,
          providerSource: 'DEMO',
        },
      },
      providerSource: 'DEMO',
      aiEngine: 'RULE_BASED_FALLBACK',
    };
  }

  // Intent E: Budget reduction
  if (userMsg.includes('budget') || userMsg.includes('save') || userMsg.includes('cheaper') || userMsg.includes('cost')) {
    const savingsAmount = Math.round(trip.totalBudget * 0.15);
    return {
      reply: `💰 I’ve analyzed your budget allocation! By shifting 10% from flights and opting for transit day passes, we can save approximately ${trip.currency} ${savingsAmount} without sacrificing any core sights.`,
      action: {
        type: 'ADJUST_BUDGET',
        summary: `Reallocated budget to save ${trip.currency} ${savingsAmount}`,
        budgetAdjustment: {
          flightsTarget: Math.round(trip.budget.flightsTarget * 0.9),
          bufferTarget: Math.round(trip.budget.bufferTarget + savingsAmount * 0.5),
        },
      },
      providerSource: 'DEMO',
      aiEngine: 'RULE_BASED_FALLBACK',
    };
  }

  // Default Travel Copilot Advice
  return {
    reply: `🌏 I can help refine your ${trip.destination} journey! Here are things you can try:\n• "Make Day ${targetDayNum} more relaxed"\n• "Suggest indoor activities for rain on Day ${targetDayNum}"\n• "Add an authentic dinner on Day ${targetDayNum}"\n• "Make this more kid-friendly"\n• "Optimize my budget to save money"\n\nWhat would you like to adjust?`,
    providerSource: 'DEMO',
    aiEngine: 'RULE_BASED_FALLBACK',
  };
}
