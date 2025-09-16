# Game Flow Designer

A visual tool for designing game flows with drag-and-drop blocks and connection arrows.

## 🚀 How to Run

### Prerequisites
- Node.js 18+ 
- npm or yarn package manager

### Installation & Setup

```bash
# 1. Create a new React TypeScript project
npx create-react-app game-flow-designer --template typescript
cd game-flow-designer

# 2. Install required dependencies
npm install reactflow tailwindcss

# 3. Set up Tailwind CSS
npx tailwindcss init -p

# 4. Configure tailwind.config.js
# Add to content array: "./src/**/*.{js,jsx,ts,tsx}"

# 5. Add Tailwind directives to src/index.css
# @tailwind base;
# @tailwind components;  
# @tailwind utilities;

# 6. Replace src/App.tsx with the Game Flow Designer component

# 7. Start the development server
npm start
```

### For Next.js Setup
```bash
# 1. Create Next.js project
npx create-next-app@latest game-flow-designer --typescript --tailwind --app

# 2. Install React Flow
npm install reactflow

# 3. Add the component to app/page.tsx with "use client" directive

# 4. Start development server
npm run dev
```

## 📋 Features

### 1. Canvas & Blocks
- **Interactive Canvas**: Pan, zoom, and grid background using React Flow
- **Block Palette**: 5 draggable block types with distinct colors and purposes
- **Drag & Drop**: Intuitive block placement from palette to canvas
- **Smart Connections**: Directional connection points based on block type
- **Keyboard Controls**: Delete selected blocks with Delete key

### 2. Block Types & Properties

#### Start Block 🟢
- **Purpose**: Beginning of the game adventure  
- **Connection**: 1 output (right side only)
- **Properties**:
  - `health`: Player's starting health points
  - `description`: Scenario description text
  - `message`: Welcome message for players

#### Choice Block 🔵  
- **Purpose**: Decision points with multiple branching paths
- **Connections**: 4 bidirectional connection points
- **Properties**:
  - `question`: The decision question presented to players
  - `options`: Array of choice options (comma-separated in UI)

#### Enemy Block 🔴
- **Purpose**: Combat encounters players must face
- **Connections**: 4 bidirectional connection points
- **Properties**:
  - `health`: Enemy's health points
  - `damage`: Damage the enemy deals per attack

#### Treasure Block 🟡
- **Purpose**: Valuable rewards players can obtain  
- **Connections**: 4 bidirectional connection points
- **Properties**:
  - `value`: Treasure's point value for scoring
  - `description`: Description of the treasure item

#### End Block 🟣
- **Purpose**: Conclusion points for adventure paths
- **Connection**: 1 input (left side only)
- **Properties**:
  - `message`: Final message shown to players
  - `description`: Description of the ending scenario

### 3. Save & Load System
- **JSON Export**: Download complete flows with rich metadata
- **JSON Import**: Load flows from files with error handling  
- **Auto-save**: Automatic localStorage persistence (500ms debounce)
- **Undo/Redo**: 25-step history with keyboard shortcuts (Ctrl+Z/Ctrl+Y)

### 4. Validation Engine

#### Core Rules
1. **Start Requirement**: Must have at least one Start block
2. **End Requirement**: Must have at least one End block
3. **Choice Outputs**: Choice blocks need 2+ outgoing connections

#### Custom Rules
4. **Enemy Connections**: Enemy blocks must connect to Treasure or End blocks
   - **Rationale**: Ensures combat encounters lead to rewards or progression
5. **Treasure Dead-ends** (Warning): Treasures should continue the adventure
   - **Rationale**: Prevents anticlimactic treasure collection
6. **Path Connectivity**: Start blocks must have paths to End blocks
   - **Rationale**: Guarantees the game flow is completable

### 5. Treasure Path Analysis
- **Metric**: Maximum treasure value achievable on any single path
- **Algorithm**: Depth-first search with cycle prevention
- **Why This Metric**: 
  - More realistic than summing ALL treasures (single playthrough perspective)
  - Helps designers balance reward vs. difficulty
  - Shows optimal player strategies
- **Additional Data**: Path length and total reachable treasures

### 6. AI Assistant (Mock Implementation)
- **Feature**: Natural language to flow generation
- **Input**: Text descriptions like "Start → Choice → Enemy → End"  
- **Output**: Connected block structure with logical connections
- **Real Implementation Template**:
```
Generate a game flow from: "{user_input}"
Return JSON with nodes[] and edges[] arrays
Follow validation rules and logical connections
```

## 🛠️ Technical Architecture

### State Management Choice: **React Built-in State**

**Decision Rationale**:
- **Appropriate Complexity**: App has moderate state needs without complex global sharing
- **React Flow Integration**: Library provides its own optimized state management
- **Bundle Size**: Avoids additional dependencies (Redux ~2.6KB, Zustand ~2.5KB)
- **Development Speed**: Built-in hooks are sufficient for current requirements
- **Future Flexibility**: Easy to migrate to external solution if complexity grows

**State Structure**:
- **Graph State**: `useNodesState` + `useEdgesState` (React Flow managed)
- **UI State**: `useState` for selections, validation, AI input
- **History**: Custom array-based undo/redo with 25-step limit
- **Persistence**: localStorage with automatic save/load

### Technology Stack

#### Core Technologies
- **React 18** + **TypeScript**: Type-safe component architecture
- **React Flow**: Professional node-based editor with built-in interactions
- **Tailwind CSS**: Utility-first styling for rapid development
- **Browser APIs**: localStorage, File API, Drag & Drop API

#### Key Libraries Chosen
- **React Flow** over alternatives (vis.js, Cytoscape.js):
  - Built specifically for React applications
  - Excellent TypeScript support
  - Handles complex interactions (pan/zoom/select) out of the box
  - Active community and documentation

### Architecture Decisions

#### 1. Component Structure
```
App (ReactFlowProvider)
├── GameFlowDesigner (Main logic)
├── CustomNode (Block rendering)  
└── Validation/Computation utilities
```

#### 2. Data Flow
- **Unidirectional**: Props down, callbacks up
- **Immutable Updates**: Always create new state objects
- **Pure Functions**: Validation and computation are side-effect free

#### 3. Performance Optimizations
- **useCallback**: Memoizes event handlers to prevent re-renders
- **Debounced Auto-save**: Prevents excessive localStorage writes
- **Efficient Validation**: Only runs when nodes/edges change

#### 4. Error Handling
- **Graceful Degradation**: Corrupted localStorage data is cleared automatically  
- **User Feedback**: Clear validation messages with actionable guidance
- **Type Safety**: TypeScript prevents runtime type errors

## 🖥️ User Interface Design

### Layout Philosophy
- **Fixed Canvas**: Main workspace always visible and stable
- **Scrollable Panels**: Side panels scroll independently without affecting canvas
- **Progressive Disclosure**: Advanced features in collapsible sections

### Accessibility Features
- **Keyboard Navigation**: Full keyboard support for power users
- **Visual Feedback**: Clear hover states and selection indicators  
- **Color Coding**: Consistent block type colors with text labels
- **Responsive Design**: Works on various screen sizes

### Connection System Design
- **Directional Logic**: Start (output only) → Middle blocks (bidirectional) → End (input only)
- **Visual Clarity**: Connection handles are clearly visible and clickable
- **Smart Routing**: React Flow automatically routes connections to avoid overlaps