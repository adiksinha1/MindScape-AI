import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GalaxyBackground } from '../../components/galaxy/GalaxyBackground';
import { 
  Sparkles, 
  Share2, 
  Timeline, 
  MessageSquare, 
  HelpCircle, 
  Layers, 
  Database, 
  Cpu, 
  ArrowRight,
  Menu,
  X,
  CheckCircle
} from 'lucide-react';
import { useStore } from '../../store/useStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const token = useStore((state) => state.token);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const handleCTA = () => {
    if (token) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const features = [
    {
      icon: <Share2 className="w-6 h-6 text-cyan-400" />,
      title: "Interactive Knowledge Galaxy",
      description: "Convert PDFs, notes, DOCX, and source code into an interactive 3D concept graph. Click, expand, drag, and navigate through knowledge visually."
    },
    {
      icon: <Timeline className="w-6 h-6 text-purple-400" />,
      title: "Topic Evolution Timeline",
      description: "Watch how concepts build on top of each other over time. Explore historical milestones and chronological connections extracted from files."
    },
    {
      icon: <MessageSquare className="w-6 h-6 text-pink-400" />,
      title: "Citation-Grounded Chat",
      description: "Ask questions and chat with your entire document base. MindScape reads everything and responds with precise quotes and sources cited."
    },
    {
      icon: <Layers className="w-6 h-6 text-emerald-400" />,
      title: "Auto-Generated Flashcards",
      description: "AI reads your uploads and automatically creates customizable flashcard decks. Test yourself with 3D flip card memory challenges."
    },
    {
      icon: <Cpu className="w-6 h-6 text-amber-400" />,
      title: "Adaptive Quiz Generator",
      description: "Challenge your understanding with interactive quizzes featuring MCQs, True/False, and fill-in-the-blanks generated on the fly."
    },
    {
      icon: <Database className="w-6 h-6 text-indigo-400" />,
      title: "GitHub Repository Analysis",
      description: "Paste any public GitHub repository link. Our AI parses code, maps folders, identifies dependencies, and builds a software universe."
    }
  ];

  const pricing = [
    {
      name: "Nebula",
      price: "$0",
      description: "Perfect for students and hobbyists exploring knowledge maps.",
      features: [
        "Up to 3 projects",
        "Upload PDF, TXT, MD files",
        "Interactive 2D Concept Graph",
        "Basic Flashcards & Chat"
      ],
      cta: "Start for free",
      popular: false
    },
    {
      name: "Supernova",
      price: "$19",
      period: "/mo",
      description: "Tailored for developers, researchers, and professional learners.",
      features: [
        "Unlimited projects",
        "ZIP files & GitHub Repository analysis",
        "Citations & document highlights in Chat",
        "Adaptive Quiz Generator with Leaderboard",
        "Advanced learning analytics",
        "Priority AI model speed"
      ],
      cta: "Join Supernova",
      popular: true
    },
    {
      name: "Galaxy Enterprise",
      price: "Custom",
      description: "Engineered for organizations and teams scaling document intelligence.",
      features: [
        "Everything in Supernova",
        "Shared team workspaces",
        "Custom vector DB integrations",
        "SSO & strict compliance metrics",
        "Dedicated account strategist"
      ],
      cta: "Contact Sales",
      popular: false
    }
  ];

  const faqs = [
    {
      q: "How does MindScape AI transform documents into a visual map?",
      a: "When you upload files, our ingestion controller extracts raw texts and feeds them to Google Gemini 1.5 Flash. The AI extracts key concepts, formulates definitions, evaluates conceptual importance, and establishes relationships (edges). We then render this as an interactive graph using React Flow."
    },
    {
      q: "Can I upload source code or private GitHub repositories?",
      a: "Yes! You can upload source files directly, upload a ZIP folder containing source code, or paste a public GitHub URL. The backend fetches, processes and constructs an interactive mapping of repository files and architecture. Private repos are supported via ZIP upload."
    },
    {
      q: "How do AI chat citations work?",
      a: "MindScape AI chats extract relevant source text chunks using a large-context prompt. The Gemini model locates matching quotes and returns them along with the document names, allowing you to click and verify citations immediately."
    },
    {
      q: "Is there an offline mode or local execution option?",
      a: "MindScape AI requires an internet connection to securely execute database schemas and call Google Gemini APIs. All data is securely indexed locally in a private SQLite database."
    }
  ];

  return (
    <div className="relative min-h-screen bg-galaxy-gradient overflow-x-hidden text-gray-200">
      {/* 3D Galaxy background */}
      <GalaxyBackground />

      {/* Cyber Grid background texture */}
      <div className="absolute inset-0 cyber-grid-bg pointer-events-none opacity-40 z-0" />

      {/* Header / Navbar */}
      <header className="relative z-50 w-full border-b border-galaxy-border backdrop-blur-glass bg-black/30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-neon-gradient flex items-center justify-center shadow-neon-purple animate-pulse-glow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white bg-clip-text text-transparent bg-gradient-to-r from-white via-violet-200 to-indigo-300">
              MindScape <span className="text-violet-400">AI</span>
            </span>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-300">
            <a href="#features" className="hover:text-violet-400 transition-colors">Features</a>
            <a href="#pricing" className="hover:text-violet-400 transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-violet-400 transition-colors">FAQ</a>
            {token ? (
              <button 
                onClick={handleCTA}
                className="px-5 h-11 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold transition-all shadow-neon-purple flex items-center space-x-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center space-x-4">
                <button onClick={() => navigate('/login')} className="hover:text-white transition-colors">Log In</button>
                <button 
                  onClick={() => navigate('/signup')} 
                  className="px-5 h-11 rounded-xl bg-white text-black font-semibold hover:bg-gray-200 transition-all shadow-lg"
                >
                  Sign Up Free
                </button>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-white" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu panel */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-20 left-0 w-full bg-slate-950/95 border-b border-galaxy-border p-6 flex flex-col space-y-4 z-40 backdrop-blur-lg">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="text-lg">Features</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="text-lg">Pricing</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="text-lg">FAQ</a>
            {token ? (
              <button onClick={handleCTA} className="h-12 w-full rounded-xl bg-violet-600 text-white font-semibold flex items-center justify-center space-x-2">
                <span>Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex flex-col space-y-3 pt-2">
                <button onClick={() => { setMobileMenuOpen(false); navigate('/login'); }} className="h-12 border border-gray-700 rounded-xl text-white">Log In</button>
                <button onClick={() => { setMobileMenuOpen(false); navigate('/signup'); }} className="h-12 rounded-xl bg-white text-black font-semibold">Sign Up</button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-24 pb-20 flex flex-col items-center text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-950/20 text-xs font-semibold text-violet-300 mb-8 backdrop-blur-sm animate-float">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ingest once. Explore visually forever.</span>
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-tight max-w-4xl">
          Transform Your Knowledge into a <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 via-pink-400 to-cyan-400">
            Self-Organizing Galaxy
          </span>
        </h1>

        <p className="text-lg md:text-xl text-gray-400 mt-8 max-w-2xl font-light leading-relaxed">
          MindScape AI parses codebases, PDFs, notes, DOCX, and images. It automatically extracts key concepts, maps evolution timelines, and builds an interactive knowledge universe.
        </p>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button 
            onClick={handleCTA}
            className="px-8 h-14 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-lg transition-all shadow-neon-purple flex items-center space-x-3 border border-violet-400/20 glow-border"
          >
            <span>Launch Your MindScape</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <a 
            href="#features"
            className="px-8 h-14 rounded-xl border border-galaxy-border backdrop-blur-sm bg-white/5 hover:bg-white/10 text-gray-200 font-semibold text-lg flex items-center justify-center transition-all"
          >
            See how it works
          </a>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 py-28 border-t border-galaxy-border/50">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
            Explore Documents Beyond Standard Reading
          </h2>
          <p className="text-gray-400 mt-4 text-lg">
            Our AI pipelines extract details automatically, providing a premium suite of interactive knowledge tools.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <div 
              key={i} 
              className="glass-panel glass-panel-hover p-8 rounded-2xl flex flex-col relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-violet-500/10 to-transparent rounded-bl-full pointer-events-none group-hover:scale-125 transition-transform" />
              <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-galaxy-border flex items-center justify-center mb-6 shadow-md">
                {f.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-violet-300 transition-colors">{f.title}</h3>
              <p className="text-gray-400 leading-relaxed text-sm flex-grow font-light">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="relative z-10 max-w-7xl mx-auto px-6 py-28 border-t border-galaxy-border/50">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
            Flexible Pricing for Starry Explorers
          </h2>
          <p className="text-gray-400 mt-4 text-lg">
            Choose a plan that matches your study scope, workspace size, and AI extraction frequency.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {pricing.map((p, i) => (
            <div 
              key={i} 
              className={`glass-panel rounded-3xl p-8 flex flex-col justify-between relative overflow-hidden ${
                p.popular ? 'border-violet-500/40 ring-1 ring-violet-500/30' : ''
              }`}
            >
              {p.popular && (
                <div className="absolute top-5 right-5 bg-violet-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider animate-pulse">
                  Most Popular
                </div>
              )}
              <div>
                <h3 className="text-2xl font-bold text-white">{p.name}</h3>
                <p className="text-gray-400 text-sm mt-3 font-light">{p.description}</p>
                <div className="flex items-baseline mt-6 mb-8">
                  <span className="text-5xl font-extrabold text-white">{p.price}</span>
                  {p.period && <span className="text-gray-400 text-lg ml-2">{p.period}</span>}
                </div>

                <hr className="border-galaxy-border/40 my-6" />

                <ul className="space-y-4 mb-10">
                  {p.features.map((feat, fi) => (
                    <li key={fi} className="flex items-start space-x-3 text-sm text-gray-300">
                      <CheckCircle className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                      <span className="font-light">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button 
                onClick={handleCTA}
                className={`w-full h-12 rounded-xl font-bold text-sm transition-all flex items-center justify-center ${
                  p.popular 
                    ? 'bg-violet-600 text-white hover:bg-violet-500 shadow-neon-purple' 
                    : 'border border-galaxy-border hover:bg-white/5 text-gray-200'
                }`}
              >
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="relative z-10 max-w-4xl mx-auto px-6 py-28 border-t border-galaxy-border/50">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div 
              key={i} 
              className="glass-panel rounded-2xl overflow-hidden cursor-pointer transition-all duration-300"
              onClick={() => setActiveFaq(activeFaq === i ? null : i)}
            >
              <div className="p-6 flex items-center justify-between text-left">
                <span className="font-bold text-lg text-white pr-4">{faq.q}</span>
                <HelpCircle className={`w-5 h-5 text-violet-400 shrink-0 transition-transform ${activeFaq === i ? 'rotate-180' : ''}`} />
              </div>
              {activeFaq === i && (
                <div className="px-6 pb-6 pt-2 border-t border-galaxy-border/30 text-gray-400 text-sm leading-relaxed font-light">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-galaxy-border bg-black/60 py-12 text-sm text-gray-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-neon-gradient flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white">MindScape AI</span>
          </div>

          <p className="text-gray-400 font-light">&copy; {new Date().getFullYear()} MindScape AI, Inc. Built for Google and premium SaaS recruiting.</p>

          <div className="flex space-x-6 text-gray-400">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
