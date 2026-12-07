import { useState } from 'react';
import { Globe, Loader2, Search, Send, Sparkles, ExternalLink, X } from 'lucide-react';

interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

interface AiSearchAssistantModalProps {
  onClose: () => void;
}

export function AiSearchAssistantModal({ onClose }: AiSearchAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [chunks, setChunks] = useState<GroundingChunk[]>([]);
  const [searchQueries, setSearchQueries] = useState<string[]>([]);
  const [error, setError] = useState('');

  const quickPrompts = [
    'What are the top viral content trends this week?',
    'Fact-check current creator economy news & statistics',
    'Trending topics in tech and culture for reel ideas',
    'Best practices for Instagram and YouTube Shorts growth',
  ];

  const handleSearch = async (queryText?: string) => {
    const q = queryText || prompt;
    if (!q.trim()) return;

    setLoading(true);
    setError('');
    setAnswer('');
    setChunks([]);
    setSearchQueries([]);

    try {
      const res = await fetch('/api/gemini/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q, model: 'gemini-4-hydrogen' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch search grounded AI response');
      }

      setAnswer(data.text || '');
      setChunks(data.chunks || []);
      setSearchQueries(data.searchQueries || []);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please check your connection or API key.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                <span>AI Research & Trend Assistant</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono">
                  Google Search Grounded
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Powered by Gemini 4 Hydrogen with real-time Google Search data
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Prompts */}
          <div>
            <div className="text-xs font-semibold text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-amber-400" />
              <span>Suggested Trend & Research Queries:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPrompt(qp);
                    handleSearch(qp);
                  }}
                  className="text-left text-xs bg-zinc-900/80 border border-zinc-800/80 hover:border-amber-500/40 rounded-xl p-3 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl p-2 focus-within:border-amber-500/50">
            <Search className="w-5 h-5 text-zinc-400 ml-2 shrink-0" />
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Ask about live trends, facts, news, or content ideas..."
              className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => handleSearch()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 font-semibold text-xs transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Research</span>
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Results Area */}
          {(loading || answer) && (
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 sm:p-5 space-y-4">
              {loading && !answer && (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
                  <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
                  <p className="text-xs font-medium">Searching Google and synthesizing latest insights...</p>
                </div>
              )}

              {searchQueries.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 border-b border-zinc-800/80 pb-3">
                  <span className="font-semibold text-zinc-300">Queries:</span>
                  {searchQueries.map((sq, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[11px]">
                      {sq}
                    </span>
                  ))}
                </div>
              )}

              {answer && (
                <div className="prose prose-invert max-w-none text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap font-sans">
                  {answer}
                </div>
              )}

              {/* Source Grounding Chunks */}
              {chunks.length > 0 && (
                <div className="pt-3 border-t border-zinc-800">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2.5">
                    Google Search Sources & Citations
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {chunks.map((chunk, i) => {
                      const uri = chunk.web?.uri;
                      const title = chunk.web?.title;
                      if (!uri) return null;
                      return (
                        <a
                          key={i}
                          href={uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-amber-500/40 text-xs text-zinc-300 hover:text-amber-400 transition-colors group"
                        >
                          <span className="truncate">{title || uri}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-amber-400 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
