import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import {
  Sparkles,
  LayoutDashboard,
  UploadCloud,
  Share2,
  Timeline,
  MessageSquare,
  Layers,
  Cpu,
  BarChart3,
  Bookmark,
  Settings,
  LogOut,
  Bell,
  Plus,
  FolderOpen,
  ChevronDown,
  X,
  Check
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const store = useStore();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [projectSelectorOpen, setProjectSelectorOpen] = useState(false);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear modal error on open
  useEffect(() => {
    if (createProjectModalOpen) {
      setError(null);
    }
  }, [createProjectModalOpen]);

  // Sync projects and notifications on load
  useEffect(() => {
    if (!store.token) {
      navigate('/login');
      return;
    }
    fetchProjects();
    fetchNotifications();
  }, [store.token]);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      store.setProjects(res.data);
      if (res.data.length > 0) {
        const isValid = res.data.some((p: any) => p.id === store.currentProjectId);
        if (!isValid) {
          store.setCurrentProjectId(res.data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch projects', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      store.setNotifications(res.data);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreatingProject(true);
    setError(null);
    try {
      const res = await api.post('/projects', {
        name: newProjectName,
        description: newProjectDesc
      });
      const newProj = res.data;
      store.setProjects([newProj, ...store.projects]);
      store.setCurrentProjectId(newProj.id);
      setCreateProjectModalOpen(false);
      setNewProjectName('');
      setNewProjectDesc('');
      navigate('/dashboard'); // go back to overview
    } catch (err: any) {
      console.error('Failed to create project', err);
      if (window.location.protocol === 'https:' && api.defaults.baseURL?.startsWith('http://localhost')) {
        setError('Browser security blocked the request. HTTPS pages (GitHub Pages) cannot connect to local HTTP servers due to Mixed Content. Please run the frontend locally at http://localhost:5173');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to connect to the backend server. Make sure it is running on port 7000.');
      }
    } finally {
      setCreatingProject(false);
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await api.post(`/notifications/${id}/read`);
      // Update local state
      store.setNotifications(
        store.notifications.map(n => n.id === id ? { ...n, read: 1 } : n)
      );
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleLogout = () => {
    store.logout();
    navigate('/');
  };

  const currentProject = store.projects.find(p => p.id === store.currentProjectId);

  const menuItems = [
    { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Overview', path: '/dashboard' },
    { icon: <UploadCloud className="w-5 h-5" />, label: 'Upload Console', path: '/dashboard/upload' },
    { icon: <Share2 className="w-5 h-5" />, label: 'Knowledge Galaxy', path: '/dashboard/graph' },
    { icon: <Timeline className="w-5 h-5" />, label: 'Topic Timeline', path: '/dashboard/timeline' },
    { icon: <MessageSquare className="w-5 h-5" />, label: 'AI RAG Chat', path: '/dashboard/chat' },
    { icon: <Layers className="w-5 h-5" />, label: 'Study Flashcards', path: '/dashboard/flashcards' },
    { icon: <Cpu className="w-5 h-5" />, label: 'Interactive Quizzes', path: '/dashboard/quiz' },
    { icon: <BarChart3 className="w-5 h-5" />, label: 'Learning Analytics', path: '/dashboard/analytics' },
    { icon: <Bookmark className="w-5 h-5" />, label: 'Bookmarks', path: '/dashboard/bookmarks' },
    { icon: <Settings className="w-5 h-5" />, label: 'Settings', path: '/dashboard/settings' },
  ];

  const unreadNotifications = store.notifications.filter(n => n.read === 0);

  return (
    <div className="relative min-h-screen bg-galaxy-gradient overflow-hidden flex font-sans">
      
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 cyber-grid-bg pointer-events-none opacity-40 z-0" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-violet-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-cyan-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar Layout */}
      <aside className="w-72 border-r border-galaxy-border backdrop-blur-glass bg-black/45 flex flex-col z-20 shrink-0 select-none">
        
        {/* App Logo */}
        <div className="h-20 px-6 border-b border-galaxy-border/50 flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-neon-gradient flex items-center justify-center animate-pulse-glow">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight text-white">MindScape AI</span>
        </div>

        {/* Project Selector Section */}
        <div className="p-4 border-b border-galaxy-border/30">
          <div className="relative">
            <button
              onClick={() => setProjectSelectorOpen(!projectSelectorOpen)}
              className="w-full h-12 px-4 rounded-xl bg-slate-950/60 border border-galaxy-border flex items-center justify-between text-left hover:border-violet-500/40 transition-colors group"
            >
              <div className="flex items-center space-x-2.5 overflow-hidden">
                <FolderOpen className="w-4 h-4 text-violet-400 shrink-0" />
                <span className="text-sm font-semibold text-white truncate">
                  {currentProject ? currentProject.name : 'No workspace select'}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${projectSelectorOpen ? 'rotate-180' : ''}`} />
            </button>

            {projectSelectorOpen && (
              <div className="absolute top-14 left-0 w-full glass-panel rounded-xl py-2 z-30 shadow-glass border border-galaxy-border max-h-60 overflow-y-auto">
                <div className="px-3 py-1.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Workspaces</div>
                {store.projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => {
                      store.setCurrentProjectId(proj.id);
                      setProjectSelectorOpen(false);
                      navigate('/dashboard');
                    }}
                    className={`w-full h-10 px-4 flex items-center justify-between text-left text-sm transition-colors ${
                      proj.id === store.currentProjectId 
                        ? 'bg-violet-950/40 text-violet-300 font-semibold' 
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="truncate pr-2">{proj.name}</span>
                    {proj.id === store.currentProjectId && <Check className="w-4 h-4 text-violet-400 shrink-0" />}
                  </button>
                ))}
                <hr className="border-galaxy-border/30 my-2" />
                <button
                  onClick={() => {
                    setProjectSelectorOpen(false);
                    setCreateProjectModalOpen(true);
                  }}
                  className="w-full h-10 px-4 flex items-center space-x-2 text-left text-sm text-violet-400 hover:text-violet-300 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span className="font-semibold">Create Workspace</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item, idx) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={idx}
                onClick={() => navigate(item.path)}
                className={`w-full h-11 px-4 rounded-xl flex items-center space-x-3 text-left transition-all ${
                  isActive 
                    ? 'bg-violet-600 text-white font-semibold shadow-neon-indigo' 
                    : 'text-gray-400 hover:bg-white/5 hover:text-white font-light'
                }`}
              >
                {item.icon}
                <span className="text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile Details */}
        <div className="p-4 border-t border-galaxy-border/50 flex flex-col space-y-3">
          <div className="flex items-center space-x-3 px-2 py-1">
            <div className="w-10 h-10 rounded-xl bg-violet-950 border border-violet-500/30 flex items-center justify-center font-bold text-violet-300">
              {store.user ? store.user.name[0].toUpperCase() : 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-semibold text-white truncate">{store.user ? store.user.name : 'Guest User'}</div>
              <div className="text-xs text-gray-500 truncate">{store.user ? store.user.email : 'guest@mindscape.ai'}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full h-10 px-3 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-950/20 text-xs font-semibold flex items-center justify-center space-x-2 transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* Topbar Layout */}
        <header className="h-20 border-b border-galaxy-border/50 backdrop-blur-glass bg-black/25 flex items-center justify-between px-8 z-10 select-none">
          <div className="flex items-center space-x-3">
            <span className="text-lg font-bold text-white">
              {currentProject ? currentProject.name : 'MindScape Universe'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="w-10 h-10 rounded-xl border border-galaxy-border flex items-center justify-center text-gray-400 hover:text-white hover:border-violet-500/30 transition-colors relative"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-pink-500 rounded-full animate-ping" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute top-12 right-0 w-80 glass-panel rounded-2xl py-3 z-30 shadow-glass border border-galaxy-border flex flex-col">
                  <div className="px-4 pb-2 border-b border-galaxy-border/30 flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Inbox</span>
                    {unreadNotifications.length > 0 && (
                      <span className="text-[10px] bg-pink-900/40 text-pink-300 font-bold px-2 py-0.5 rounded-full">
                        {unreadNotifications.length} Unread
                      </span>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {store.notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-gray-500 text-xs font-light">Your inbox is clear.</div>
                    ) : (
                      store.notifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => markNotificationRead(notif.id)}
                          className={`p-3.5 border-b border-galaxy-border/20 text-left cursor-pointer transition-colors ${
                            notif.read === 0 ? 'bg-violet-950/15' : 'opacity-60'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{notif.title}</div>
                          <div className="text-[11px] text-gray-400 mt-1 font-light leading-relaxed">{notif.message}</div>
                          <div className="text-[9px] text-gray-500 mt-2 font-mono">{new Date(notif.created_at).toLocaleTimeString()}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-galaxy-border/50" />

            <div className="text-xs font-bold text-gray-400 bg-slate-950/50 border border-galaxy-border/80 py-1.5 px-3 rounded-lg font-mono">
              v1.0.0 Stable
            </div>
          </div>
        </header>

        {/* Dynamic Inner views container */}
        <main className="flex-1 overflow-hidden relative">
          <Outlet />
        </main>
      </div>

      {/* Create Workspace Modal */}
      {createProjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-galaxy-border shadow-glass relative">
            <button
              onClick={() => setCreateProjectModalOpen(false)}
              className="absolute top-5 right-5 text-gray-500 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-bold text-white mb-2">Create Workspace</h3>
            <p className="text-gray-400 text-xs mb-6 font-light">Set up a container to ingest files and map a knowledge galaxy.</p>

            {error && (
              <div className="mb-5 p-4 rounded-2xl bg-pink-950/20 border border-pink-500/30 text-pink-200 text-xs leading-relaxed font-light">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Universe Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-sm text-white focus:outline-none transition-all font-light"
                  placeholder="e.g. Distributed Systems, Kubernetes, Physics Notes"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Description</label>
                <textarea
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full h-24 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl p-4 text-sm text-white focus:outline-none transition-all font-light resize-none"
                  placeholder="e.g. Ingest notes and source code to explore CAP tradeoffs..."
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateProjectModalOpen(false)}
                  className="flex-1 h-11 border border-galaxy-border text-sm font-semibold rounded-xl hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingProject || !newProjectName.trim()}
                  className="flex-1 h-11 bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2"
                >
                  {creatingProject ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
