# MCP Client Project Documentation

## Overview

This is a **Model Context Protocol (MCP) Client** application that integrates with **Ollama LLM** and **MCP servers** to provide an intelligent chat interface with tool integration capabilities. The architecture consists of a Node.js backend server and a React frontend application.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                      USER INTERFACE LAYER                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │            React Frontend (ui/src/)                          │  │
│  │  ─────────────────────────────────────────────────────────   │  │
│  │  • App.tsx (Main component, state management)                │  │
│  │  • MessageList.tsx (Display conversation history)           │  │
│  │  • MessageInput.tsx (User input handling)                   │  │
│  │  • ToolsList.tsx (Display available tools)                 │  │
│  │  • chatAPI.ts (API client for backend communication)        │  │
│  │                                                              │  │
│  │  Technologies: React 18, TypeScript, Tailwind CSS, Axios   │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│                         HTTP / REST API                            │
│                      (localhost:3001)                              │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                     APPLICATION SERVER LAYER                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │         Express.js Server (server.ts)                        │  │
│  │  ─────────────────────────────────────────────────────────   │  │
│  │  • MCPClientService (Main orchestration class)              │  │
│  │  • Tool Discovery & Execution                              │  │
│  │  • Chat Processing Logic                                   │  │
│  │  • LLM Communication Management                            │  │
│  │                                                              │  │
│  │  Routes:                                                    │  │
│  │  • POST /api/chat - Send message & get response           │  │
│  │  • GET /api/tools - Retrieve available tools              │  │
│  │  • GET /health - Check connection status                  │  │
│  │                                                              │  │
│  │  Technologies: Express, TypeScript, CORS                   │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│          ↙                      │                      ↘           │
│                                 │                                  │
│   ┌────────────────┐  ┌─────────────────┐  ┌──────────────────┐  │
│   │   Ollama LLM   │  │   MCP Client    │  │ MCP Server Tools │  │
│   │                │  │   & Transport   │  │                  │  │
│   │ (localhost:    │  │                 │  │ (Stdio/HTTP)     │  │
│   │  11434)        │  │ • StdioTransport│  │                  │  │
│   │                │  │ • Tool Calling  │  │ • Tool 1         │  │
│   │ Model:         │  │ • Response      │  │ • Tool 2         │  │
│   │ llama3.2:3b    │  │   Processing    │  │ • Tool 3...      │  │
│   └────────────────┘  └─────────────────┘  └──────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                        EXTERNAL SERVICES                            │
├─────────────────────────────────────────────────────────────────────┤
│  • Ollama Server (LLM inference)                                    │
│  • MCP Servers (Tool providers - Playwright, etc.)                 │
│  • Environment Variables (.env configuration)                       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER SENDS MESSAGE                          │
└────────────────────┬────────────────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────┐
        │  React App (MessageInput)   │
        │  Captures user text input   │
        └─────────┬──────────────────┘
                  │
                  ▼ POST /api/chat
        ┌────────────────────────────┐
        │   Express Server Receives   │
        │   Message via REST API      │
        └─────────┬──────────────────┘
                  │
                  ▼
        ┌────────────────────────────┐
        │  MCPClientService.process  │
        │  Query() Method            │
        └─────────┬──────────────────┘
                  │
         ┌────────┴────────┐
         │                 │
         ▼                 ▼
  ┌────────────────┐  ┌──────────────────┐
  │  Build Ollama  │  │ List Available    │
  │  Tool Schema   │  │ Tools from MCP    │
  │  & Messages    │  │ Server            │
  └────────┬───────┘  └────────┬─────────┘
           │                   │
           └──────────┬────────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │   Send to Ollama LLM       │
        │   with Tool Information    │
        │   (Agentic Loop Start)     │
        └─────────┬──────────────────┘
                  │
                  ▼
        ┌────────────────────────────┐
        │  Ollama Generates Response │
        │  (May include tool calls)  │
        └─────────┬──────────────────┘
                  │
        ┌─────────▼──────────┐
        │  Does response     │
        │  include tool      │
        │  calls?            │
        └────┬──────────┬────┘
             │ YES      │ NO
             ▼          ▼
        ┌─────────┐  ┌──────────────────┐
        │ Execute │  │ Return final      │
        │ Tools   │  │ response to user  │
        │via MCP  │  │                   │
        └────┬────┘  └────────┬─────────┘
             │                │
             ▼                ▼
        ┌─────────┐  ┌──────────────────┐
        │ Add tool│  │ Send response     │
        │ results │  │ via REST API      │
        │ to msgs │  │ to React App      │
        └────┬────┘  └────────┬─────────┘
             │                │
             ▼                │
        ┌─────────────────┐   │
        │ Loop back to    │   │
        │ Ollama (max 5   │   │
        │ iterations)     │   │
        └────┬────────────┘   │
             │                │
             └────────┬───────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │  React App Receives & Displays│
        │  Response in MessageList    │
        └────────────────────────────┘
