import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Bookmark, 
  BookOpen, 
  MessageSquare, 
  FolderOpen, 
  Trash2,
  AlertCircle
} from 'lucide-react';

interface BookmarkedItem {
  id: string;
  item_type: string; // 'concept' | 'chat' | 'document'
  item_ref: string;
  created_at: string;
}

export const BookmarksView: React.FC = () => {
  const store = useStore();

  const [bookmarks, setBookmarks] = useState<BookmarkedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchBookmarks();
    }
  }, [store.currentProjectId]);

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/bookmarks`);
      setBookmarks(res.data);
    } catch (err) {
      console.error('Failed to load bookmarks', err);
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
          Activate a project workspace in the sidebar to load your bookmarks list.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Syncing bookmarked folder...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8 select-none">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">Saved Bookmarks</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Review all concepts, document sheets, and chat segments you marked as favorites.</p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 border border-dashed border-galaxy-border/30 rounded-3xl bg-black/10">
          <Bookmark className="w-12 h-12 text-gray-600 mb-3 animate-float" />
          <div className="text-sm font-semibold text-gray-400">No bookmarks saved</div>
          <p className="text-xs text-gray-500 max-w-xs mt-1 text-center font-light leading-relaxed">
            Click the bookmark indicators in study decks, concepts inspector, or chatbot replies to save items here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookmarks.map((b) => (
            <div key={b.id} className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-violet-500/30 transition-colors">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-lg bg-violet-950/40 border border-violet-500/20 flex items-center justify-center shrink-0">
                  {b.item_type === 'concept' ? (
                    <BookOpen className="w-5 h-5 text-violet-400" />
                  ) : (
                    <MessageSquare className="w-5 h-5 text-cyan-400" />
                  )}
                </div>
                <div className="overflow-hidden">
                  <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">{b.item_type}</div>
                  <h4 className="text-sm font-bold text-white leading-relaxed mt-1 truncate pr-2" title={b.item_ref}>
                    {b.item_ref}
                  </h4>
                  <span className="text-[9px] text-gray-500 font-mono mt-2 block">Saved {new Date(b.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
