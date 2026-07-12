import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Settings, 
  User, 
  Trash2, 
  FolderLock, 
  Check, 
  AlertCircle,
  Sparkles
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const navigate = useNavigate();
  const store = useStore();

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState(store.user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updating, setUpdating] = useState(false);

  const [geminiKey, setGeminiKey] = useState('');
  const [savingKey, setSavingKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState('');
  const [apiKeySuccess, setApiKeySuccess] = useState('');

  React.useEffect(() => {
    if (store.user) {
      setName(store.user.name);
    }
  }, [store.user]);

  const currentProject = store.projects.find(p => p.id === store.currentProjectId);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setUpdating(true);

    try {
      const res = await api.post('/auth/update-profile', {
        name,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined
      });
      
      if (store.user) {
        store.setUser({
          ...store.user,
          name: res.data.name
        });
      }
      setSuccess('Profile updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Failed to update profile. Please verify your current password.'
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiKeyError('');
    setApiKeySuccess('');
    if (!geminiKey.trim()) {
      setApiKeyError('Please enter a valid API key.');
      return;
    }

    setSavingKey(true);
    try {
      const res = await api.post('/settings/api-key', { geminiApiKey: geminiKey });
      setApiKeySuccess(res.data.message);
      setGeminiKey('');
    } catch (err: any) {
      setApiKeyError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Failed to save Gemini API key. Please check your inputs.'
      );
    } finally {
      setSavingKey(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!store.currentProjectId) return;
    
    const confirm = window.confirm(`Are you absolutely sure you want to delete the workspace "${currentProject?.name}"?\nAll concepts, documents, timelines, chats, and quiz data will be permanently wiped.`);
    if (!confirm) return;

    setDeleting(true);
    setError('');

    try {
      await api.delete(`/projects/${store.currentProjectId}`);
      const updatedProjs = store.projects.filter(p => p.id !== store.currentProjectId);
      store.setProjects(updatedProjs);
      if (updatedProjs.length > 0) {
        store.setCurrentProjectId(updatedProjs[0].id);
      } else {
        store.setCurrentProjectId(null);
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError('Failed to delete workspace. Try again later.');
    } finally {
      setDeleting(false);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center select-none">
        <AlertCircle className="w-16 h-16 text-violet-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm max-w-sm mt-2 font-light">
          Activate a project workspace in the sidebar to review system settings.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8 select-none max-w-3xl">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">System Settings</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Manage workspace properties, developer profile parameters, and workspace destruction panels.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-300 text-xs font-light">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs font-light">
          {success}
        </div>
      )}

      {/* Profile Section */}
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-galaxy-border flex items-center justify-center">
            <User className="w-4 h-4 text-violet-400" />
          </div>
          <h3 className="text-lg font-bold text-white">User Account</h3>
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-sm text-white focus:outline-none transition-all font-light"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Email Address (Read-only)</label>
              <div className="text-sm font-semibold text-gray-400 bg-slate-900/40 border border-galaxy-border/30 h-11 px-4 flex items-center rounded-xl cursor-not-allowed">
                {store.user?.email}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-800/40 pt-6">
            <h4 className="text-sm font-bold text-white mb-4">Change Password</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-sm text-white focus:outline-none transition-all font-light"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-sm text-white focus:outline-none transition-all font-light"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updating}
              className="h-11 px-6 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {updating ? 'Saving changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Gemini API Settings */}
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-galaxy-border flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <h3 className="text-lg font-bold text-white">Gemini API Configuration</h3>
        </div>

        <p className="text-xs text-gray-400 font-light leading-relaxed">
          Ingesting documents and mapping concentric concept structures requires a Google Gemini API Key. You can obtain a free key from the{' '}
          <a 
            href="https://aistudio.google.com/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-violet-400 hover:text-violet-300 font-semibold underline"
          >
            Google AI Studio Console
          </a>
          . Paste your key below to save and activate it on the server.
        </p>

        {apiKeyError && (
          <div className="p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-300 text-xs font-light">
            {apiKeyError}
          </div>
        )}

        {apiKeySuccess && (
          <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs font-light">
            {apiKeySuccess}
          </div>
        )}

        <form onSubmit={handleUpdateApiKey} className="space-y-6">
          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Google Gemini API Key</label>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl px-4 text-sm text-white focus:outline-none transition-all font-light"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingKey}
              className="h-11 px-6 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {savingKey ? 'Configuring key...' : 'Activate API Key'}
            </button>
          </div>
        </form>
      </div>

      {/* Workspace Profile */}
      <div className="glass-panel p-8 rounded-3xl space-y-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-galaxy-border flex items-center justify-center">
            <FolderLock className="w-4 h-4 text-cyan-400" />
          </div>
          <h3 className="text-lg font-bold text-white">Active Workspace Parameters</h3>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Workspace Name</label>
          <div className="text-sm font-semibold text-white bg-slate-900/60 border border-galaxy-border/50 h-11 px-4 flex items-center rounded-xl">
            {currentProject?.name}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Workspace ID</label>
          <div className="text-xs font-mono text-gray-400 bg-slate-900/60 border border-galaxy-border/50 h-11 px-4 flex items-center rounded-xl select-all">
            {currentProject?.id}
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-panel p-8 rounded-3xl border border-red-500/20 bg-red-950/5 space-y-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-red-950/20 border border-red-500/30 flex items-center justify-center">
            <Trash2 className="w-4 h-4 text-red-400" />
          </div>
          <h3 className="text-lg font-bold text-red-300">Danger Zone</h3>
        </div>

        <p className="text-xs text-gray-400 font-light leading-relaxed">
          Deleting a workspace deletes all concept graph connections, PDF/docx documents, timeline evolution milestones, flashcards, chats, and custom quizzes. This action is irreversible.
        </p>

        <button
          onClick={handleDeleteProject}
          disabled={deleting}
          className="h-11 px-5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-all shadow-neon-pink flex items-center justify-center space-x-2"
        >
          {deleting ? 'Wiping workspace...' : 'Delete Workspace'}
        </button>
      </div>

    </div>
  );
};
