"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  Connection,
  EdgeChange,
  NodeChange,
  Panel,
  ReactFlowProvider,
  useReactFlow,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';

// Types
interface BlockDetails {
  id: string;
  type: string;
  label: string;
  description?: string;
  health?: number;
  damage?: number;
  value?: number;
  question?: string;
  options?: string[];
  message?: string;
}

interface GameFlowState {
  nodes: Node[];
  edges: Edge[];
}

interface HistoryState {
  nodes: Node[];
  edges: Edge[];
}

// Block type definitions with their properties
const BLOCK_TYPES = {
  start: {
    label: 'Start',
    color: 'bg-green-500',
    properties: ['description', 'message', 'health'],
    description: 'The beginning of the game adventure'
  },
  choice: {
    label: 'Choice',
    color: 'bg-blue-500',
    properties: ['question', 'options'],
    description: 'A decision point with multiple paths'
  },
  enemy: {
    label: 'Enemy',
    color: 'bg-red-500',
    properties: ['label', 'health', 'damage'],
    description: 'A combat encounter'
  },
  treasure: {
    label: 'Treasure',
    color: 'bg-yellow-500',
    properties: ['label', 'value', 'description'],
    description: 'A valuable reward'
  },
  end: {
    label: 'End',
    color: 'bg-purple-500',
    properties: ['message', 'description'],
    description: 'The conclusion of the adventure'
  }
};

// Custom Node Component
const CustomNode = ({ data, selected }: { data: any; selected: boolean }) => {
  const blockType = BLOCK_TYPES[data.type as keyof typeof BLOCK_TYPES];
  const isStartOrEnd = data.type === 'start' || data.type === 'end';
  
  return (
    <div className={`px-4 py-2 rounded-lg border-2 ${selected ? 'border-blue-600' : 'border-gray-300'} ${blockType.color} text-white font-semibold shadow-lg relative`}>
      {/* Connection points based on block type */}
      {isStartOrEnd ? (
        // Start and End blocks: only 1 connection point
        <>
          {data.type === 'start' && (
            <Handle
              type="source"
              position={Position.Right}
              className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
              id="right"
            />
          )}
          {data.type === 'end' && (
            <Handle
              type="target"
              position={Position.Left}
              className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
              id="left"
            />
          )}
        </>
      ) : (
        // Other blocks: 4 connection points - all can connect to any direction
        <>
          {/* Top handle - both source and target */}
          <Handle
            type="target"
            position={Position.Top}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="top-target"
          />
          <Handle
            type="source"
            position={Position.Top}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="top-source"
          />
          
          {/* Right handle - both source and target */}
          <Handle
            type="target"
            position={Position.Right}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="right-target"
          />
          <Handle
            type="source"
            position={Position.Right}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="right-source"
          />
          
          {/* Bottom handle - both source and target */}
          <Handle
            type="target"
            position={Position.Bottom}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="bottom-target"
          />
          <Handle
            type="source"
            position={Position.Bottom}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="bottom-source"
          />
          
          {/* Left handle - both source and target */}
          <Handle
            type="target"
            position={Position.Left}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="left-target"
          />
          <Handle
            type="source"
            position={Position.Left}
            className="w-3 h-3 !bg-gray-600 !border-2 !border-white"
            id="left-source"
          />
        </>
      )}
      <div className="text-sm">{blockType.label}</div>
      <div className="text-xs opacity-90">{data.label || data.type}</div>
    </div>
  );
};

const nodeTypes = {
  custom: CustomNode,
};

