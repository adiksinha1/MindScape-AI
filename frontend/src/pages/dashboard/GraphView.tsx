import React, { useEffect, useState, useMemo } from 'react';
import ReactFlow, { 
  MiniMap, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  Node,
  Edge,
  Handle,
  Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { api } from '../../services/api';
import { 
  Search, 
  Filter, 
  Share2, 
  BookOpen, 
  X, 
  Bookmark, 
  Info,
  Maximize2,
  Sparkles,
  ArrowRight
} from 'lucide-react';

// Custom Glowing Node Component
const ConceptNode: React.FC<{ data: any }> = ({ data }) => {
  const isSelected = data.isSelected;
  const isHighlighted = data.isHighlighted;
  const importance = data.importance;

  // Custom node glow color based on importance
  const glowClass = useMemo(() => {
    if (importance >= 0.85) return 'shadow-neon-purple border-violet-500 bg-violet-950/45';
    if (importance >= 0.6) return 'shadow-neon-cyan border-cyan-500 bg-cyan-950/45';
    return 'shadow-md border-emerald-600 bg-emerald-950/45';
  }, [importance]);

  return (
    <div className={`p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 ${glowClass} ${
      isSelected ? 'ring-2 ring-white scale-105' : ''
    } ${isHighlighted ? 'opacity-100' : 'opacity-40'}`}>
      
      {/* Node inputs/outputs */}
      <Handle type="target" position={Position.Top} className="opacity-0" />
      
      <div className="flex flex-col items-center text-center">
        <span className="text-[10px] uppercase font-bold tracking-widest text-violet-300 mb-1">
          Concept
        </span>
        <span className="text-sm font-bold text-white max-w-[140px] truncate">
          {data.label}
        </span>
        <span className="text-[10px] text-gray-400 mt-2 bg-black/40 px-2 py-0.5 rounded-full font-mono">
          {Math.round(importance * 100)}% weight
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} className="opacity-0" />
    </div>
  );
};

// Custom Node types for React Flow
const nodeTypes = {
  conceptNode: ConceptNode,
};

