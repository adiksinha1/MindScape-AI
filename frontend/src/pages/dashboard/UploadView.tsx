import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  UploadCloud, 
  FileText, 
  Loader2, 
  CheckCircle2, 
  XCircle,
  HelpCircle,
  Code
} from 'lucide-react';

export const UploadView: React.FC = () => {
  const store = useStore();

  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [githubUrl, setGithubUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [githubAnalyzing, setGithubAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const addLog = (msg: string) => {
    setLogMessages((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError('');
      setSuccess(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
      setSuccess(false);
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !store.currentProjectId) return;

    setUploading(true);
    setSuccess(false);
    setError('');
    setLogMessages([]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      addLog(`Preparing upload payload for: ${file.name}`);
      addLog(`Sending bytes (type: ${file.type || 'unknown'})...`);
      
      // Simulate staging stages as backend executes blockingly
      const interval = setInterval(() => {
        const stepLogs = [
          "Parsing text layout using document toolkits...",
          "Normalizing text sequences and mapping formatting blocks...",
          "Transmitting corpus content to Google Gemini 1.5 Flash API...",
          "AI extracting conceptual schema (Nodes & Edges)...",
          "AI generating quiz sheets, revision flashcards, and timelines...",
          "Indexing and writing records to SQLite DB...",
        ];
        const nextLog = stepLogs[Math.floor(Math.random() * stepLogs.length)];
        addLog(nextLog);
      }, 3500);

      const res = await api.post(`/projects/${store.currentProjectId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      clearInterval(interval);
      addLog("Corpus ingestion completed successfully.");
      setSuccess(true);
      setFile(null);
    } catch (err: any) {
      addLog("CRITICAL: Ingestion aborted due to server error.");
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Failed to ingest document. Ensure your file contains text and the Gemini API key is valid.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleGithubAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUrl.trim() || !store.currentProjectId) return;

    setGithubAnalyzing(true);
    setSuccess(false);
    setError('');
    setLogMessages([]);

    try {
      addLog(`Validating GitHub repository URL: ${githubUrl}`);
      addLog("Sending clone trigger request to backend...");

      const interval = setInterval(() => {
        const stepLogs = [
          "Requesting zipball package via GitHub API redirects...",
          "Extracting ZIP archive streams in-memory...",
          "Filtering source code files (.java, .ts, .py, .js)...",
          "Building repository directory map layout...",
          "Sending code bundle context to Google Gemini AI...",
          "Generating software architecture diagrams and summaries...",
          "Seeding workspace nodes, edges, timeline and flashcard cards...",
        ];
        const nextLog = stepLogs[Math.floor(Math.random() * stepLogs.length)];
        addLog(nextLog);
      }, 3500);

      await api.post(`/projects/${store.currentProjectId}/github-analyze`, {
        githubUrl: githubUrl
      });

      clearInterval(interval);
      addLog("GitHub repository analysis fully indexed.");
      setSuccess(true);
      setGithubUrl('');
    } catch (err: any) {
      addLog("CRITICAL: GitHub ingestion aborted.");
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        'Failed to analyze repository. Verify the repository is public and is a valid GitHub URL.'
      );
    } finally {
      setGithubAnalyzing(false);
    }
  };

  if (!store.currentProjectId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
        <XCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-white">No Workspace Active</h2>
        <p className="text-gray-400 text-sm mt-2 max-w-sm font-light">
          Activate or create a workspace folder in the left sidebar to upload files.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-8 space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-white tracking-tight">Upload Console</h2>
        <p className="text-gray-400 text-sm mt-1 font-light">Ingest folders, ZIP files, images, codebases, or documents to extend the concept universe.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Left Side: Upload controls */}
        <div className="space-y-8">
          
          {/* File Dropzone Card */}
          <div className="glass-panel p-8 rounded-3xl flex flex-col">
            <h3 className="text-lg font-bold text-white mb-4">Local Files</h3>
            <p className="text-gray-400 text-xs mb-6 font-light">Supports PDF, DOCX, TXT, MD, Images, and ZIP archives containing code bundles.</p>
            
            <form onSubmit={handleFileUpload} className="space-y-6">
              <div 
                className={`relative border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-violet-500 bg-violet-950/20' 
                    : 'border-galaxy-border/50 bg-black/10 hover:border-violet-500/30'
                }`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <input
                  id="file-input"
                  type="file"
                  className="hidden"
                  onChange={handleFileChange}
                  accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,.zip"
                />
                
                <UploadCloud className="w-12 h-12 text-violet-400 mb-4 animate-float" />
                
                {file ? (
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-white truncate max-w-xs">{file.name}</div>
                    <div className="text-xs text-gray-500 font-mono">{(file.size / (1024 * 1024)).toFixed(2)} MB</div>
                  </div>
                ) : (
                  <div>
                    <span className="text-sm font-semibold text-white">Drag & drop files here</span>
                    <span className="text-xs text-gray-500 block mt-1 font-light">or click to browse local folders</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={!file || uploading || githubAnalyzing}
                className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all shadow-neon-purple flex items-center justify-center space-x-2 disabled:opacity-40"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing file...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>Upload & Map Concept</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* GitHub Repo Analyzer Card */}
          <div className="glass-panel p-8 rounded-3xl flex flex-col">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-galaxy-border flex items-center justify-center">
                <Code className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white">GitHub Ingest</h3>
            </div>
            <p className="text-gray-400 text-xs mb-6 font-light">Paste any public repository URL. MindScape AI parses layout structures, source files, and constructs a visual workspace.</p>

            <form onSubmit={handleGithubAnalyze} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">GitHub Repository URL</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                    <Code className="w-4 h-4" />
                  </div>
                  <input
                    type="url"
                    required
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full h-11 bg-black/40 border border-gray-800 focus:border-violet-500 rounded-xl pl-10 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-violet-500/50 transition-all font-light"
                    placeholder="https://github.com/owner/repo"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!githubUrl.trim() || uploading || githubAnalyzing}
                className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all shadow-neon-purple flex items-center justify-center space-x-2 disabled:opacity-40"
              >
                {githubAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing repository...</span>
                  </>
                ) : (
                  <>
                    <Code className="w-4 h-4" />
                    <span>Fetch & Analyze Repo</span>
                  </>
                )}
              </button>
            </form>
          </div>

        </div>

        {/* Right Side: Logging output console */}
        <div className="glass-panel p-8 rounded-3xl h-[560px] flex flex-col justify-between">
          <div className="flex flex-col h-full overflow-hidden">
            <h3 className="text-lg font-bold text-white mb-2">Processing Logs</h3>
            <p className="text-gray-400 text-xs mb-6 font-light">Real-time compilation logs for extraction workflows, database updates, and Gemini tokens.</p>

            <div className="flex-1 bg-black/55 border border-galaxy-border/50 rounded-2xl p-4 font-mono text-[11px] text-cyan-400 overflow-y-auto space-y-2 leading-relaxed">
              {logMessages.length === 0 ? (
                <div className="text-gray-600 italic select-none h-full flex items-center justify-center">
                  Console idle. Trigger an upload to view parser processes...
                </div>
              ) : (
                logMessages.map((msg, idx) => <div key={idx}>{msg}</div>)
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-galaxy-border/30 shrink-0">
            {success && (
              <div className="flex items-start space-x-3 p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold">Workspace Ingested</div>
                  <div className="text-xs font-light mt-0.5 leading-relaxed">Your Galaxy has updated. Navigate to the Knowledge Galaxy to view concepts.</div>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start space-x-3 p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-300">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold">Ingestion Failed</div>
                  <div className="text-xs font-light mt-0.5 leading-relaxed">{error}</div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