```

---

## System Components

### Frontend (React + TypeScript)

| Component            | Purpose                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| **App.tsx**          | Main application component managing state (messages, loading, tools visibility) and connection status |
| **MessageList.tsx**  | Displays conversation history with user and assistant messages                                        |
| **MessageInput.tsx** | Input field for user queries with send functionality                                                  |
| **ToolsList.tsx**    | Shows available tools from MCP servers                                                                |
| **chatAPI.ts**       | API client handling HTTP requests to backend                                                          |

### Backend (Node.js + Express)

| Component              | Purpose                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MCPClientService**   | Main orchestration class that manages: <br>• MCP client connections (Stdio or HTTP)<br>• Tool discovery and caching<br>• Agentic loop implementation<br>• Tool execution via MCP<br>• LLM integration with Ollama |
| **server.ts**          | Express server setup with CORS and API routes                                                                                                                                                                     |
| **Ollama Integration** | LLM inference for generating responses and tool recommendations                                                                                                                                                   |
| **MCP Transport**      | StdioClientTransport for communicating with MCP servers                                                                                                                                                           |

### External Services

| Service        | Role                             | Configuration                                              |
| -------------- | -------------------------------- | ---------------------------------------------------------- |
| **Ollama**     | Local LLM inference engine       | Base URL: `http://localhost:11434`<br>Model: `llama3.2:3b` |
| **MCP Server** | Tool provider (Playwright, etc.) | Path or HTTP URL configurable via env vars                 |

---

## API Endpoints

### Backend Server (Port 3001)

```
POST /api/chat
├─ Request:  { message: string }
└─ Response: { response: string }

GET /api/tools
└─ Response: { tools: Tool[] }

GET /health
└─ Response: { status: string, mcp_connected: boolean }
```

---

## Technology Stack

### Frontend

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Markdown** - Display formatted responses

### Backend

- **Node.js** - Runtime
- **Express 4** - Web framework
- **TypeScript** - Type safety
- **Ollama SDK** - LLM integration
- **MCP SDK** (@modelcontextprotocol/sdk) - Tool protocol client
- **Playwright MCP** - Browser automation tools (optional)

### Development Tools

- **ts-node** - TypeScript execution
- **Tailwind CSS** - Utility-first CSS
- **PostCSS** - CSS processing

---

## Environment Configuration

Create a `.env` file in the root directory:

```env
# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434

# MCP Server Configuration
MCP_SERVER_PATH=./server.py              # Path to MCP server script
# OR
MCP_SERVER_URL=http://localhost:3000/mcp  # HTTP MCP server URL

# Optional
MCP_USE_STDIO=false                      # Use stdio-based transport
```

---

## Project Structure

```
mcp_client/
├── server.ts              # Express server & MCPClientService
├── index.ts              # CLI client (alternative interface)
├── package.json          # Backend dependencies
├── tsconfig.json         # TypeScript config
├── build/               # Compiled JavaScript
│   ├── server.js
│   └── index.js
├── run-mcp.sh           # Shell script for running MCP server
│
└── ui/                  # React Frontend
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── App.tsx              # Main component
    │   ├── index.tsx            # React entry point
    │   ├── index.css            # Global styles
    │   ├── api/
    │   │   └── chatAPI.ts       # API client
    │   └── components/
    │       ├── MessageList.tsx
    │       ├── MessageInput.tsx
    │       └── ToolsList.tsx
    ├── package.json             # Frontend dependencies
    ├── tsconfig.json
    ├── tailwind.config.js
    └── postcss.config.mjs
```

---

## Workflow & Interaction Flow

### 1. **Initialization Phase**

```
Server Startup
    ↓
Express Server Starts (Port 3001)
    ↓
MCPClientService Initializes
    ↓
Connect to MCP Server (Stdio or HTTP)
    ↓
Discover Available Tools
    ↓
Server Ready for Requests
```

### 2. **Chat Interaction Phase**

```
User Sends Message
    ↓
React Frontend → POST /api/chat
    ↓
Backend Receives Message
    ↓
Prepare Tool Definitions
    ↓
Send to Ollama with Tools
    ↓
Agentic Loop (Max 5 iterations):
  • Ollama generates response/tool call
  • If tool call: Execute via MCP
  • Add results to message history
  • Loop back if needed
    ↓
Return Final Response
    ↓
React Frontend Displays Message
```