export const GraphView: React.FC = () => {
  const navigate = useNavigate();
  const store = useStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [importanceFilter, setImportanceFilter] = useState(0); // 0 = all, 0.5 = medium+, 0.8 = high
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (store.currentProjectId) {
      fetchGraphData();
    }
  }, [store.currentProjectId]);

  const fetchGraphData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${store.currentProjectId}/graph`);
      const { nodes: rawNodes, edges: rawEdges } = res.data;

      // Position layout automatically in concentric rings
      const processedNodes = rawNodes.map((n: any, idx: number) => {
        // Orbit ring properties based on importance
        let radius = 180; // default medium
        if (n.importance >= 0.85) {
          radius = 70; // innermost high importance orbit
        } else if (n.importance < 0.6) {
          radius = 320; // outermost detail orbit
        }

        const angle = (idx * 2 * Math.PI) / rawNodes.length;
        const x = radius * Math.cos(angle) + 400;
        const y = radius * Math.sin(angle) + 300;

        return {
          id: n.id,
          type: 'conceptNode',
          position: { x, y },
          data: {
            label: n.title,
            definition: n.definition,
            importance: n.importance,
            isSelected: false,
            isHighlighted: true,
          }
        };
      });

      const processedEdges = rawEdges.map((e: any) => ({
        id: e.id,
        source: e.source_concept_id,
        target: e.target_concept_id,
        animated: true,
        label: e.relationship_type,
        style: { stroke: 'rgba(139, 92, 246, 0.35)', strokeWidth: 1.5 },
        labelStyle: { fill: '#a78bfa', fontSize: 9, fontStyle: 'italic', fontWeight: 600 }
      }));

      setNodes(processedNodes);
      setEdges(processedEdges);
    } catch (err) {
      console.error('Failed to load graph data', err);
    } finally {
      setLoading(false);
    }
  };

  // Live query search and filter computations
  useEffect(() => {
    setNodes((prevNodes) =>
      prevNodes.map((n) => {
        const matchesQuery = n.data.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            n.data.definition.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = n.data.importance >= importanceFilter;
        const active = matchesQuery && matchesFilter;

        return {
          ...n,
          data: {
            ...n.data,
            isHighlighted: active,
            isSelected: selectedNode?.id === n.id,
          }
        };
      })
    );
  }, [searchQuery, importanceFilter, selectedNode?.id]);

  const handleNodeClick = (_event: React.MouseEvent, node: Node) => {
    setSelectedNode({
      id: node.id,
      title: node.data.label,
      definition: node.data.definition,
      importance: node.data.importance,
    });
  };

  const handleBookmark = async () => {
    if (!selectedNode || !store.currentProjectId) return;
    try {
      await api.post(`/projects/${store.currentProjectId}/bookmarks`, {
        itemType: 'concept',
        itemRef: selectedNode.title
      });
      alert(`Bookmarked concept: "${selectedNode.title}"`);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-gray-400 tracking-wider">Mapping conceptual gravity...</span>
        </div>
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto select-none">
        <div className="w-16 h-16 rounded-3xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-6 animate-pulse-glow">
          <Sparkles className="w-8 h-8 text-violet-400" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">No Concepts Mapped</h3>
        <p className="text-gray-400 text-xs leading-relaxed font-light mb-6">
          This workspace is empty. To build your interactive Knowledge Galaxy, upload documents (PDF, DOCX, ZIP, or MD) or import a GitHub repository in the upload console.
        </p>
        <button
          onClick={() => navigate('/dashboard/upload')}
          className="h-11 px-6 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-xl transition-all shadow-neon-purple flex items-center justify-center space-x-2"
        >
          <span>Go to Ingestion Console</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex relative select-none">
      
      {/* Dynamic Graph Area */}
      <div className="flex-1 h-full relative">
        
        {/* Floating Controls Overlay */}
        <div className="absolute top-6 left-6 z-10 flex flex-col sm:flex-row gap-3">
          {/* Search bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 h-11 bg-black/60 border border-galaxy-border rounded-xl pl-10 pr-4 text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-violet-500/50 backdrop-blur-md"
              placeholder="Search concepts or definitions..."
            />
          </div>

          {/* Filter dropdown */}
          <div className="relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
              <Filter className="w-4 h-4" />
            </div>
            <select
              value={importanceFilter}
              onChange={(e) => setImportanceFilter(parseFloat(e.target.value))}
              className="w-44 h-11 bg-black/60 border border-galaxy-border rounded-xl pl-10 pr-4 text-xs text-white focus:outline-none backdrop-blur-md appearance-none cursor-pointer"
            >
              <option value="0">All Concepts</option>
              <option value="0.6">Medium Weight (&gt;60%)</option>
              <option value="0.8">High Weight (&gt;80%)</option>
            </select>
          </div>
        </div>

        {/* React Flow Board */}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.2}
          maxZoom={1.5}
        >
          {/* SVG Definitions for animated edges gradient */}
          <svg>
            <defs>
              <linearGradient id="edge-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="50%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </svg>
          
          <Background color="rgba(139, 92, 246, 0.05)" gap={16} size={1} />
          <Controls className="bg-black/80 border border-galaxy-border text-white fill-white rounded-xl shadow-glass overflow-hidden" />
          <MiniMap 
            nodeColor={() => 'rgba(139, 92, 246, 0.2)'}
            maskColor="rgba(3, 0, 20, 0.75)"
            className="bg-black/90 border border-galaxy-border rounded-xl shadow-glass overflow-hidden"
          />
        </ReactFlow>
      </div>

      {/* Sidebar Inspector Panel */}
      {selectedNode && (
        <div className="w-80 border-l border-galaxy-border backdrop-blur-glass bg-black/45 h-full flex flex-col z-10 shrink-0">
          <div className="p-6 border-b border-galaxy-border/50 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 text-violet-400" />
              <span className="font-bold text-white text-sm">Concept Inspector</span>
            </div>
            <button 
              onClick={() => setSelectedNode(null)}
              className="text-gray-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            {/* Title */}
            <div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-violet-400 font-mono">Concept Node</span>
              <h4 className="text-xl font-extrabold text-white mt-1 leading-snug">{selectedNode.title}</h4>
            </div>

            {/* Definition */}
            <div className="space-y-2">
              <span className="text-[9px] uppercase font-bold tracking-widest text-gray-500 font-mono">AI Extraction Definition</span>
              <p className="text-gray-300 text-xs leading-relaxed bg-black/30 border border-galaxy-border/30 rounded-xl p-4 font-light">
                {selectedNode.definition}
              </p>
            </div>

            {/* Weight */}
            <div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-gray-500 font-mono">Galaxy Core Weight</span>
              <div className="flex items-center space-x-3 mt-2">
                <div className="flex-1 h-2.5 bg-slate-900 border border-galaxy-border/50 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-neon-gradient rounded-full transition-all duration-500" 
                    style={{ width: `${selectedNode.importance * 100}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-white font-mono shrink-0">{Math.round(selectedNode.importance * 100)}%</span>
              </div>
            </div>
          </div>

          {/* Quick Toolbar */}
          <div className="p-4 border-t border-galaxy-border/50 flex space-x-2 shrink-0">
            <button
              onClick={handleBookmark}
              className="flex-1 h-10 border border-galaxy-border hover:bg-white/5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 text-gray-300"
            >
              <Bookmark className="w-3.5 h-3.5 text-violet-400" />
              <span>Bookmark Concept</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
