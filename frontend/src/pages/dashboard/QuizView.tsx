import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Cpu, 
  HelpCircle, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  ArrowRight,
  BookOpen,
  Trophy,
  AlertCircle
} from 'lucide-react';

interface Quiz {
  id: string;
  title: string;
  created_at: string;
}

interface Question {
  id: string;
  question: string;
  type: string;
  options: string[];
}

interface EvaluationItem {
  id: string;
  question: string;
  correctAnswer: string;
  submittedAnswer: string;
  isCorrect: boolean;
}

interface QuizResult {
  score: number;
  total: number;
  percentage: number;
  review: EvaluationItem[];
}

export const QuizView: React.FC = () => {
  const store = useStore();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeQuizTitle, setActiveQuizTitle] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, string>>({});
  
  const [quizzesLoading, setQuizzesLoading] = useState(true);
  const [quizLoading, setQuizLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchQuizzes();
    }
  }, [store.currentProjectId]);

  const fetchQuizzes = async () => {
    setQuizzesLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/quizzes`);
      setQuizzes(res.data);
    } catch (err) {
      console.error('Failed to load quizzes', err);
    } finally {
      setQuizzesLoading(false);
    }
  };

  const handleStartQuiz = async (quiz: Quiz) => {
    setQuizLoading(true);
    setActiveQuizId(quiz.id);
    setActiveQuizTitle(quiz.title);
    setSubmissions({});
    setResult(null);

    try {
      const res = await api.get(`/projects/${store.currentProjectId}/quizzes/${quiz.id}`);
      setQuestions(res.data.questions || []);
    } catch (err) {
      console.error('Failed to fetch quiz details', err);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleOptionSelect = (qId: string, val: string) => {
    setSubmissions((prev) => ({ ...prev, [qId]: val }));
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuizId || !store.currentProjectId || submitting) return;

    setSubmitting(true);
    try {
      const res = await api.post(`/projects/${store.currentProjectId}/quizzes/${activeQuizId}/submit`, submissions);
      setResult(res.data);
    } catch (err) {
      console.error('Failed to submit quiz', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExitQuiz = () => {
    setActiveQuizId(null);
    setQuestions([]);
    setSubmissions({});
    setResult(null);
    fetchQuizzes();
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Activate a project workspace in the sidebar to review auto-extracted interactive quizzes.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-8 select-none">
      
      {/* Quiz List View */}
      {!activeQuizId ? (
        <div className="space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Interactive Quizzes</h2>
            <p className="text-gray-400 text-sm mt-1 font-light">Test your comprehension of the ingested documents. Quiz sheets are generated on document uploads.</p>
          </div>

          {quizzesLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
            </div>
          ) : quizzes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 border border-dashed border-galaxy-border/30 rounded-3xl bg-black/10">
              <Cpu className="w-12 h-12 text-gray-600 mb-3 animate-float" />
              <div className="text-sm font-semibold text-gray-400">No quizzes available</div>
              <p className="text-xs text-gray-500 max-w-xs mt-1 text-center font-light leading-relaxed">
                Quizzes are automatically generated when you upload text-heavy documents or code folders.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {quizzes.map((q) => (
                <div key={q.id} className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-violet-500/30 transition-colors">
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight mb-2">{q.title}</h3>
                    <span className="text-[10px] text-gray-500 font-mono">Created {new Date(q.created_at).toLocaleDateString()}</span>
                  </div>
                  <button
                    onClick={() => handleStartQuiz(q)}
                    className="mt-6 px-4 h-10 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2 border border-violet-400/20"
                  >
                    <span>Start Test</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Active Quiz Panel */
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="flex items-center justify-between shrink-0">
            <div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-violet-400 font-mono">Active Examination</span>
              <h3 className="text-2xl font-bold text-white mt-1 leading-snug">{activeQuizTitle}</h3>
            </div>
            <button
              onClick={handleExitQuiz}
              className="px-4 h-9 border border-galaxy-border text-gray-400 hover:text-white rounded-lg text-xs font-semibold"
            >
              Exit Quiz
            </button>
          </div>

          {quizLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
            </div>
          ) : result ? (
            /* Quiz Score Summary Screen */
            <div className="glass-panel p-8 rounded-3xl border border-galaxy-border/70 bg-black/45 shadow-glass space-y-8 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center animate-bounce">
                <Trophy className="w-8 h-8 text-amber-500" />
              </div>

              <div>
                <h4 className="text-2xl font-extrabold text-white">Quiz Evaluation</h4>
                <div className="text-5xl font-extrabold text-violet-400 mt-4 tracking-tight">
                  {result.percentage}%
                </div>
                <p className="text-gray-400 text-xs mt-2 font-light">
                  You answered {result.score} out of {result.total} questions correctly.
                </p>
              </div>

              <hr className="border-galaxy-border/30 w-full" />

              {/* Review answers detail */}
              <div className="w-full text-left space-y-6 max-h-80 overflow-y-auto pr-2">
                {result.review.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-galaxy-border/30 bg-black/20 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-xs font-bold text-white">{idx + 1}. {item.question}</span>
                      {item.isCorrect ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-[10px] font-mono leading-relaxed pt-2 border-t border-galaxy-border/10">
                      <div>
                        <span className="text-gray-500 uppercase tracking-widest block font-bold">Your Answer</span>
                        <span className={`block font-semibold mt-1 ${item.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
                          {item.submittedAnswer || '[No submission]'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 uppercase tracking-widest block font-bold">Correct Answer</span>
                        <span className="block font-semibold mt-1 text-emerald-400">{item.correctAnswer}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={handleExitQuiz}
                className="w-full h-12 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl shadow-neon-purple border border-violet-400/20"
              >
                Return to Quizzes
              </button>
            </div>
          ) : (
            /* Questions Form */
            <form onSubmit={handleSubmitQuiz} className="space-y-8 pb-12">
              {questions.map((q, idx) => (
                <div key={q.id} className="glass-panel p-6 rounded-2xl border border-galaxy-border/50 bg-black/35 space-y-4">
                  <div className="flex items-start space-x-3">
                    <HelpCircle className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                    <span className="text-sm font-semibold text-white leading-relaxed">{idx + 1}. {q.question}</span>
                  </div>

                  {q.type === 'mcq' && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = submissions[q.id] === opt;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleOptionSelect(q.id, opt)}
                            className={`h-11 px-4 rounded-xl text-xs text-left transition-all border flex items-center justify-between ${
                              isSelected 
                                ? 'bg-violet-950/40 border-violet-500 text-violet-300 font-bold' 
                                : 'bg-black/20 border-galaxy-border/50 text-gray-400 hover:border-violet-500/30'
                            }`}
                          >
                            <span>{opt}</span>
                            {isSelected && <CheckCircle className="w-3.5 h-3.5 text-violet-400 shrink-0 ml-2" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Fallback to simple text inputs for fill-in-blanks / code questions */}
                  {q.type !== 'mcq' && (
                    <input
                      type="text"
                      value={submissions[q.id] || ''}
                      onChange={(e) => handleOptionSelect(q.id, e.target.value)}
                      className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-xs text-white placeholder-gray-600 focus:outline-none transition-all font-light"
                      placeholder="Type your answer here..."
                    />
                  )}
                </div>
              ))}

              <button
                type="submit"
                disabled={submitting || Object.keys(submissions).length < questions.length}
                className="w-full h-12 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2 disabled:opacity-40"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Grading test...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Responses</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