### 3. **Tool Execution Phase**

```
Tool Call from Ollama
    ↓
Validate Tool Name & Parameters
    ↓
Execute via MCP Server
    ↓
Get Tool Output
    ↓
Add to Message History
    ↓
Send Back to Ollama
```

---

## Key Features

✅ **Agentic Chat** - LLM can autonomously decide when to use tools
✅ **Tool Integration** - Seamlessly integrate MCP servers and their tools
✅ **Multiple Transport Options** - Stdio or HTTP-based MCP connections
✅ **Streaming Support** - Real-time feedback from tools
✅ **Rich UI** - Chat interface with markdown support
✅ **Health Monitoring** - Connection status checking
✅ **Error Handling** - Graceful error recovery

---

## Running the Application

### Setup

```bash
# Install dependencies
npm install
npm run install-ui

# Build
npm run build

# Or for development
npm run dev
```

### Start Services

```bash
# Terminal 1: Start Ollama
ollama serve

# Terminal 2: Start MCP Server
bash run-mcp.sh

# Terminal 3: Start Application
npm run dev
# or
npm run dev:server    # Backend only
npm run dev:ui        # Frontend only
```

### Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Ollama**: http://localhost:11434

---

## Data Models

### ChatMessage

```typescript
interface ChatMessage {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: Date;
}
```

### Tool

```typescript
interface Tool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}
```

---

## Connection Flow Diagram

```
┌──────────────────────────────────────┐
│    React App (Port 3000)             │
│  • User sends message                │
│  • Displays conversation             │
└────────────┬─────────────────────────┘
             │ HTTP/REST
             │ (Axios)
             ▼
┌──────────────────────────────────────┐
│  Express Server (Port 3001)          │
│  • Receives /api/chat requests       │
│  • Manages sessions                  │
└────────┬────────────────┬────────────┘
         │                │
         │ gRPC/JSON-RPC  │ HTTP
         │ (Stdio)        │
         ▼                ▼
  ┌────────────────┐  ┌──────────────┐
  │ MCP Server     │  │ HTTP MCP     │
  │ (Python)       │  │ Server       │
  │                │  │              │
  │ • Tools        │  │ • Tools      │
  │ • Resources    │  │ • Resources  │
  └────────┬───────┘  └────────┬─────┘
           │                   │
           └─────────┬─────────┘
                     │
                     ▼
        ┌──────────────────────────┐
        │  Ollama (Port 11434)     │
        │  LLM Inference Engine    │
        │  Model: llama3.2:3b      │
        └──────────────────────────┘
```

---

## Error Handling Strategy

| Scenario                     | Handling                                   |
| ---------------------------- | ------------------------------------------ |
| MCP Server Connection Failed | Logs error, continues without tools        |
| Tool Execution Failed        | Catches error, returns error message       |
| Ollama Unavailable           | Returns connection error to user           |
| Invalid Tool Input           | Validates schema, returns validation error |
| Max Iterations Reached       | Returns best available response            |

---

## Performance Considerations

- **Tool Caching**: Tools are cached after first discovery
- **Agentic Loop**: Limited to 5 iterations to prevent infinite loops
- **Async Operations**: All I/O operations are non-blocking
- **Memory Management**: Proper cleanup of resources on disconnect

---

## Future Enhancements

1. **Message Persistence** - Save chat history to database
2. **User Authentication** - Add user management
3. **Tool Parameter Validation** - Enhanced schema validation
4. **Streaming Responses** - Real-time response streaming
5. **Tool Custom Handlers** - Support for custom tool implementations
6. **Multi-Session Support** - Handle multiple concurrent chats
7. **Analytics** - Track tool usage and performance metrics

---

## Troubleshooting

### "Failed to connect to MCP server"

- Ensure MCP server is running
- Check `MCP_SERVER_PATH` environment variable
- Verify server is accessible via Stdio or HTTP

### "Ollama connection error"

- Verify Ollama is running: `ollama serve`
- Check `OLLAMA_BASE_URL` configuration
- Ensure model is downloaded: `ollama pull llama3.2:3b`

### "No tools found"

- Verify MCP server exports tools correctly
- Check `/api/tools` endpoint returns tools
- Review MCP server logs for errors

### "React app can't reach backend"

- Verify Express server is running on port 3001
- Check CORS configuration is enabled
- Ensure proxy in React package.json is correct
