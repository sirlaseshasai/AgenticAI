import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';

const N8N_CHAT_WEBHOOK_URL =
  'https://sirlaseshasai.app.n8n.cloud/webhook/47afa069-d5fe-4d6f-94ff-c98e3ef78904/chat';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface CampusChatbotProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_PROMPTS = [
  'Tell me about Andhra University campus blocks',
  'What are Dr. V.S. Krishna Library hours?',
  'Where is the a-hub Innovation Center?',
];

function getSessionId(): string {
  const key = 'au_n8n_chat_session_id';
  const existing = window.sessionStorage.getItem(key);
  if (existing) return existing;
  const fresh =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `au-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.sessionStorage.setItem(key, fresh);
  return fresh;
}

function extractReplyText(payload: unknown): string {
  if (typeof payload === 'string') return payload;
  if (Array.isArray(payload) && payload.length > 0) {
    return extractReplyText(payload[0]);
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const candidate =
      obj.output ?? obj.text ?? obj.response ?? obj.message ?? obj.answer;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate;
    }
  }
  return 'Received an empty response from the campus assistant.';
}

export function CampusChatbot({ open, onClose }: CampusChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! Ask me anything about Andhra University — departments, campus buildings, library hours, notices, or student facilities.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorNote, setErrorNote] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages]);

  if (!open) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setErrorNote(null);

    try {
      const response = await fetch(N8N_CHAT_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          action: 'sendMessage',
          sessionId: getSessionId(),
          chatInput: trimmed,
        }),
      });

      const rawText = await response.text();
      let parsed: unknown = rawText;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // Plain text fallback
      }

      if (!response.ok) {
        const errMsg =
          parsed &&
          typeof parsed === 'object' &&
          'message' in parsed &&
          typeof (parsed as { message?: unknown }).message === 'string'
            ? (parsed as { message: string }).message
            : `Chat service returned HTTP ${response.status}.`;
        throw new Error(errMsg);
      }

      const replyText = extractReplyText(parsed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the campus assistant.';
      setErrorNote(message);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Could not reach the n8n chat endpoint (${message}). Ensure the n8n workflow is active.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <aside
      aria-label="Andhra University Campus Chatbot"
      className="fixed top-[4.5rem] right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[390px] bg-white border border-[#D9D2C5] rounded-xl shadow-lg flex flex-col overflow-hidden max-h-[calc(100vh-6rem)]"
    >
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#ECE7DE] bg-[#FAF8F5] flex items-center justify-between gap-3">
        <div>
          <p className="font-serif text-base font-semibold text-[#161614]">
            AU Campus Assistant
          </p>
          <p className="text-xs text-[#5C5953]">
            Ask about buildings, notices &amp; student life
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close campus chatbot"
          className="p-1.5 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#EFECE5] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F5]/50 min-h-[260px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#7A1C24] text-white'
                  : 'bg-white border border-[#E6E0D6] text-[#161614]'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2.5 rounded-xl text-xs bg-white border border-[#E6E0D6] text-[#5C5953]">
              Thinking...
            </div>
          </div>
        )}

        {messages.length === 1 && (
          <div className="pt-2 space-y-1.5">
            <p className="text-[11px] font-mono text-[#6B675F]">
              Suggested questions
            </p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-left text-xs px-3 py-2 bg-white border border-[#E6E0D6] rounded-lg text-[#1B4965] hover:bg-[#F2EFE9] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {errorNote && (
        <div className="px-4 py-1.5 bg-[#FAF1F2] border-t border-[#E6D4D6] text-[11px] text-[#7A1C24] truncate">
          {errorNote}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[#ECE7DE] bg-white flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Andhra University..."
          aria-label="Message Andhra University chatbot"
          className="flex-1 px-3 py-2 text-sm bg-[#FAF8F5] border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send message"
          className="p-2.5 bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
