import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  FileText, 
  Share2, 
  Layers, 
  Cpu, 
  ArrowRight, 
  BookOpen, 
  Clock, 
  CheckCircle,
  HelpCircle,
  AlertCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export const DashboardOverview: React.FC = () => {
  const navigate = useNavigate();
  const store = useStore();
  
  const [stats, setStats] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchDashboardData();
    }
  }, [store.currentProjectId]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, docsRes] = await Promise.all([
        api.get(`/projects/${store.currentProjectId}/analytics`),
        api.get(`/projects/${store.currentProjectId}/documents`)
      ]);
      setStats(statsRes.data);
      setDocuments(docsRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light leading-relaxed">
          Please select an existing workspace from the sidebar or click "Create Workspace" to start mapping your knowledge galaxy.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Syncing Knowledge Galaxy...</span>
        </div>
      </div>
    );
  }

  const statCards = [
    { icon: <FileText className="w-5 h-5 text-cyan-400" />, value: stats?.documentCount || 0, label: 'Documents Ingested' },
    { icon: <Share2 className="w-5 h-5 text-violet-400" />, value: stats?.conceptCount || 0, label: 'Concepts Created' },
    { icon: <Layers className="w-5 h-5 text-pink-400" />, value: stats?.flashcardCount || 0, label: 'Study Flashcards' },
    { icon: <Cpu className="w-5 h-5 text-emerald-400" />, value: stats?.quizCount || 0, label: 'Interactive Quizzes' }
  ];

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8">
      {/* Intro Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Overview Dashboard</h2>
          <p className="text-gray-400 text-sm mt-1 font-light">Explore, chat, and test your knowledge of this workspace context.</p>
        </div>
        <button
          onClick={() => navigate('/dashboard/upload')}
          className="px-5 h-11 bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm rounded-xl transition-all shadow-neon-purple flex items-center space-x-2 shrink-0 border border-violet-400/20"
        >
          <span>Ingest New Content</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((c, idx) => (
          <div key={idx} className="glass-panel p-6 rounded-2xl flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-slate-900/60 border border-galaxy-border flex items-center justify-center">
              {c.icon}
            </div>
            <div>
              <div className="text-2xl font-bold text-white tracking-tight">{c.value}</div>
              <div className="text-xs text-gray-500 font-semibold uppercase mt-0.5">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Core split panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left main: Document Ingest logs */}
        <div className="lg:col-span-2 flex flex-col space-y-6">
          <div className="glass-panel rounded-2xl p-6 flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4">Ingested Document Corpus</h3>
            
            {documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 border border-dashed border-galaxy-border/30 rounded-xl">
                <FileText className="w-12 h-12 text-gray-600 mb-3 animate-float" />
                <div className="text-sm font-semibold text-gray-400">Workspace is empty</div>
                <p className="text-xs text-gray-500 max-w-xs mt-1 font-light text-center">
                  Get started by dragging files or links into the Upload Console to compile insights.
                </p>
                <button
                  onClick={() => navigate('/dashboard/upload')}
                  className="mt-4 px-4 h-9 bg-violet-600/20 border border-violet-500/30 text-violet-300 font-semibold text-xs rounded-lg hover:bg-violet-600/30 transition-colors"
                >
                  Upload Files
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {documents.map((doc) => (
                  <div 
                    key={doc.id}
                    className="p-4 border border-galaxy-border/40 bg-black/20 hover:bg-black/35 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                  >
                    <div className="flex items-start space-x-3 overflow-hidden">
                      <div className="w-10 h-10 rounded-lg bg-violet-950/40 border border-violet-500/25 flex items-center justify-center shrink-0 mt-0.5">
                        <BookOpen className="w-5 h-5 text-violet-400" />
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-sm font-semibold text-white truncate">{doc.name}</div>
                        <div className="flex items-center space-x-3 mt-1.5 text-xs text-gray-500 font-mono">
                          <span>{doc.content_type}</span>
                          <span>•</span>
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{doc.estimated_reading_time} min read</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 self-end sm:self-auto">
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Difficulty</div>
                        <div className="text-xs font-semibold text-cyan-400 mt-0.5">{doc.difficulty_score}/10</div>
                      </div>
                      <button
                        onClick={() => navigate('/dashboard/chat')}
                        className="px-3 h-8 bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/30 text-violet-300 text-xs font-semibold rounded-lg transition-colors"
                      >
                        Chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right side: Study analytics progress */}
        <div className="flex flex-col space-y-6">
          
          {/* Progress Circular Panel */}
          <div className="glass-panel p-6 rounded-2xl flex flex-col items-center text-center">
            <h3 className="text-md font-bold text-white self-start">Workspace Map Progress</h3>
            <div className="relative my-8 w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="rgba(139,92,246,0.1)"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="#8b5cf6"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 56}
                  strokeDashoffset={2 * Math.PI * 56 * (1 - (stats?.completionPercentage || 0) / 100)}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-extrabold text-white tracking-tight">{stats?.completionPercentage || 0}%</span>
                <span className="text-[10px] text-gray-500 font-semibold uppercase mt-0.5">Explored</span>
              </div>
            </div>
            <p className="text-xs text-gray-400 font-light leading-relaxed px-4">
              Estimated coverage of key concepts found in your uploaded content. Expand graph nodes to increase mastery.
            </p>
          </div>

          {/* Line Chart */}
          <div className="glass-panel p-6 rounded-2xl flex flex-col">
            <h3 className="text-md font-bold text-white mb-4">Study Engagement (hrs)</h3>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats?.progressTimeline || []} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                  <XAxis dataKey="day" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ background: 'rgba(10,5,30,0.95)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '12px' }}
                    labelStyle={{ color: '#fff', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#8b5cf6', fontSize: '11px' }}
                  />
                  <Line type="monotone" dataKey="hours" stroke="#8b5cf6" strokeWidth={3} activeDot={{ r: 6 }} dot={{ r: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
