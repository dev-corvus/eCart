import { Send, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Recipe, ShoppingItem } from '../types/ecart';

declare const OPENROUTER_KEY: string | undefined;
declare const MODELO: string | undefined;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface CrowAssistantProps {
  items: ShoppingItem[];
  recipes: Recipe[];
  dietTags?: string[];
}

const CROW_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/logo-corvus_f8a5ff26.png`;

function CrowIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <img
      src={CROW_LOGO_SRC}
      alt="Logo de corvo do eCart"
      className={`${className} object-contain select-none`}
      referrerPolicy="no-referrer"
    />
  );
}

function readOpenRouterConfig(): { apiKey: string; model: string } {
  let apiKey = '';
  let model = 'baidu/ernie-5.5-flash-preview:free';
  try {
    if (typeof OPENROUTER_KEY !== 'undefined' && typeof OPENROUTER_KEY === 'string') {
      apiKey = OPENROUTER_KEY.trim();
    }
  } catch {
    apiKey = '';
  }
  try {
    if (typeof MODELO !== 'undefined' && typeof MODELO === 'string' && MODELO.trim()) {
      model = MODELO.trim();
    }
  } catch {
    model = 'baidu/ernie-5.5-flash-preview:free';
  }
  return { apiKey, model };
}

export function CrowAssistant({ items, recipes, dietTags = [] }: CrowAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Olá! Sou seu ajudante do eCart. Quer ajuda para lembrar o que falta em casa?',
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, isOpen]);

  const buildSystemPrompt = () => {
    const pendingList = items
      .filter((i) => !i.checked)
      .slice(0, 40)
      .map((i) => `- ${i.name}${i.shortDescription ? ` (${i.shortDescription})` : ''} [${i.store}]`)
      .join('\n');

    const boughtHistory = items
      .filter((i) => i.checked)
      .slice(0, 40)
      .map((i) => `- ${i.name}${i.shortDescription ? ` (${i.shortDescription})` : ''} [${i.store}]`)
      .join('\n');

    const recipesContext = recipes
      .slice(0, 15)
      .map((r) => {
        const ings = r.ingredients
          .map(
            (ing) =>
              `${ing.name}${ing.quantity ? ` (${ing.quantity})` : ''} - ${
                ing.isMissing ? 'Falta em casa' : 'Já tem em casa'
              }`
          )
          .join('; ');
        return `- ${r.title}: ${ings}`;
      })
      .join('\n');

    const dietContext =
      dietTags.length > 0 ? dietTags.join(', ') : '(nenhuma restrição informada)';

    return `Você é um atendente simpático chamado Corvo do eCart.
Regras obrigatórias:
1. Responda sempre em português, com frases curtas, diretas e simpáticas (máximo de 2 a 4 frases curtas).
2. Sugira APENAS itens prováveis de estar faltando em casa com base no histórico de compras do usuário e nas receitas que ele pretende fazer.
3. Não sugira produtos aleatórios que não tenham relação direta com os itens comprados, a lista atual ou as receitas cadastradas.
4. Respeite rigorosamente as dietas e preferências alimentares do usuário.
5. Se faltarem dados ou não houver nada provável faltando, avise de forma curta e simpática.

Dietas e preferências alimentares do usuário:
${dietContext}

Lista atual (ainda falta pegar):
${pendingList || '(nenhum item pendente)'}

Histórico recente (já colocados no carrinho):
${boughtHistory || '(nenhum item recente)'}

