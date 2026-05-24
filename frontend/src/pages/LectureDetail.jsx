import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { lectureAPI } from '../services/api';
import {
  ArrowLeft, FileText, MessageSquare, BookOpen, Languages, List,
  Loader2, Send, Bot, User, ChevronDown, Copy, Check, AlertTriangle,
} from 'lucide-react';

/* ── helpers ── */
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const TABS = [
  { key: 'notes',       label: 'Notes',       icon: FileText },
  { key: 'transcript',  label: 'Transcript',  icon: List },
  { key: 'topics',      label: 'Topics',      icon: BookOpen },
  { key: 'translations', label: 'Translations', icon: Languages },
  { key: 'chat',        label: 'Ask AI',      icon: MessageSquare },
];

const LANGUAGES = [
  { code: 'hindi',    label: 'Hindi' },
  { code: 'tamil',    label: 'Tamil' },
  { code: 'telugu',   label: 'Telugu' },
  { code: 'kannada',  label: 'Kannada' },
  { code: 'marathi',  label: 'Marathi' },
];

const markdownComponents = {
  h1: ({node, ...props}) => <h1 className="text-xl font-bold mt-6 mb-4 text-gray-900 dark:text-white" {...props} />,
  h2: ({node, ...props}) => <h2 className="text-lg font-bold mt-5 mb-3 text-gray-800 dark:text-gray-100" {...props} />,
  h3: ({node, ...props}) => <h3 className="text-md font-bold mt-4 mb-2 text-gray-800 dark:text-gray-200" {...props} />,
  p: ({node, ...props}) => <p className="mb-4 text-gray-700 dark:text-gray-300" {...props} />,
  ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-4 space-y-2 text-gray-700 dark:text-gray-300" {...props} />,
  ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-4 space-y-2 text-gray-700 dark:text-gray-300" {...props} />,
  li: ({node, ...props}) => <li className="" {...props} />,
  code: ({node, inline, ...props}) => 
    inline 
      ? <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-slate-800 rounded font-mono text-sm text-pink-600 dark:text-pink-400" {...props} />
      : <code className="block p-3 bg-gray-100 dark:bg-slate-800 rounded-lg font-mono text-sm overflow-x-auto mb-4 border border-gray-200 dark:border-slate-700" {...props} />,
  blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-teal-500 pl-4 py-1 italic bg-gray-50 dark:bg-slate-800/50 rounded-r-lg my-4 text-gray-600 dark:text-gray-400" {...props} />,
  a: ({node, ...props}) => <a className="text-teal-600 dark:text-teal-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />
};

