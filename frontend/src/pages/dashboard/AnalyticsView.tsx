import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  BarChart3, 
  Clock, 
  Share2, 
  Brain, 
  Flame, 
  BookOpen, 
  CheckCircle,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export const AnalyticsView: React.FC = () => {
  const store = useStore();

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchAnalytics();
    }
  }, [store.currentProjectId]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/analytics`);
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Activate a project workspace in the sidebar to load your study analytics dashboard.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Compiling dashboard analytics...</span>
        </div>
      </div>
    );
  }

  const analysisCards = [
    { icon: <Clock className="w-5 h-5 text-cyan-400" />, title: "Study Hours", value: `${stats?.studyHours ?? 0} hrs`, desc: "Total studying activity this week" },
    { icon: <Flame className="w-5 h-5 text-pink-400" />, title: "Learning Streak", value: `${stats?.streakDays ?? 0} Days`, desc: "Active concept review streak" },
    { icon: <Brain className="w-5 h-5 text-violet-400" />, title: "Galaxy Coverage", value: `${stats?.conceptCount || 0} Nodes`, desc: "AI extracted concept nodes mapped" }
  ];

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8 select-none">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">Learning Analytics</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Review coverage rates, time study logs, and AI highlighted subject strengths.</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {analysisCards.map((c, idx) => (
          <div key={idx} className="glass-panel p-6 rounded-2xl flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-slate-900/60 border border-galaxy-border flex items-center justify-center shrink-0">
              {c.icon}
            </div>
            <div>
              <div className="text-2xl font-bold text-white tracking-tight">{c.value}</div>
              <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{c.title}</div>
              <div className="text-[10px] text-gray-500 mt-1 font-light">{c.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Weekly Activity Bar Chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Weekly Study Time Logs</h3>
            <p className="text-gray-500 text-xs mt-1 font-light">Hours logged daily studying concepts in this workspace.</p>
          </div>
          
          <div className="h-56 w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.progressTimeline || []} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                <XAxis dataKey="day" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: 'rgba(10,5,30,0.95)', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '12px' }}
                  labelStyle={{ color: '#fff', fontSize: '11px', fontWeight: 'bold' }}
                  itemStyle={{ color: '#8b5cf6', fontSize: '11px' }}
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                />
                <Bar dataKey="hours" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Strong & Weak Areas */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white">Knowledge Profile</h3>
            <p className="text-gray-500 text-xs mt-1 font-light">AI generated evaluation of concepts mastery.</p>
          </div>

          <div className="space-y-4 flex-1">
            {/* Strong Area */}
            <div className="p-4 bg-emerald-950/10 border border-emerald-500/20 rounded-xl flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block font-mono">Strongest Subject Area</span>
                <span className="text-sm font-semibold text-white mt-1 block">{stats?.strongestSubject ?? 'Ingested content'}</span>
                <p className="text-[10px] text-gray-500 mt-1.5 font-light leading-relaxed">
                  {stats?.strongestDesc ?? 'Excellent retrieval performance in quiz sections.'}
                </p>
              </div>
            </div>

            {/* Weak Area */}
            <div className="p-4 bg-amber-950/10 border border-amber-500/20 rounded-xl flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block font-mono">Needs Review</span>
                <span className="text-sm font-semibold text-white mt-1 block">{stats?.weakSubject ?? 'Review list'}</span>
                <p className="text-[10px] text-gray-500 mt-1.5 font-light leading-relaxed">
                  {stats?.weakDesc ?? 'Identified challenge areas. Take a quiz to evaluate.'}
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
