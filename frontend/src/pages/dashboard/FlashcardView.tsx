import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Layers, 
  ChevronLeft, 
  ChevronRight, 
  Bookmark, 
  BookmarkCheck, 
  RotateCw,
  AlertCircle
} from 'lucide-react';

interface Flashcard {
  id: string;
  front_text: string;
  back_text: string;
  difficulty: string;
  bookmarked: boolean;
}

export const FlashcardView: React.FC = () => {
  const store = useStore();

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchFlashcards();
    }
  }, [store.currentProjectId]);

  const fetchFlashcards = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/flashcards`);
      setCards(res.data);
      setCurrentIndex(0);
      setFlipped(false);
    } catch (err) {
      console.error('Failed to load flashcards', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookmarkToggle = async (cardId: string) => {
    if (!store.currentProjectId) return;
    try {
      const res = await api.post(`/projects/${store.currentProjectId}/flashcards/${cardId}/bookmark`);
      // Update local state
      setCards((prev) => 
        prev.map((c) => c.id === cardId ? { ...c, bookmarked: res.data.bookmarked } : c)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setFlipped(false);
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
      }, 150);
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setFlipped(false);
      setTimeout(() => {
        setCurrentIndex((prev) => prev - 1);
      }, 150);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Activate a project workspace in the sidebar to load generated revision flashcards.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Syncing flashcard decks...</span>
        </div>
      </div>
    );
  }

  const activeCard = cards[currentIndex];

  return (
    <div className="h-full overflow-y-auto px-8 py-8 flex flex-col justify-between select-none">
      
      {/* Header */}
      <div className="shrink-0">
        <h2 className="text-3xl font-bold text-white tracking-tight">Study Flashcards</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Engage active recall using custom AI-extracted decks. Click cards to flip them.</p>
      </div>

      {cards.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 border border-dashed border-galaxy-border/30 rounded-3xl bg-black/10 my-8">
          <Layers className="w-12 h-12 text-gray-600 mb-3 animate-float" />
          <div className="text-sm font-semibold text-gray-400">Deck is empty</div>
          <p className="text-xs text-gray-500 max-w-xs mt-1 text-center font-light leading-relaxed">
            Upload document files or codebases to automatically generate revision flashcard packs.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center my-6 max-w-lg mx-auto w-full">
          
          {/* Card Info Counter */}
          <div className="w-full flex justify-between items-center text-xs text-gray-500 mb-4 font-mono font-bold uppercase tracking-widest">
            <span>Card {currentIndex + 1} of {cards.length}</span>
            <span className="text-cyan-400">{activeCard.difficulty} weight</span>
          </div>

          {/* Interactive Card */}
          <div 
            onClick={() => setFlipped(!flipped)}
            className="w-full h-80 relative cursor-pointer [perspective:1000px] group select-none"
          >
            <div className={`w-full h-full duration-500 [transform-style:preserve-3d] relative ${
              flipped ? '[transform:rotateY(180deg)]' : ''
            }`}>
              
              {/* Front side */}
              <div className="absolute inset-0 w-full h-full glass-panel rounded-3xl border border-galaxy-border/60 flex flex-col justify-between p-8 [backface-visibility:hidden] hover:border-violet-500/40 transition-colors">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-violet-400 font-mono">Question / Prompt</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleBookmarkToggle(activeCard.id); }}
                    className="text-gray-500 hover:text-white"
                  >
                    {activeCard.bookmarked ? (
                      <BookmarkCheck className="w-5 h-5 text-violet-400" />
                    ) : (
                      <Bookmark className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="text-lg font-bold text-center text-white leading-relaxed my-auto flex items-center justify-center h-full px-4">
                  {activeCard.front_text}
                </div>

                <div className="flex items-center justify-center space-x-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Click to reveal answer</span>
                </div>
              </div>

              {/* Back side */}
              <div className="absolute inset-0 w-full h-full glass-panel rounded-3xl border border-violet-500/30 bg-violet-950/15 flex flex-col justify-between p-8 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-cyan-400 font-mono">Answer / Concept</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleBookmarkToggle(activeCard.id); }}
                    className="text-gray-500 hover:text-white"
                  >
                    {activeCard.bookmarked ? (
                      <BookmarkCheck className="w-5 h-5 text-violet-400" />
                    ) : (
                      <Bookmark className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="text-sm font-semibold text-center text-gray-200 leading-relaxed my-auto flex items-center justify-center h-full px-4 overflow-y-auto">
                  {activeCard.back_text}
                </div>

                <div className="flex items-center justify-center space-x-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Click to reveal question</span>
                </div>
              </div>

            </div>
          </div>

          {/* Navigation Controls */}
          <div className="w-full flex items-center justify-between mt-8">
            <button
              onClick={handleBack}
              disabled={currentIndex === 0}
              className="px-5 h-11 border border-galaxy-border hover:bg-white/5 rounded-xl text-xs font-semibold flex items-center space-x-2 text-gray-300 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex === cards.length - 1}
              className="px-5 h-11 border border-galaxy-border hover:bg-white/5 rounded-xl text-xs font-semibold flex items-center space-x-2 text-gray-300 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      )}

      {/* Spacer to push navbar footer down */}
      <div className="h-6 shrink-0" />
    </div>
  );
};
