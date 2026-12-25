'use client';

import React, { useState, useRef, useEffect } from 'react';
import { TripFull, ChatMessageItem } from '@/lib/types/trip';
import {
  MessageSquare,
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Zap,
  CheckCircle,
  HelpCircle,
  Minimize2,
  Maximize2,
} from 'lucide-react';

interface TripAssistantChatProps {
  trip: TripFull;
  activeDay: number;
  onTripUpdated: (updatedTrip: TripFull) => void;
}

export function TripAssistantChat({
  trip,
  activeDay,
  onTripUpdated,
}: TripAssistantChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>(trip.chatMessages || []);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (trip.chatMessages && trip.chatMessages.length > 0) {
      setMessages(trip.chatMessages);
    }
  }, [trip.chatMessages]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const quickPrompts = [
    `Make Day ${activeDay} more relaxed`,
    `Suggest indoor backup for Day ${activeDay}`,
    `Add an authentic local dinner on Day ${activeDay}`,
    `Make this trip more kid-friendly`,
    `Optimize budget to save money`,
  ];

  async function handleSendMessage(textToSend?: string) {
    const text = textToSend || inputValue;
    if (!text.trim() || isLoading) return;

    setInputValue('');

    const tempUserMsg: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      tripId: trip.id,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: trip.id,
          message: text,
          context: {
            destination: trip.destination,
            durationDays: trip.durationDays,
            activeDay,
            budgetTotal: trip.totalBudget,
            currency: trip.currency,
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error('[Chat] Server error:', res.status, errText);
        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            ...tempUserMsg,
            content: text + '\n\n⚠️ Chat service unavailable. Please try again.',
          },
        ]);
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      if (data.success) {
        const assistantMsg: ChatMessageItem = {
          id: data.messageId || `assist-${Date.now()}`,
          tripId: trip.id,
          role: 'assistant',
          content: data.reply,
          actionPayload: data.action,
          applied: Boolean(data.action),
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);

        if (data.trip) {
          onTripUpdated(data.trip);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            tripId: trip.id,
            role: 'assistant',
            content: `⚠️ Sorry, I ran into an issue: ${data.error || 'Please try again.'}`,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          tripId: trip.id,
          role: 'assistant',
          content: `⚠️ Network error communicating with Wayora Copilot.`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 990,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.8rem 1.3rem',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#0B6B50',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.9rem',
            boxShadow: '0 8px 24px rgba(11, 107, 80, 0.28)',
            border: '1px solid #DCE8DF',
            cursor: 'pointer',
            transition: 'all 0.22s ease',
            fontFamily: 'var(--font-display)',
          }}
          className="chat-floating-btn no-print"
        >
          <Sparkles size={17} />
          <span>Wayora Copilot</span>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#DCE8DF',
            }}
          />
        </button>
      )}

      {/* Expandable Chat Drawer */}
      {isOpen && (
        <div
          className="luxury-panel no-print"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            width: '400px',
            maxWidth: 'calc(100vw - 32px)',
            height: '560px',
            maxHeight: 'calc(100vh - 48px)',
            zIndex: 9999,
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 16px 40px rgba(11, 107, 80, 0.22)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            animation: 'fadeIn 0.3s ease-out',
            fontFamily: 'var(--font-body)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#0B6B50',
              borderBottom: '1px solid #DCE8DF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: '#EDF4EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0B6B50',
                }}
              >
                <Bot size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#123C32', fontFamily: 'var(--font-heading)' }}>Wayora Copilot</div>
                <div style={{ fontSize: '0.68rem', color: '#748078', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#0B6B50' }} />
                  Persistent Assistant • Day {activeDay} Focus
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              style={{ color: '#748078', padding: '0.25rem' }}
              aria-label="Close Assistant"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick suggestions chips */}
          <div
            style={{
              padding: '0.55rem 0.75rem',
              backgroundColor: '#EDF4EF',
              borderBottom: '1px solid #DCE8DF',
              display: 'flex',
              gap: '0.4rem',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
            }}
          >
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(qp)}
                style={{
                  padding: '4px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  backgroundColor: '#FFFFFF',
                  color: '#0B6B50',
                  border: '1px solid #DCE8DF',
                  borderRadius: 'var(--radius-full)',
                  cursor: 'pointer',
                  flexShrink: 0,
                  fontFamily: 'var(--font-display)',
                }}
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      backgroundColor: isUser ? '#0B6B50' : '#FFFFFF',
                      color: isUser ? '#FFFFFF' : '#263A32',
                      fontSize: '0.86rem',
                      lineHeight: 1.5,
                      boxShadow: 'var(--shadow-sm)',
                      border: isUser ? 'none' : '1px solid #DCE8DF',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {m.content}
                  </div>

                  {m.actionPayload && (
                    <div
                      style={{
                        marginTop: '0.35rem',
                        padding: '4px 8px',
                        backgroundColor: '#EDF4EF',
                        border: '1px solid #DCE8DF',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.72rem',
                        color: '#0B6B50',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle size={12} />
                      <span>{m.actionPayload.summary}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '0.6rem 0.9rem',
                  borderRadius: '14px',
                  backgroundColor: '#EDF4EF',
                  color: '#0B6B50',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontFamily: 'var(--font-display)',
                }}
              >
                <Sparkles size={14} />
                Wayora is reasoning...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: '#EDF4EF',
              borderTop: '1px solid #DCE8DF',
              display: 'flex',
              gap: '0.5rem',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              placeholder=""
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="form-input"
              style={{
                fontSize: '0.85rem',
                padding: '0.6rem 0.9rem',
                borderRadius: 'var(--radius-full)',
              }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: '#0B6B50',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                opacity: isLoading || !inputValue.trim() ? 0.4 : 1,
                cursor: isLoading || !inputValue.trim() ? 'not-allowed' : 'pointer',
              }}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
