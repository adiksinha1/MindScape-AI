import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Timeline as TimelineIcon, 
  Clock, 
  Cpu, 
  HelpCircle,
  AlertCircle
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  event_time: string;
  confidence: number;
}

export const TimelineView: React.FC = () => {
  const store = useStore();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchTimelineData();
    }
  }, [store.currentProjectId]);

  const fetchTimelineData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/timeline`);
      setEvents(res.data);
    } catch (err) {
      console.error('Failed to fetch timeline', err);
    } finally {
      setLoading(false);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Activate a project workspace in the sidebar to review the evolution timeline.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Compiling chronological events...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8 select-none">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">Topic Evolution Timeline</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Watch how key ideas unfold and connect over chronological phases extracted by AI.</p>
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 border border-dashed border-galaxy-border/30 rounded-3xl bg-black/10">
          <TimelineIcon className="w-12 h-12 text-gray-600 mb-3 animate-float" />
          <div className="text-sm font-semibold text-gray-400">Timeline Empty</div>
          <p className="text-xs text-gray-500 max-w-xs mt-1 text-center font-light leading-relaxed">
            Ingest text files or codebases to automatically extract timeline sequences and evolutionary phases.
          </p>
        </div>
      ) : (
        <div className="relative max-w-3xl mx-auto pl-8 sm:pl-0 sm:grid sm:grid-cols-9 gap-8">
          
          {/* Central Line */}
          <div className="absolute top-0 bottom-0 left-4 sm:left-1/2 w-0.5 bg-gradient-to-b from-violet-500 via-cyan-500 to-pink-500 shrink-0 transform sm:-translate-x-1/2" />

          {events.map((evt, idx) => {
            const isLeft = idx % 2 === 0;
            return (
              <React.Fragment key={evt.id}>
                {/* Desktop layout spacing logic */}
                <div className={`hidden sm:block sm:col-span-4 ${isLeft ? 'text-right' : ''}`}>
                  {isLeft && <TimelineCard evt={evt} />}
                </div>

                {/* Central Dot */}
                <div className="relative col-span-1 flex items-center justify-center">
                  <div className="w-9 h-9 rounded-full bg-slate-900 border border-violet-500 flex items-center justify-center shadow-neon-purple animate-pulse-glow z-10">
                    <Clock className="w-4 h-4 text-violet-400" />
                  </div>
                </div>

                {/* Desktop layout spacing details */}
                <div className="col-span-8 sm:col-span-4 pl-6 sm:pl-0">
                  {!isLeft && <TimelineCard evt={evt} />}
                  
                  {/* Mobile layout fallback */}
                  <div className="block sm:hidden mt-2">
                    {isLeft && <TimelineCard evt={evt} />}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Component for timeline event detail
const TimelineCard: React.FC<{ evt: TimelineEvent }> = ({ evt }) => {
  return (
    <div className="glass-panel p-6 rounded-2xl border border-galaxy-border/50 bg-black/35 shadow-md flex flex-col space-y-4 hover:border-violet-500/30 transition-all">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/40 py-1 px-3 rounded-full border border-cyan-500/20 shrink-0">
          {evt.event_time}
        </span>
        <span className="text-[10px] text-gray-500 font-mono">
          Confidence: {Math.round(evt.confidence * 100)}%
        </span>
      </div>

      <div>
        <h4 className="text-base font-bold text-white tracking-tight">{evt.title}</h4>
        <p className="text-xs text-gray-400 leading-relaxed font-light mt-2">{evt.description}</p>
      </div>
    </div>
  );
};
