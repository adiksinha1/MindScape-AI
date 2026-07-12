import React, { useEffect, useState, useRef } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  MessageSquare, 
  Plus, 
  Send, 
  Loader2, 
  BookOpen, 
  Sparkles, 
  Bookmark,
  AlertCircle,
  HelpCircle,
  FileText,
  X
} from 'lucide-react';

interface Thread {
  id: string;
  title: string;
  created_at: string;
}

interface Citation {
  sourceName: string;
  passage: string;
}

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  citations: Citation[];
  created_at: string;
}

export const ChatView: React.FC = () => {
  const store = useStore();

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedQuestions = [
    "What is the core concept explained in these documents?",
    "List the major tradeoffs or constraints identified.",
    "Can you provide a summary of the project architecture?",
    "What are some key terms and their definitions?"
  ];

  useEffect(() => {
    if (store.currentProjectId) {
      fetchThreads();
    }
  }, [store.currentProjectId]);

  useEffect(() => {
    if (activeThreadId) {
      fetchMessages(activeThreadId);
    } else {
      setMessages([]);
    }
  }, [activeThreadId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchThreads = async () => {
    setThreadsLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/chat/threads`);
      setThreads(res.data);
      if (res.data.length > 0) {
        setActiveThreadId(res.data[0].id);
      } else {
        setActiveThreadId(null);
      }
    } catch (err) {
      console.error('Failed to fetch threads', err);
    } finally {
      setThreadsLoading(false);
    }
  };

  const fetchMessages = async (threadId: string) => {
    setMessagesLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/chat/threads/${threadId}/messages`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to fetch messages', err);
    } finally {
      setMessagesLoading(false);
    }
  };

  const handleCreateThread = async () => {
    if (!store.currentProjectId) return;
    try {
      const res = await api.post(`/projects/${store.currentProjectId}/chat/threads`, {
        title: `Chat Session ${threads.length + 1}`
      });
      setThreads([res.data, ...threads]);
      setActiveThreadId(res.data.id);
    } catch (err) {
      console.error('Failed to create thread', err);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || !activeThreadId || !store.currentProjectId || sending) return;

    setSending(true);
    setInputMessage('');
    
    // Add user message locally for immediate UI response
    const tempUserMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: textToSend,
      citations: [],
      created_at: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api.post(
        `/projects/${store.currentProjectId}/chat/threads/${activeThreadId}/messages`, 
        { content: textToSend }
      );
      // Replace or update messages with real API reply
      setMessages((prev) => {
        // Remove temp and add actual
        return [...prev.filter(m => m.id !== tempUserMsg.id), res.data];
      });
    } catch (err) {
      console.error('Failed to send message', err);
      // Show error in chat
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'model',
          content: '⚠️ Failed to get answer. Please check backend connection and API key configuration.',
          citations: [],
          created_at: new Date().toISOString()
        }
      ]);
    } finally {
      setSending(false);
      // Fetch threads list to update title if changed
      fetchThreads();
    }
  };

  const handleBookmarkChat = async (msg: Message) => {
    if (!store.currentProjectId) return;
    try {
      await api.post(`/projects/${store.currentProjectId}/bookmarks`, {
        itemType: 'chat',
        itemRef: msg.content.substring(0, 40) + '...'
      });
      alert('Bookmarked conversation segment!');
    } catch (err) {
      console.error(err);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Open or create a workspace space to initialize the AI Document Chat interface.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex select-none">
      
      {/* Left panel: Threads Navigation list */}
      <div className="w-72 border-r border-galaxy-border/50 h-full flex flex-col bg-black/10 shrink-0">
        <div className="p-4 border-b border-galaxy-border/30 flex items-center justify-between shrink-0">
          <span className="text-sm font-bold text-white flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-violet-400" />
            <span>Chat Sessions</span>
          </span>
          <button
            onClick={handleCreateThread}
            className="w-8 h-8 rounded-lg border border-galaxy-border flex items-center justify-center text-gray-400 hover:text-white hover:border-violet-500/40 transition-colors"
            title="Start New Chat"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {threadsLoading ? (
            <div className="text-center text-xs text-gray-500 py-8 font-light">Loading conversations...</div>
          ) : threads.length === 0 ? (
            <div className="text-center text-xs text-gray-600 py-8 font-light leading-relaxed">
              No active sessions. <br /> Click "+" to begin.
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveThreadId(t.id)}
                className={`w-full h-11 px-3 rounded-xl text-left text-xs transition-colors truncate block ${
                  t.id === activeThreadId 
                    ? 'bg-violet-950/30 text-violet-300 font-bold border border-violet-500/20' 
                    : 'text-gray-400 hover:bg-white/5 hover:text-white font-light'
                }`}
              >
                {t.title}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main chat dialog pane */}
      <div className="flex-1 h-full flex flex-col justify-between relative bg-black/5">
        
        {/* Messages Log */}
        <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6">
          {!activeThreadId ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <MessageSquare className="w-12 h-12 text-gray-600 mb-3 animate-float" />
              <div className="text-sm font-bold text-gray-400">Initialize a Chat</div>
              <p className="text-xs text-gray-500 max-w-xs mt-1 font-light leading-relaxed">
                Start a session on the left to ask questions directly targeted at your document corpus context.
              </p>
            </div>
          ) : messagesLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-950/40 border border-violet-500/20 flex items-center justify-center animate-pulse-glow">
                <Sparkles className="w-6 h-6 text-violet-400" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">MindScape AI Chatbot</h4>
                <p className="text-xs text-gray-500 mt-1 font-light leading-relaxed">
                  Ask a question. I will search through all PDF, DOCX, and source code contents uploaded to this workspace and return sources cited.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg) => (
                <div 
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-2xl rounded-2xl p-5 border text-xs leading-relaxed font-light ${
                    msg.role === 'user' 
                      ? 'bg-violet-600 border-violet-500/40 text-white shadow-neon-indigo' 
                      : 'glass-panel border-galaxy-border/50 text-gray-300 shadow-md'
                  }`}>
                    {/* Content text */}
                    <div className="whitespace-pre-line leading-relaxed">{msg.content}</div>

                    {/* Citations panel if model response */}
                    {msg.role === 'model' && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3.5 border-t border-galaxy-border/30">
                        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 flex items-center space-x-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-violet-400" />
                          <span>Sources Cited ({msg.citations.length})</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.citations.map((cit, idx) => (
                            <button
                              key={idx}
                              onClick={() => setActiveCitation(cit)}
                              className="px-2.5 py-1 rounded bg-black/40 border border-galaxy-border hover:border-violet-500/40 text-[10px] font-mono text-cyan-400 flex items-center space-x-1.5"
                            >
                              <FileText className="w-3 h-3 text-cyan-500" />
                              <span className="truncate max-w-[120px]">{cit.sourceName}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Toolbar */}
                    {msg.role === 'model' && (
                      <div className="mt-3 flex justify-end">
                        <button 
                          onClick={() => handleBookmarkChat(msg)}
                          className="text-gray-500 hover:text-white transition-colors"
                          title="Bookmark Response"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="glass-panel border-galaxy-border/50 text-gray-400 text-xs rounded-2xl px-5 py-4 flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 text-violet-500 animate-spin" />
                    <span className="font-light">AI is scanning files and citing details...</span>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area panel */}
        {activeThreadId && (
          <div className="p-6 border-t border-galaxy-border/50 backdrop-blur-glass bg-black/35 shrink-0 flex flex-col space-y-4">
            
            {/* Suggested questions shortcuts */}
            {messages.length === 0 && !sending && (
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    className="px-3 h-8 rounded-lg bg-black/40 border border-galaxy-border hover:border-violet-500/30 text-[10px] text-violet-300 font-semibold hover:text-white transition-all text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Main input bar */}
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputMessage); }}
              className="flex items-center space-x-3"
            >
              <input
                type="text"
                disabled={sending}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                className="flex-1 h-12 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-xs text-white focus:outline-none focus:ring-1 focus:ring-violet-500/50 transition-all font-light"
                placeholder="Ask anything about the workspace files..."
              />
              <button
                type="submit"
                disabled={sending || !inputMessage.trim()}
                className="w-12 h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shrink-0 shadow-neon-purple transition-all disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Citation Popover Modal */}
      {activeCitation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg glass-panel p-8 rounded-3xl border border-galaxy-border shadow-glass relative">
            <button
              onClick={() => setActiveCitation(null)}
              className="absolute top-5 right-5 text-gray-500 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="flex items-center space-x-2.5 mb-4 text-cyan-400">
              <FileText className="w-5 h-5" />
              <h4 className="text-lg font-bold text-white">Citation Details</h4>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">Source File Reference</span>
                <div className="text-sm font-semibold text-white mt-1">{activeCitation.sourceName}</div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">Verbatim Cited Passage</span>
                <p className="text-xs text-gray-300 leading-relaxed bg-black/40 border border-galaxy-border/30 rounded-xl p-4 mt-2 font-mono italic">
                  "{activeCitation.passage}"
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
