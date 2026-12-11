import { FormEvent, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { FolderDown, RefreshCw, Send, ShieldAlert } from "lucide-react";
import type { Message } from "../types";

interface Props {
  messages: Message[];
  userName: string;
  companionName: string;
  companionAvatar: string;
  isLoading: boolean;
  apiError: string | null;
  crisis: boolean;
  onSend: (text: string) => void;
  onRetry: () => void;
  onExport: () => void;
  onOpenSafety: () => void;
}

export default function ChatPanel({ messages, userName, companionName, companionAvatar, isLoading, apiError, crisis, onSend, onRetry, onExport, onOpenSafety }: Props) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSend(input);
    setInput("");
  };

  return (
            <section className="lg:col-span-7 bg-warm-dark/50 border border-violet-900/10 rounded-3xl overflow-hidden shadow-xl flex flex-col h-[75vh] min-h-[480px] lg:h-[calc(100vh-8rem)] lg:sticky lg:top-24 lg:self-start wellness-glass">
              
              {/* Companion Chat Console Header */}
              <div className="border-b border-violet-900/10 bg-violet-950/5 p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="text-xl animate-bounce">{companionAvatar}</span>
                  <div>
                    <span className="text-sm font-bold text-dark-charcoal font-serif">{companionName}</span>
                    <span className="text-[10px] text-sage-green block font-mono">Present Caring Partner</span>
                  </div>
                </div>

                {/* Custodial Note dossier Download button */}
                <button
                  id="btn-notes-dossier"
                  onClick={onExport}
                  disabled={messages.length <= 1}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-900/5 hover:bg-violet-900/10 text-dark-charcoal border border-violet-900/10 rounded-full text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Download your reflections and chat as a text file"
                >
                  <FolderDown className="w-3.5 h-3.5 text-sage-green" />
                  <span>Download Notes</span>
                </button>
              </div>

              {/* Chat Dialogue Flow */}
              <div className="p-6 overflow-y-auto flex-1 min-h-0 space-y-6 flex flex-col justify-start">
                <AnimatePresence initial={false}>
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[85%] flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                          
                          {/* Sender meta */}
                          <span className="text-[10px] text-dark-charcoal/40 font-mono mb-1.5 px-1">
                            {isUser ? userName : companionName} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>

                          {/* Bubble styling */}
                          <div
                            className={`p-4 rounded-2xl text-sm leading-relaxed ${
                              isUser
                                ? "bg-violet-900/10 border border-violet-900/20 text-dark-charcoal rounded-tr-none shadow-sm"
                                : "bg-violet-950/5 border border-violet-800/15 text-dark-charcoal rounded-tl-none shadow-sm"
                            }`}
                          >
                            <p className="whitespace-pre-line font-sans">{msg.text}</p>
                          </div>

                          {/* Instant metadata analysis tag */}
                          {!isUser && msg.analysis && (
                            <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                              <span className="px-2 py-0.5 bg-violet-900/10 border border-violet-850/15 rounded-full text-[9px] font-mono text-sage-green font-semibold">
                                Sensed: {msg.analysis.tone}
                              </span>
                              <span className="px-2 py-0.5 bg-amber-950/10 border border-amber-900/15 rounded-full text-[9px] font-mono text-honey-gold font-semibold">
                                Pattern: {msg.analysis.cognitivePattern}
                              </span>
                              <span className="px-2 py-0.5 bg-violet-900/5 border border-violet-900/10 rounded-full text-[9px] font-mono text-dark-charcoal/60">
                                Distress: {msg.analysis.distress}%
                              </span>
                            </div>
                          )}

                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Thinking status indicator spinner */}
                  {isLoading && (
                    <motion.div
                       initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start text-left"
                    >
                      <div className="flex flex-col items-start max-w-[85%]">
                        <span className="text-[10px] text-dark-charcoal/45 font-mono mb-1.5 px-1">
                          {companionName} • Standing by to listen
                        </span>
                        <div className="bg-violet-950/5 border border-violet-900/10 py-3.5 px-5 rounded-2xl rounded-tl-none flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-1.5 h-1.5 bg-sage-green rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                          <span className="text-xs text-dark-charcoal/60 font-sans italic ml-1.5">Listening & reflecting...</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Transient API error recover prompt */}
                {apiError && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 bg-red-950/5 border border-red-900/10 rounded-2xl flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2 text-red-700">
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="text-xs font-semibold font-serif">Connection Issue</span>
                    </div>
                    <p className="text-xs text-dark-charcoal/70 font-sans leading-relaxed">{apiError}</p>
                    <button
                      onClick={onRetry}
                      className="mt-1 border border-red-900/10 hover:bg-rose-50 text-red-600 font-semibold text-xs py-1.5 px-3 rounded-lg flex items-center gap-1.5 w-max transition-colors cursor-pointer outline-none"
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: "3s" }} />
                      <span>Retry Link</span>
                    </button>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>


              {/* Crisis support banner */}
              {crisis && (
                <div className="border-t border-red-900/15 bg-red-500/10 px-4 py-3 flex items-center justify-between gap-3" role="alert">
                  <div className="flex items-center gap-2 text-xs text-dark-charcoal/80">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                    <span>It sounds like things are really heavy. Real people are available right now.</span>
                  </div>
                  <button
                    onClick={onOpenSafety}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shrink-0 cursor-pointer"
                  >
                    See helplines
                  </button>
                </div>
              )}

              {/* Chat Input Field container */}
              <form onSubmit={handleSubmit} className="border-t border-violet-900/10 p-4 bg-violet-950/5">
                <div className="relative flex items-center bg-violet-950/5 border border-violet-900/10 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-sage-green/20 focus-within:border-sage-green/60 transition-all duration-300">
                  <input
                    id="inp-chat-message"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Share what's on your mind with your ${companionName}...`}
                    className="w-full pl-4 pr-12 py-3.5 text-sm bg-transparent outline-none text-dark-charcoal placeholder:text-dark-charcoal/30"
                    disabled={isLoading}
                  />
                  <button
                    id="btn-chat-send"
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="absolute right-2.5 p-2 bg-sage-green hover:bg-opacity-90 disabled:bg-violet-950/5 disabled:text-dark-charcoal/35 text-white rounded-xl transition flex items-center justify-center outline-none cursor-pointer"
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </button>
                </div>
                <div className="flex justify-between items-center mt-2 px-1 text-[10px] text-dark-charcoal/50 font-sans">
                  <span>🌿 Private, local-first memory logs</span>
                  <span>Press Enter to save</span>
                </div>
              </form>

            </section>
  );
}