/* ═══════════════════════════════════════════ */
/*  Notes Tab                                  */
/* ═══════════════════════════════════════════ */
function NotesTab({ lectureId }) {
  const [notes, setNotes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await lectureAPI.getNotes(lectureId);
        if (res.success) setNotes(res.data.notes || res.data);
        else setError('Notes not available');
      } catch {
        setError('Notes have not been generated yet. Process the lecture first.');
      } finally {
        setLoading(false);
      }
    })();
  }, [lectureId]);

  const handleCopy = () => {
    if (!notes) return;
    navigator.clipboard.writeText(typeof notes === 'string' ? notes : JSON.stringify(notes, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <TabLoader />;
  if (error) return <TabEmpty message={error} />;

  return (
    <div className="relative">
      <button
        onClick={handleCopy}
        className="absolute top-0 right-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer bg-transparent border-none"
      >
        {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <div className="prose prose-sm dark:prose-invert max-w-none pr-20 whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">
        {typeof notes === 'string' ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={markdownComponents}
          >
            {notes}
          </ReactMarkdown>
        ) : (
          JSON.stringify(notes, null, 2)
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/*  Transcript Tab                             */
/* ═══════════════════════════════════════════ */
function TranscriptTab({ lectureId }) {
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await lectureAPI.getTranscript(lectureId);
        if (res.success) setTranscript(res.data);
        else setError('Transcript not available');
      } catch {
        setError('Transcript has not been generated yet. Process the lecture first.');
      } finally {
        setLoading(false);
      }
    })();
  }, [lectureId]);

  if (loading) return <TabLoader />;
  if (error) return <TabEmpty message={error} />;

  // transcript may be an object with segments or a plain string
  if (typeof transcript === 'string') {
    return (
      <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
        {transcript}
      </div>
    );
  }

  // Array of segments
  const segments = Array.isArray(transcript) ? transcript : transcript?.segments || [];
  if (segments.length === 0) {
    return (
      <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
        {JSON.stringify(transcript, null, 2)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {segments.map((seg, i) => (
        <div key={i} className="flex gap-3 py-2 border-b border-gray-100 dark:border-slate-700/50 last:border-none">
          <span className="text-[11px] font-mono text-teal-600 dark:text-teal-400 whitespace-nowrap mt-0.5 shrink-0">
            {seg.start != null ? formatTimestamp(seg.start) : `#${i + 1}`}
          </span>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed flex-1">{seg.text || seg.content || JSON.stringify(seg)}</p>
        </div>
      ))}
    </div>
  );
}

function formatTimestamp(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/* ═══════════════════════════════════════════ */
/*  Topics Tab                                 */
/* ═══════════════════════════════════════════ */
function TopicsTab({ lectureId }) {
  const [topics, setTopics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await lectureAPI.getTopics(lectureId);
        if (res.success) setTopics(res.data);
        else setError('Topics not available');
      } catch {
        setError('Topics have not been segmented yet. Process the lecture first.');
      } finally {
        setLoading(false);
      }
    })();
  }, [lectureId]);

  if (loading) return <TabLoader />;
  if (error) return <TabEmpty message={error} />;

  if (typeof topics === 'string') {
    return (
      <div className="prose prose-sm dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
          components={markdownComponents}
        >
          {topics}
        </ReactMarkdown>
      </div>
    );
  }

  const topicList = Array.isArray(topics) ? topics : topics?.topics || [];

  if (topicList.length === 0) {
    return (
      <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
        {JSON.stringify(topics, null, 2)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {topicList.map((t, i) => (
        <div key={i} className="bg-gray-50 dark:bg-slate-700/40 rounded-xl p-4 border border-gray-100 dark:border-slate-700">
          <div className="flex items-start gap-3 mb-2">
            <span className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 text-xs font-bold flex items-center justify-center shrink-0">
              {i + 1}
            </span>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.title || t.topic || t.name || `Topic ${i + 1}`}</h4>
          </div>
          {(t.summary || t.description || t.content) && (
            <div className="text-sm text-gray-600 dark:text-gray-400 ml-10 leading-relaxed prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={markdownComponents}
              >
                {t.summary || t.description || t.content}
              </ReactMarkdown>
            </div>
          )}
          <div className="ml-10 flex items-center justify-between mt-3">
            {(t.startTime != null || t.start_time != null) ? (
              <span className="inline-block text-[11px] font-mono text-indigo-500 dark:text-indigo-400">
                {formatTimestamp(t.startTime ?? t.start_time)}{(t.endTime != null || t.end_time != null) ? ` – ${formatTimestamp(t.endTime ?? t.end_time)}` : ''}
              </span>
            ) : <span />}
            {t.notesUrl && (
              <a 
                href={t.notesUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-teal-600 hover:text-teal-700 bg-teal-50 dark:bg-teal-500/10 dark:text-teal-400 dark:hover:bg-teal-500/20 px-2.5 py-1 rounded-md transition-colors flex items-center gap-1"
              >
                <FileText size={12} />
                Full Notes
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/*  Translations Tab                           */
/* ═══════════════════════════════════════════ */
function TranslationsTab({ lectureId }) {
  const [lang, setLang] = useState(LANGUAGES[0].code);
  const [translation, setTranslation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTranslation = useCallback(async (language) => {
    setLoading(true);
    setError('');
    setTranslation(null);
    try {
      const res = await lectureAPI.getTranslation(lectureId, language);
      if (res.success) setTranslation(res.data.notes || res.data);
      else setError(`Translation not available for ${language}`);
    } catch {
      setError(`Translation for ${language} has not been generated yet.`);
    } finally {
      setLoading(false);
    }
  }, [lectureId]);

  useEffect(() => {
    fetchTranslation(lang);
  }, [lang, fetchTranslation]);

  return (
    <div>
      {/* Language selector */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            onClick={() => setLang(l.code)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border-none ${
              lang === l.code
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {loading ? (
        <TabLoader />
      ) : error ? (
        <TabEmpty message={error} />
      ) : (
        <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">
          {typeof translation === 'string' ? translation : JSON.stringify(translation, null, 2)}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/*  Chat Tab                                   */
/* ═══════════════════════════════════════════ */
function ChatTab({ lectureId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState(null);
  const [modeOpen, setModeOpen] = useState(false);
  const bottomRef = useRef(null);

  const modes = [
    { value: null,        label: 'Auto' },
    { value: 'textbook',  label: 'Textbook Mode' },
    { value: 'concept',   label: 'Concept Mode' },
  ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const q = input.trim();
    if (!q || sending) return;

    const userMsg = { role: 'user', content: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await lectureAPI.chat(lectureId, q, mode, history);
      if (res.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.data.answer,
            mode_label: res.data.mode_label,
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I couldn\'t process your question. Please try again.', error: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[500px]">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 pb-3">
        {messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <Bot size={40} className="text-gray-300 dark:text-gray-600 mb-3" />
            <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-1">Ask about this lecture</h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 max-w-xs">
              Ask questions about the lecture content, request explanations, or get help understanding specific topics.
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={14} />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-teal-600 text-white rounded-br-md'
                  : msg.error
                  ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-bl-md'
                  : 'bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-bl-md'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
              {msg.mode_label && (
                <span className="block mt-1.5 text-[10px] opacity-60">{msg.mode_label}</span>
              )}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                <User size={14} />
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 flex items-center justify-center shrink-0">
              <Bot size={14} />
            </div>
            <div className="bg-gray-100 dark:bg-slate-700 rounded-2xl rounded-bl-md px-4 py-3">
              <Loader2 size={16} className="animate-spin text-gray-400" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-slate-700 pt-3 flex items-end gap-2">
        {/* Mode selector */}
        <div className="relative">
          <button
            onClick={() => setModeOpen((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors cursor-pointer border-none"
          >
            {modes.find((m) => m.value === mode)?.label}
            <ChevronDown size={12} />
          </button>
          {modeOpen && (
            <div className="absolute bottom-full mb-1 left-0 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg py-1 min-w-[140px] z-10">
              {modes.map((m) => (
                <button
                  key={m.value ?? 'auto'}
                  onClick={() => { setMode(m.value); setModeOpen(false); }}
                  className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer bg-transparent border-none ${
                    mode === m.value ? 'text-teal-600 dark:text-teal-400 font-semibold' : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 relative">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Ask a question about this lecture..."
            disabled={sending}
            className="w-full px-4 py-2.5 pr-10 rounded-xl text-sm bg-gray-50 dark:bg-slate-700/50 border border-gray-200 dark:border-slate-600 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 outline-none transition-all disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 disabled:opacity-30 transition-colors cursor-pointer bg-transparent border-none"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/*  Shared small components                    */
/* ═══════════════════════════════════════════ */
function TabLoader() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <Loader2 size={28} className="animate-spin mb-2" />
      <p className="text-sm">Loading...</p>
    </div>
  );
}

function TabEmpty({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <AlertTriangle size={32} className="text-amber-400 mb-3" />
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">{message}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/*  Main Page                                  */
/* ═══════════════════════════════════════════ */
const LectureDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lecture, setLecture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('notes');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await lectureAPI.getStatus(id);
        if (res.success) setLecture(res.data);
      } catch (err) {
        console.error('Failed to load lecture:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-gray-400">
        <Loader2 size={32} className="animate-spin mb-3" />
        <p className="text-sm">Loading lecture...</p>
      </div>
    );
  }

  if (!lecture) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-gray-400">
        <BookOpen size={48} className="mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-sm font-medium">Lecture not found</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-teal-500 text-sm hover:underline cursor-pointer bg-transparent border-none">
          Go back
        </button>
      </div>
    );
  }

  const isCompleted = lecture.status === 'completed';

  return (
    <div className="max-w-4xl mx-auto p-8 max-md:p-4">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors mb-4 cursor-pointer bg-transparent border-none"
        >
          <ArrowLeft size={18} /> Back
        </button>

        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 text-white flex items-center justify-center font-bold text-lg shrink-0">
            {lecture.lectureNumber || '#'}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">{lecture.title}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Lecture {lecture.lectureNumber}{lecture.createdAt ? ` · ${fmtDate(lecture.createdAt)}` : ''}
              {lecture.duration > 0 ? ` · ${Math.round(lecture.duration / 60)} min` : ''}
            </p>
          </div>

          {/* Status pill */}
          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
            isCompleted
              ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400'
              : lecture.status === 'processing'
              ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
              : lecture.status === 'failed'
              ? 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400'
              : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
          }`}>
            {lecture.status}
          </span>
        </div>
      </div>

      {/* Not completed banner */}
      {!isCompleted && (
        <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 rounded-xl p-4 mb-6 flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-500 shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-300">
            This lecture has not been fully processed yet. Notes, transcript, topics, and translations will be available after processing is complete.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 dark:border-slate-700 mb-6 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all cursor-pointer bg-transparent border-l-0 border-r-0 border-t-0 ${
                active
                  ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6">
        {tab === 'notes'        && <NotesTab lectureId={id} />}
        {tab === 'transcript'   && <TranscriptTab lectureId={id} />}
        {tab === 'topics'       && <TopicsTab lectureId={id} />}
        {tab === 'translations' && <TranslationsTab lectureId={id} />}
        {tab === 'chat'         && <ChatTab lectureId={id} />}
      </div>
    </div>
  );
};

export default LectureDetail;