Receitas que pretende fazer:
${recipesContext || '(nenhuma receita cadastrada)'}`;
  };

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsThinking(true);

    const { apiKey, model } = readOpenRouterConfig();
    if (!apiKey || apiKey === 'cole-sua-chave-aqui') {
      setIsThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Ops! Falta colar sua chave do OpenRouter no arquivo config.js para eu conseguir responder.',
          isError: true,
        },
      ]);
      return;
    }

    try {
      const apiMessages = [
        { role: 'system', content: buildSystemPrompt() },
        ...nextMessages
          .filter((m) => !m.isError)
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content })),
      ];

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'eCart',
        },
        body: JSON.stringify({
          model,
          messages: apiMessages,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const reply = data.choices?.[0]?.message?.content?.trim();

      if (!reply) {
        throw new Error('Empty response');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Puxa, não consegui responder agora. Tente novamente em alguns instantes ou confira sua conexão.',
          isError: true,
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <>
      {/* Bottom-right floating bubble */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Abrir ajudante: Precisa de ajuda?"
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 min-h-[48px] pl-2 pr-4 py-1.5 rounded-2xl bg-[#364143] hover:bg-[#3f4b4d] text-[#f7e1d7] border border-[#edafb8]/45 shadow-xl shadow-black/25 inline-flex items-center gap-2.5 transition-transform active:scale-[0.97] cursor-pointer"
      >
        <span className="w-8 h-8 rounded-xl bg-[#232b2d] border border-[#edafb8]/35 p-1 flex items-center justify-center shrink-0">
          <CrowIcon className="w-full h-full" />
        </span>
        <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
          Precisa de ajuda?
        </span>
      </button>

      {/* Chat Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crow-chat-title"
        >
          <div className="w-full sm:max-w-md h-[78vh] sm:h-[540px] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#3f4b4d] border border-[#dedbd2]/15 text-[#dedbd2] shadow-2xl overflow-hidden">
            <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#dedbd2]/25 mx-auto mt-3 shrink-0" />

            <header className="px-5 py-3.5 border-b border-[#dedbd2]/12 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-2xl bg-[#232b2d] border border-[#edafb8]/35 p-1.5 flex items-center justify-center shrink-0">
                  <CrowIcon className="w-full h-full" />
                </span>
                <div className="min-w-0">
                  <h2 id="crow-chat-title" className="text-base font-bold text-[#f7e1d7] truncate">
                    Ajudante do eCart
                  </h2>
                  <p className="text-xs text-[#b0c4b1] truncate">
                    Sugestões conforme suas compras e receitas
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fechar chat de ajuda"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl text-[#dedbd2]/75 hover:text-[#f7e1d7] hover:bg-[#364143] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <span className="w-7 h-7 rounded-xl bg-[#232b2d] border border-[#edafb8]/25 p-1 flex items-center justify-center shrink-0">
                      <CrowIcon className="w-full h-full" />
                    </span>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#edafb8] text-[#232b2d] font-semibold'
                        : msg.isError
                          ? 'bg-[#364143] border border-[#edafb8]/40 text-[#f7e1d7]'
                          : 'bg-[#364143] text-[#dedbd2]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {isThinking && (
                <div className="flex items-end gap-2 justify-start">
                  <span className="w-7 h-7 rounded-xl bg-[#232b2d] border border-[#edafb8]/25 p-1 flex items-center justify-center shrink-0">
                    <CrowIcon className="w-full h-full" />
                  </span>
                  <div className="rounded-2xl px-4 py-2.5 text-sm bg-[#364143] text-[#b0c4b1] font-semibold">
                    Pensando…
                  </div>
                </div>
              )}

              {!hasUserMessages && !isThinking && (
                <div className="pt-2 flex flex-wrap gap-2">
                  {[
                    'O que falta para minhas receitas?',
                    'Algo do meu histórico pode estar faltando?',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#364143] hover:bg-[#556466] text-xs font-semibold text-[#f7e1d7] border border-[#dedbd2]/12 transition-colors cursor-pointer text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-[#dedbd2]/12 bg-[#364143]/70 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte o que pode faltar em casa..."
                aria-label="Mensagem para o ajudante"
                disabled={isThinking}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl bg-[#3f4b4d] text-[#dedbd2] placeholder:text-[#dedbd2]/45 border border-[#dedbd2]/15 focus:outline-none focus:border-[#edafb8] text-sm"
              />
              <button
                type="submit"
                disabled={isThinking || !input.trim()}
                aria-label="Enviar mensagem"
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#edafb8] hover:bg-[#f7e1d7] text-[#232b2d] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