// Enhanced validation functions
const validateFlow = (nodes: Node[], edges: Edge[]): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Rule 1: Must start with a Start block
  const startNodes = nodes.filter(node => node.data.type === 'start');
  if (startNodes.length === 0) {
    errors.push('❌ Flow must have at least one Start block');
  } else if (startNodes.length > 1) {
    errors.push('⚠️ Multiple Start blocks detected - consider having only one');
  }
  
  // Rule 2: Must end with at least one End block
  const endNodes = nodes.filter(node => node.data.type === 'end');
  if (endNodes.length === 0) {
    errors.push('❌ Flow must have at least one End block');
  }
  
  // Rule 3: Choice blocks must have 2 or more outputs
  const choiceNodes = nodes.filter(node => node.data.type === 'choice');
  choiceNodes.forEach(choiceNode => {
    const outputs = edges.filter(edge => edge.source === choiceNode.id);
    if (outputs.length < 2) {
      errors.push(`❌ Choice block "${choiceNode.data.label || choiceNode.id}" must have at least 2 outputs (currently has ${outputs.length})`);
    }
  });
  
  // Rule 4 (Custom): Enemy blocks must connect to at least one Treasure or End
  const enemyNodes = nodes.filter(node => node.data.type === 'enemy');
  enemyNodes.forEach(enemyNode => {
    const outputs = edges.filter(edge => edge.source === enemyNode.id);
    const hasValidConnection = outputs.some(edge => {
      const targetNode = nodes.find(node => node.id === edge.target);
      return targetNode && (targetNode.data.type === 'treasure' || targetNode.data.type === 'end');
    });
    if (outputs.length > 0 && !hasValidConnection) {
      errors.push(`❌ Enemy block "${enemyNode.data.label || enemyNode.id}" must connect to at least one Treasure or End block`);
    }
  });
  
  // Rule 5 (Additional Custom): Treasure blocks should lead somewhere (not dead ends)
  const treasureNodes = nodes.filter(node => node.data.type === 'treasure');
  treasureNodes.forEach(treasureNode => {
    const outputs = edges.filter(edge => edge.source === treasureNode.id);
    if (outputs.length === 0) {
      errors.push(`⚠️ Treasure block "${treasureNode.data.label || treasureNode.id}" is a dead end - consider connecting it to continue the adventure`);
    }
  });
  
  // Rule 6 (Path Connectivity): Check if Start nodes can reach End nodes
  if (startNodes.length > 0 && endNodes.length > 0 && edges.length > 0) {
    const reachableFromStart = new Set<string>();
    const visited = new Set<string>();
    
    // DFS to find all nodes reachable from start
    const dfs = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      reachableFromStart.add(nodeId);
      
      edges.filter(edge => edge.source === nodeId).forEach(edge => {
        dfs(edge.target);
      });
    };
    
    startNodes.forEach(startNode => dfs(startNode.id));
    
    const reachableEndNodes = endNodes.filter(endNode => reachableFromStart.has(endNode.id));
    if (reachableEndNodes.length === 0) {
      errors.push('❌ No path exists from Start to End blocks - check your connections');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Enhanced Computation: Calculate Maximum Treasure Value Path
const computeMaxTreasurePath = (nodes: Node[], edges: Edge[]): { maxValue: number; pathLength: number; reachableTreasures: number } => {
  const startNodes = nodes.filter(node => node.data.type === 'start');
  const endNodes = nodes.filter(node => node.data.type === 'end');
  
  if (startNodes.length === 0 || endNodes.length === 0) {
    return { maxValue: 0, pathLength: 0, reachableTreasures: 0 };
  }
  
  // Find all possible paths from any start to any end
  let maxTreasureValue = 0;
  let bestPathLength = 0;
  let totalReachableTreasures = new Set<string>();
  
  const findPaths = (currentNodeId: string, visitedNodes: Set<string>, currentValue: number, pathLength: number) => {
    if (visitedNodes.has(currentNodeId)) return; // Avoid cycles
    
    const currentNode = nodes.find(n => n.id === currentNodeId);
    if (!currentNode) return;
    
    const newVisited = new Set(visitedNodes);
    newVisited.add(currentNodeId);
    
    let nodeValue = currentValue;
    
    // Add treasure value if this is a treasure node
    if (currentNode.data.type === 'treasure') {
      const treasureValue = currentNode.data.details?.value || 0;
      nodeValue += treasureValue;
      totalReachableTreasures.add(currentNodeId);
    }
    
    // If this is an end node, check if it's the best path so far
    if (currentNode.data.type === 'end') {
      if (nodeValue > maxTreasureValue || (nodeValue === maxTreasureValue && pathLength > bestPathLength)) {
        maxTreasureValue = nodeValue;
        bestPathLength = pathLength;
      }
      return;
    }
    
    // Continue exploring outgoing edges
    const outgoingEdges = edges.filter(edge => edge.source === currentNodeId);
    outgoingEdges.forEach(edge => {
      findPaths(edge.target, newVisited, nodeValue, pathLength + 1);
    });
  };
  
  // Start exploration from all start nodes
  startNodes.forEach(startNode => {
    findPaths(startNode.id, new Set(), 0, 0);
  });
  
  return {
    maxValue: maxTreasureValue,
    pathLength: bestPathLength,
    reachableTreasures: totalReachableTreasures.size
  };
};

// AI Mock Feature
const generateFlowFromText = (input: string): { nodes: Node[]; edges: Edge[] } => {
  // Mock AI parsing - in real implementation, this would call an AI API
  const mockNodes: Node[] = [
    {
      id: 'ai-start',
      type: 'custom',
      position: { x: 100, y: 100 },
      data: {
        type: 'start',
        label: 'AI Generated Start',
        details: { description: 'Generated from: ' + input }
      }
    },
    {
      id: 'ai-choice',
      type: 'custom',
      position: { x: 300, y: 100 },
      data: {
        type: 'choice',
        label: 'AI Choice',
        details: { question: 'What path do you choose?' }
      }
    },
    {
      id: 'ai-enemy',
      type: 'custom',
      position: { x: 500, y: 50 },
      data: {
        type: 'enemy',
        label: 'AI Enemy',
        details: { health: 50, damage: 10 }
      }
    },
    {
      id: 'ai-end',
      type: 'custom',
      position: { x: 700, y: 100 },
      data: {
        type: 'end',
        label: 'AI End',
        details: { message: 'Victory!' }
      }
    }
  ];
  
  const mockEdges: Edge[] = [
    { id: 'ai-edge-1', source: 'ai-start', target: 'ai-choice' },
    { id: 'ai-edge-2', source: 'ai-choice', target: 'ai-enemy' },
    { id: 'ai-edge-3', source: 'ai-choice', target: 'ai-end' },
    { id: 'ai-edge-4', source: 'ai-enemy', target: 'ai-end' }
  ];
  
  return { nodes: mockNodes, edges: mockEdges };
};

// Main Component
const GameFlowDesigner = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [aiInput, setAiInput] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { project } = useReactFlow();
  
  // Auto-save to localStorage with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const saveData = { 
        nodes, 
        edges, 
        timestamp: new Date().toISOString(),
        version: '1.0' 
      };
      localStorage.setItem('gameFlowDesigner', JSON.stringify(saveData));
      console.log('Auto-saved to localStorage');
    }, 500); // Debounce saves by 500ms
    
    return () => clearTimeout(timeoutId);
  }, [nodes, edges]);
  
  // Load from localStorage on mount with error handling
  useEffect(() => {
    const loadSavedData = () => {
      try {
        const saved = localStorage.getItem('gameFlowDesigner');
        if (saved) {
          const data = JSON.parse(saved);
          // Handle both old format (just nodes/edges) and new format (with metadata)
          const nodesToLoad = data.nodes || [];
          const edgesToLoad = data.edges || [];
          
          if (nodesToLoad.length > 0 || edgesToLoad.length > 0) {
            setNodes(nodesToLoad);
            setEdges(edgesToLoad);
            console.log(`Loaded ${nodesToLoad.length} nodes and ${edgesToLoad.length} edges from localStorage`);
          }
        }
      } catch (error) {
        console.error('Error loading saved data:', error);
        // Clear corrupted data
        localStorage.removeItem('gameFlowDesigner');
      }
    };
    
    loadSavedData();
  }, [setNodes, setEdges]);
  
  // Enhanced history management with 20+ steps
  const addToHistory = useCallback(() => {
    const newState = { nodes: [...nodes], edges: [...edges] };
    
    // Don't add to history if nothing changed
    const currentState = history[historyIndex];
    if (currentState && 
        JSON.stringify(currentState.nodes) === JSON.stringify(newState.nodes) &&
        JSON.stringify(currentState.edges) === JSON.stringify(newState.edges)) {
      return;
    }
    
    // Remove future states if we're not at the end
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    
    // Maintain maximum of 25 history steps
    if (newHistory.length > 25) {
      newHistory.shift();
    } else {
      setHistoryIndex(prev => prev + 1);
    }
    
    setHistory(newHistory);
    console.log(`History updated: ${newHistory.length} steps, current index: ${newHistory.length > 25 ? 24 : historyIndex + 1}`);
  }, [nodes, edges, history, historyIndex]);
  
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setNodes(prevState.nodes);
      setEdges(prevState.edges);
      setHistoryIndex(prev => prev - 1);
    }
  }, [history, historyIndex, setNodes, setEdges]);
  
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setNodes(nextState.nodes);
      setEdges(nextState.edges);
      setHistoryIndex(prev => prev + 1);
    }
  }, [history, historyIndex, setNodes, setEdges]);
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Delete' && selectedNode) {
        setNodes(nodes => nodes.filter(node => node.id !== selectedNode.id));
        setEdges(edges => edges.filter(edge => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
        setSelectedNode(null);
        addToHistory();
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        }
        if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [selectedNode, undo, redo, addToHistory, setNodes, setEdges]);
  
  // Drag and drop
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);
  
  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      
      const reactFlowBounds = reactFlowWrapper.current?.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');
      
      if (typeof type === 'undefined' || !type || !reactFlowBounds) {
        return;
      }
      
      const position = project({
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      });
      
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type: 'custom',
        position,
        data: {
          type,
          label: BLOCK_TYPES[type as keyof typeof BLOCK_TYPES].label,
          details: getDefaultDetails(type)
        },
      };
      
      setNodes(nodes => [...nodes, newNode]);
      addToHistory();
    },
    [project, setNodes, addToHistory]
  );
  
  const getDefaultDetails = (type: string): BlockDetails => {
    const base = {
      id: '',
      type,
      label: BLOCK_TYPES[type as keyof typeof BLOCK_TYPES].label,
    };
    
    switch (type) {
      case 'start':
        return { ...base, description: 'The adventure begins...', message: 'Welcome!', health: 100 };
      case 'choice':
        return { ...base, question: 'What do you choose?', options: ['Option A', 'Option B'] };
      case 'enemy':
        return { ...base, health: 100, damage: 20 };
      case 'treasure':
        return { ...base, value: 50, description: 'A valuable treasure' };
      case 'end':
        return { ...base, message: 'The end!', description: 'Your adventure concludes.' };
      default:
        return base;
    }
  };
  
  const onConnect = useCallback((params: Connection) => {
    const newEdge = { 
      ...params, 
      id: `edge-${Date.now()}`,
      type: 'smoothstep',
      style: { strokeWidth: 2, stroke: '#374151' }
    };
    setEdges(edges => addEdge(newEdge, edges));
    addToHistory();
  }, [setEdges, addToHistory]);
  
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);
  
  const updateNodeDetails = useCallback((nodeId: string, details: Partial<BlockDetails>) => {
    setNodes(nodes =>
      nodes.map(node =>
        node.id === nodeId
          ? { 
              ...node, 
              data: { 
                ...node.data, 
                details: { ...node.data.details, ...details },
                label: details.label || node.data.label
              } 
            }
          : node
      )
    );
    
    // Update selectedNode to reflect the changes
    setSelectedNode(prevSelected => {
      if (prevSelected && prevSelected.id === nodeId) {
        return {
          ...prevSelected,
          data: {
            ...prevSelected.data,
            details: { ...prevSelected.data.details, ...details },
            label: details.label || prevSelected.data.label
          }
        };
      }
      return prevSelected;
    });
    
    addToHistory();
  }, [setNodes, addToHistory]);
  
  // Validation
  useEffect(() => {
    const validation = validateFlow(nodes, edges);
    setValidationErrors(validation.errors);
  }, [nodes, edges]);
  
  // Enhanced Export/Import
  const exportFlow = () => {
    const data = { 
      nodes, 
      edges,
      metadata: {
        version: '1.0',
        createdAt: new Date().toISOString(),
        nodeCount: nodes.length,
        edgeCount: edges.length,
        blockTypes: [...new Set(nodes.map(n => n.data.type))]
      }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-flow-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log('Flow exported successfully');
  };
  
  const importFlow = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          
          // Handle different JSON formats
          const nodesToImport = data.nodes || [];
          const edgesToImport = data.edges || [];
          
          if (!Array.isArray(nodesToImport) || !Array.isArray(edgesToImport)) {
            throw new Error('Invalid file format');
          }
          
          setNodes(nodesToImport);
          setEdges(edgesToImport);
          addToHistory();
          
          console.log(`Imported ${nodesToImport.length} nodes and ${edgesToImport.length} edges`);
          alert(`Successfully imported flow with ${nodesToImport.length} blocks and ${edgesToImport.length} connections`);
        } catch (error) {
          console.error('Error importing file:', error);
          alert('Error importing file. Please check the file format.');
        }
      };
      reader.onerror = () => {
        alert('Error reading file');
      };
      reader.readAsText(file);
    }
    // Reset the input so the same file can be imported again
    event.target.value = '';
  };
  
  // AI Feature
  const handleAiGenerate = () => {
    if (aiInput.trim()) {
      const generated = generateFlowFromText(aiInput);
      setNodes(generated.nodes);
      setEdges(generated.edges);
      setAiInput('');
      addToHistory();
    }
  };
  
  const treasureAnalysis = computeMaxTreasurePath(nodes, edges);
  
  return (
    <div className="h-screen flex overflow-hidden">
      {/* Left Palette Panel - Made Scrollable */}
      <div className="w-64 bg-gray-100 border-r flex flex-col">
        <div className="p-4 border-b bg-white">
          <h2 className="text-lg font-bold">Block Palette</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {Object.entries(BLOCK_TYPES).map(([type, config]) => (
            <div
              key={type}
              className={`${config.color} text-white p-3 rounded mb-2 cursor-grab text-center font-semibold`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('application/reactflow', type)}
            >
              {config.label}
            </div>
          ))}
          
          <div className="mt-8">
            <h3 className="font-bold mb-2">Controls</h3>
            <button onClick={undo} className="bg-blue-500 text-white px-3 py-1 rounded mr-2 mb-2">
              Undo
            </button>
            <button onClick={redo} className="bg-blue-500 text-white px-3 py-1 rounded mb-2">
              Redo
            </button>
            
            <div className="mt-4">
              <button onClick={exportFlow} className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded mr-2 mb-2 transition-colors">
                Export JSON
              </button>
              <label className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded cursor-pointer mb-2 inline-block transition-colors">
                Import JSON
                <input type="file" accept=".json" onChange={importFlow} className="hidden" />
              </label>
            </div>
            
            <div className="mt-4">
              <h4 className="text-sm font-semibold mb-2">History</h4>
              <div className="text-xs text-gray-600 mb-2">
                Step {historyIndex + 1} of {history.length + 1}
              </div>
              <div className="text-xs text-gray-500">
                Auto-saves every change
              </div>
            </div>
          </div>
          
          {/* AI Feature */}
          <div className="mt-8">
            <h3 className="font-bold mb-2">AI Assistant (Mock)</h3>
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="e.g., Start → Choice → Enemy → End"
              className="w-full p-2 border rounded mb-2 text-sm"
            />
            <button
              onClick={handleAiGenerate}
              className="bg-purple-500 text-white px-3 py-1 rounded text-sm"
            >
              Generate Flow
            </button>
            <p className="text-xs text-gray-600 mt-2">
              Mock AI that creates a basic flow pattern
            </p>
          </div>
          
          {/* Computation Panel */}
          <div className="mt-8 p-4 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-lg border-2 border-yellow-300">
            <h3 className="font-bold mb-3 text-yellow-800 flex items-center">
              💰 Treasure Path Analysis
            </h3>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-yellow-700">Max Path Value:</span>
                <div className="text-2xl font-bold text-yellow-800">
                  {treasureAnalysis.maxValue}
                </div>
              </div>
              
              <div className="flex justify-between items-center text-xs">
                <span className="text-yellow-600">Path Length:</span>
                <span className="font-semibold text-yellow-700">
                  {treasureAnalysis.pathLength} steps
                </span>
              </div>
              
              <div className="flex justify-between items-center text-xs">
                <span className="text-yellow-600">Reachable Treasures:</span>
                <span className="font-semibold text-yellow-700">
                  {treasureAnalysis.reachableTreasures} blocks
                </span>
              </div>
            </div>
            
            <div className="mt-3 pt-2 border-t border-yellow-200">
              <p className="text-xs text-yellow-600 leading-tight">
                Shows the highest treasure value obtainable on any single path from Start to End
              </p>
            </div>
          </div>
          
          {/* Enhanced Validation Panel */}
          {validationErrors.length > 0 ? (
            <div className="mt-4 p-3 bg-red-100 rounded border-l-4 border-red-500">
              <h3 className="font-bold text-red-700 mb-2 flex items-center">
                ⚠️ Validation Issues ({validationErrors.length})
              </h3>
              <div className="max-h-32 overflow-y-auto">
                {validationErrors.map((error, index) => (
                  <p key={index} className="text-sm text-red-600 mb-1 leading-tight">
                    {error}
                  </p>
                ))}
              </div>
            </div>
          ) : nodes.length > 0 ? (
            <div className="mt-4 p-3 bg-green-100 rounded border-l-4 border-green-500">
              <h3 className="font-bold text-green-700 mb-1 flex items-center">
                ✅ Flow Valid
              </h3>
              <p className="text-sm text-green-600">All validation rules pass!</p>
            </div>
          ) : null}
        </div>
      </div>
      
      {/* Main Canvas - Fixed */}
      <div className="flex-1 relative overflow-hidden">
        <div ref={reactFlowWrapper} className="h-full w-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background />
            <Controls />
            <Panel position="top-left">
              <div className="bg-white p-2 rounded shadow">
                <h3 className="font-bold">Game Flow Designer</h3>
                <p className="text-sm text-gray-600">
                  Drag blocks from palette • Connect with arrows • Delete with Delete key
                </p>
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>
      
      {/* Right Details Panel - Made Scrollable */}
      {selectedNode && (
        <div className="w-80 bg-gray-50 border-l flex flex-col">
          <div className="p-4 border-b bg-white">
            <h2 className="text-lg font-bold">Block Details</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mb-4">
              <h3 className="font-semibold text-lg">{BLOCK_TYPES[selectedNode.data.type as keyof typeof BLOCK_TYPES].label}</h3>
              <p className="text-sm text-gray-600">{BLOCK_TYPES[selectedNode.data.type as keyof typeof BLOCK_TYPES].description}</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Label</label>
                <input
                  type="text"
                  value={selectedNode.data.details?.label || selectedNode.data.label || ''}
                  onChange={(e) => updateNodeDetails(selectedNode.id, { label: e.target.value })}
                  className="w-full p-2 border rounded"
                  placeholder="Enter block label"
                />
              </div>
              
              {selectedNode.data.type === 'start' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Starting Health</label>
                    <input
                      type="number"
                      value={selectedNode.data.details?.health || 0}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { health: parseInt(e.target.value) || 0 })}
                      className="w-full p-2 border rounded"
                      placeholder="100"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={selectedNode.data.details?.description || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { description: e.target.value })}
                      className="w-full p-2 border rounded h-20"
                      placeholder="Enter description"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Welcome Message</label>
                    <input
                      type="text"
                      value={selectedNode.data.details?.message || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { message: e.target.value })}
                      className="w-full p-2 border rounded"
                      placeholder="Enter welcome message"
                    />
                  </div>
                </>
              )}
              
              {selectedNode.data.type === 'choice' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Question</label>
                    <input
                      type="text"
                      value={selectedNode.data.details?.question || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { question: e.target.value })}
                      className="w-full p-2 border rounded"
                      placeholder="What question do you ask?"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Options (comma separated)</label>
                    <input
                      type="text"
                      value={selectedNode.data.details?.options?.join(', ') || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { options: e.target.value.split(',').map(s => s.trim()).filter(s => s) })}
                      className="w-full p-2 border rounded"
                      placeholder="Option A, Option B, Option C"
                    />
                  </div>
                </>
              )}
              
              {selectedNode.data.type === 'enemy' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Health</label>
                    <input
                      type="number"
                      value={selectedNode.data.details?.health || 0}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { health: parseInt(e.target.value) || 0 })}
                      className="w-full p-2 border rounded"
                      placeholder="100"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Damage</label>
                    <input
                      type="number"
                      value={selectedNode.data.details?.damage || 0}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { damage: parseInt(e.target.value) || 0 })}
                      className="w-full p-2 border rounded"
                      placeholder="20"
                      min="0"
                    />
                  </div>
                </>
              )}
              
              {selectedNode.data.type === 'treasure' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Value</label>
                    <input
                      type="number"
                      value={selectedNode.data.details?.value || 0}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { value: parseInt(e.target.value) || 0 })}
                      className="w-full p-2 border rounded"
                      placeholder="50"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={selectedNode.data.details?.description || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { description: e.target.value })}
                      className="w-full p-2 border rounded h-20"
                      placeholder="A valuable treasure..."
                    />
                  </div>
                </>
              )}
              
              {selectedNode.data.type === 'end' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">End Message</label>
                    <input
                      type="text"
                      value={selectedNode.data.details?.message || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { message: e.target.value })}
                      className="w-full p-2 border rounded"
                      placeholder="The adventure ends..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      value={selectedNode.data.details?.description || ''}
                      onChange={(e) => updateNodeDetails(selectedNode.id, { description: e.target.value })}
                      className="w-full p-2 border rounded h-20"
                      placeholder="Describe this ending..."
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Wrapper component with ReactFlowProvider
const App = () => {
  return (
    <ReactFlowProvider>
      <GameFlowDesigner />
    </ReactFlowProvider>
  );
};

export default App;