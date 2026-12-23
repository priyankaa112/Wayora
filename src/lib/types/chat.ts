import { ChatMessageItem } from './trip';

export interface ChatRefinementRequest {
  tripId: string;
  message: string;
  context?: {
    destination: string;
    durationDays: number;
    activeDay?: number;
    budgetTotal: number;
    currency: string;
  };
}

export interface ChatRefinementResponse {
  reply: string;
  action?: ChatMessageItem['actionPayload'];
  providerSource: 'LIVE' | 'DEMO';
  aiEngine: 'GEMINI' | 'OPENAI' | 'RULE_BASED_FALLBACK';
}
