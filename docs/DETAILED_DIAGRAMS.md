# Detailed Architecture & Flow Diagrams

## 1. System Architecture - Layered View

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         PRESENTATION LAYER                             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                React Frontend Application                       │   │
│  │  ─────────────────────────────────────────────────────────────  │   │
│  │                                                                 │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐   │   │
│  │  │   App.tsx   │  │ MessageList  │  │  MessageInput      │   │   │
│  │  │             │  │              │  │                    │   │   │
│  │  │  • State    │  │ • Display    │  │ • Input field      │   │   │
│  │  │  • Routing  │  │   messages   │  │ • Send button      │   │   │
│  │  │  • Effects  │  │ • Render     │  │ • Event handlers   │   │   │
│  │  │             │  │   user msgs  │  │                    │   │   │
│  │  └─────────────┘  └──────────────┘  └────────────────────┘   │   │
│  │                                                                 │   │
│  │  ┌──────────────────┐  ┌──────────────────────────────────┐   │   │
│  │  │   ToolsList      │  │  chatAPI.ts (API Client)        │   │   │
│  │  │                  │  │                                  │   │   │
│  │  │ • List tools     │  │ • sendMessage()                 │   │   │
│  │  │ • Show schema    │  │ • getTools()                    │   │   │
│  │  │ • Descriptions   │  │ • checkHealth()                 │   │   │
│  │  │                  │  │ • HTTP interceptors             │   │   │
│  │  └──────────────────┘  └──────────────────────────────────┘   │   │
│  │                                                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ HTTP REST
                                    │ (CORS enabled)
                                    │
┌─────────────────────────────────────────────────────────────────────────┐
│                      APPLICATION LOGIC LAYER                           │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │              Express Server (server.ts)                         │   │
│  │  ─────────────────────────────────────────────────────────────  │   │
│  │                                                                 │   │
│  │  ┌────────────────────────────────────────────────────────┐   │   │
│  │  │         MCPClientService (Main Orchestrator)          │   │   │
│  │  │  ──────────────────────────────────────────────────   │   │   │
│  │  │                                                         │   │   │
│  │  │  Properties:                                           │   │   │
│  │  │  • mcp: Client (MCP SDK)                              │   │   │
│  │  │  • ollama: Ollama client                              │   │   │
│  │  │  • transport: StdioClientTransport                    │   │   │
│  │  │  • tools: Tool[] (cached tools)                       │   │   │
│  │  │  • isConnected: boolean                               │   │   │
│  │  │                                                         │   │   │
│  │  │  Methods:                                              │   │   │
│  │  │  • initialize() - Set up connections                 │   │   │
│  │  │  • processQuery() - Main agentic loop                │   │   │
│  │  │  • executeTool() - Call MCP tools                    │   │   │
│  │  │  • fetchHttpTools() - HTTP tool discovery            │   │   │
│  │  │                                                         │   │   │
│  │  └────────────────────────────────────────────────────────┘   │   │
│  │                                                                 │   │
│  │  ┌────────────────────────────────────────────────────────┐   │   │
│  │  │           HTTP Route Handlers                          │   │   │
│  │  │                                                         │   │   │
│  │  │  POST /api/chat                                        │   │   │
│  │  │  ├─ Extract message from request                       │   │   │
│  │  │  ├─ Call MCPClientService.processQuery()             │   │   │
│  │  │  └─ Return response JSON                              │   │   │
│  │  │                                                         │   │   │
│  │  │  GET /api/tools                                        │   │   │
│  │  │  └─ Return cached tools list                          │   │   │
│  │  │                                                         │   │   │
│  │  │  GET /health                                           │   │   │
│  │  │  └─ Return connection status                          │   │   │
│  │  │                                                         │   │   │
│  │  └────────────────────────────────────────────────────────┘   │   │
│  │                                                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
                    │                    │                    │
                    │                    │                    │
        ┌───────────┘                    │                    └────────────┐
        │                                │                                 │
        ▼                                ▼                                 ▼
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│  OLLAMA LLM SERVER   │      │   MCP CLIENT &       │      │  EXTERNAL CONFIG     │
│  (Port 11434)        │      │   PROTOCOL STACK     │      │  & ENVIRONMENT       │
├──────────────────────┤      ├──────────────────────┤      ├──────────────────────┤
│                      │      │                      │      │                      │
│ • Model inference    │      │ • StdioTransport    │      │ • .env file         │
│ • Tool calling       │      │ • Tool discovery    │      │ • OLLAMA_BASE_URL   │
│ • Response gen       │      │ • Tool execution    │      │ • MCP_SERVER_PATH   │
│ • Context mgmt       │      │ • Error handling    │      │ • MCP_SERVER_URL    │
│                      │      │ • Stdio/JSON-RPC    │      │ • MCP_USE_STDIO     │
│ Model:               │      │                      │      │                      │
│ llama3.2:3b          │      │ ┌──────────────────┐ │      └──────────────────────┘
│                      │      │ │ MCP Server       │ │
│                      │      │ │ (Python/Exec)    │ │
│                      │      │ │                  │ │
│                      │      │ │ • Playwright     │ │
│                      │      │ │ • Custom tools   │ │
│                      │      │ │ • Resources      │ │
│                      │      │ └──────────────────┘ │
│                      │      │                      │
└──────────────────────┘      └──────────────────────┘
```

---

## 2. Message Processing Flow - Detailed State Machine

```
START: User sends message "What tools are available?"
│
├─ [FRONTEND]
│  ├─ MessageInput captures text
│  ├─ ChatAPI.sendMessage() called
│  ├─ HTTP POST to /api/chat
│  └─ UI shows loading spinner
│
├─ [BACKEND - Express]
│  ├─ Request arrives at /api/chat route
│  ├─ Extract message: "What tools are available?"
│  └─ Call MCPClientService.processQuery()
│
├─ [BACKEND - MCPClientService.processQuery()]
│  │
│  ├─ BUILD OLLAMA SCHEMA
│  │  ├─ Convert tools to Ollama format:
│  │  │  └─ { type: "function", function: { name, description, parameters } }
│  │  └─ Create messages array with user query
│  │
│  ├─ ITERATION 1 (of max 5)
│  │  ├─ [SEND TO OLLAMA]
│  │  │  ├─ POST http://localhost:11434/api/chat
│  │  │  ├─ Body: { messages, tools, model: "llama3.2:3b" }
│  │  │  └─ Headers: standard JSON
│  │  │
│  │  ├─ [OLLAMA RESPONSE]
│  │  │  ├─ Parse response
│  │  │  └─ Check if tool_calls exist in response
│  │  │
│  │  ├─ IF no tool calls → response is final
│  │  │  └─ Response: "I have access to the following tools: ..."
│  │  │
│  │  └─ IF tool calls exist → execute tools
│  │     ├─ Tool 1: web_search(query="available tools")
│  │     ├─ Tool 2: code_execute(code="...")
│  │     └─ Collect tool outputs
│  │
│  ├─ ITERATION 2+ (if tools were called)
│  │  ├─ Add tool results to messages
│  │  ├─ Send back to Ollama
│  │  ├─ Check for more tool calls or final response
│  │  └─ Loop until final response or max iterations
│  │
│  └─ FINALIZE
│     ├─ Extract final response text
│     └─ Return to Express route
│
├─ [BACKEND - Express Response]
│  ├─ Format response: { response: "..." }
│  └─ Send HTTP 200 with JSON
│
├─ [FRONTEND - React]
│  ├─ Receive response data
│  ├─ Create assistant message object
│  ├─ Add to messages state
│  ├─ MessageList re-renders
│  ├─ Scroll to latest message
│  └─ Show message in chat UI
│
└─ END: User sees response in chat interface
```

---

## 3. Tool Execution Lifecycle

```
┌─────────────────────────────────────────────────┐
│  Ollama decides to call: search_web(            │
│    query="latest news"                          │
│  )                                              │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  Backend detects tool call in Ollama response   │
│  ├─ toolName: "search_web"                      │
│  └─ toolInput: { query: "latest news" }         │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  executeTool() validates and executes           │
│  ├─ Validate tool exists in cached tools        │
│  ├─ Validate input schema matches               │
│  └─ Call MCP client: mcp.callTool()            │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  MCP Client forwards to MCP Server via          │
│  StdioClientTransport                           │
│  ├─ Send JSON-RPC: tools/call method            │
│  ├─ Include tool name & parameters              │
│  └─ Wait for response                           │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  MCP Server processes request                   │
│  ├─ Route to appropriate tool handler           │
│  ├─ Execute tool logic (e.g., web search)       │
│  ├─ Collect results                             │
│  └─ Return via JSON-RPC response                │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  Backend receives tool result                   │
│  ├─ Extract content from MCP response           │
│  ├─ Format as: Tool output: "..."               │
│  └─ Add to messages history                     │
└──────────────┬──────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────────────┐
│  Loop back to Ollama with tool results          │
│  ├─ Include tool execution output               │
│  ├─ Ask Ollama to continue                      │
│  └─ May trigger more tool calls                 │
└──────────────┬──────────────────────────────────┘
               │
        ┌──────┴──────┐
        │             │
        ▼             ▼
   More tools?    No more tools?
        │             │
        ▼             ▼
   [Loop back]   [Final response]
```

---

## 4. Component Communication Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                       REACT COMPONENTS                           │
└──────────────────────────────────────────────────────────────────┘

                            App.tsx
                              │
                              ├─ State:
                              │  ├─ messages: ChatMessage[]
                              │  ├─ isLoading: boolean
                              │  ├─ showTools: boolean
                              │  └─ connectionStatus: enum
                              │
                              ├─ Effects:
                              │  ├─ useEffect: checkConnection()
                              │  └─ On mount: health check
                              │
                              ├─ Handlers:
                              │  └─ handleSendMessage(content)
                              │     └─ calls chatAPI.sendMessage()
                              │
                              ├─ Renders:
                              │  └─ Props passed to children
                              │
                    ┌─────────┼──────────┐
                    │         │          │
                    ▼         ▼          ▼
             MessageList   MessageInput  ToolsList
             (Read-only)   (Send msgs)   (Display)
             │             │             │
             │             │             │
    Displays │        Sends on          Shows │
    history │        Enter/Click        tools │
             │             │             │
             └──────┬──────┴─────┬───────┘
                    │
                    ▼
            chatAPI.ts (API Client)
                    │
    ┌───────────────┼───────────────┐
    │               │               │
    ▼               ▼               ▼
sendMessage()  getTools()      checkHealth()
│              │               │
POST /api/chat GET /api/tools GET /health
```

---

## 5. Data Flow: Request to Response

```
REQUEST PHASE
═════════════════════════════════════════════════════════════════

User Action
    ↓ (React event)
MessageInput.tsx
    ↓ (handleSendMessage)
chatAPI.sendMessage(text)
    ↓ (axios POST)
HTTP POST /api/chat
    ↓ (network)

Express Server Receives
    ↓
Route Handler
    ↓
MCPClientService.processQuery(query)
    ↓

PROCESSING PHASE
═════════════════════════════════════════════════════════════════

Create Ollama Schema
    ├─ tools: Tool[] → Ollama format
    └─ messages: [{ role, content }]
    ↓
Agentic Loop (while iteration < 5)
    │
    ├─ Call Ollama API
    │   ├─ POST /api/chat
    │   ├─ Send: { model, messages, tools }
    │   └─ Get: { message, content }
    │
    ├─ Parse Response
    │   ├─ Check for tool_calls
    │   ├─ Extract assistant message
    │   └─ Check for stop_reason
    │
    ├─ If tool_calls exist:
    │   ├─ executeTool() for each call
    │   ├─ Collect results
    │   ├─ Append to messages
    │   └─ Continue loop
    │
    └─ Else (no tool calls):
        └─ Break loop (final response)
    ↓
Return final response text
    ↓

RESPONSE PHASE
═════════════════════════════════════════════════════════════════

Express sends HTTP 200
    ↓ (network)
chatAPI receives response
    ↓
React handler processes
    ├─ Create ChatMessage object
    └─ setMessages([...messages, assistantMsg])
    ↓
React re-renders
    ├─ MessageList component updates
    └─ New message appears in UI
    ↓
Display to User
```

---

## 6. MCP Protocol Communication

```
┌─────────────────────────────────────────────────────────┐
│  STDIO-BASED MCP COMMUNICATION                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Backend (Node.js Process)                              │
│  ├─ Spawns MCP Server as child process                 │
│  │  └─ Command: python3 ./server.py                    │
│  │                                                      │
│  └─ Creates StdioClientTransport                       │
│     ├─ Connects to: child process stdin/stdout         │
│     └─ Protocol: JSON-RPC 2.0 over stdio               │
│                                                         │
│  Message Flow (JSON-RPC):                              │
│  ├─ Request:                                           │
│  │  {                                                  │
│  │    "jsonrpc": "2.0",                               │
│  │    "id": "req-123",                                │
│  │    "method": "tools/list",                         │
│  │    "params": {}                                    │
│  │  }                                                  │
│  │                                                      │
│  └─ Response:                                          │
│     {                                                  │
│       "jsonrpc": "2.0",                               │
│       "id": "req-123",                                │
│       "result": {                                     │
│         "tools": [                                    │
│           { "name": "tool1", ... },                  │
│           { "name": "tool2", ... }                   │
│         ]                                            │
│       }                                               │
│     }                                                  │
│                                                         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  HTTP-BASED MCP COMMUNICATION                           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Backend (Node.js Process)                              │
│  ├─ No child process needed                            │
│  └─ Direct HTTP requests to MCP Server                │
│     └─ Base URL: http://localhost:3000/mcp            │
│                                                         │
│  Message Flow (HTTP REST):                             │
│  ├─ Tools Discovery:                                   │
│  │  GET /mcp/tools                                    │
│  │  Response: { tools: [...] }                        │
│  │                                                      │
│  └─ Tool Execution:                                    │
│     POST /mcp/tools/call                              │
│     Body: {                                           │
│       "toolName": "tool1",                            │
│       "arguments": { "param": "value" }               │
│     }                                                  │
│     Response: { result: "..." }                       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 7. Error Handling Flow

```
Try
├─ Initialize MCP connection
├─ Call Ollama API
├─ Execute Tools
└─ Process Response

Catch
├─ MCP Connection Error
│  └─ Log error, continue without tools
├─ Ollama Unreachable
│  └─ Return error message to user
├─ Tool Execution Failed
│  ├─ Log tool error
│  └─ Add error to message, retry with Ollama
├─ Invalid Tool Input
│  ├─ Validate schema
│  └─ Return validation error
└─ Unexpected Error
   └─ Return generic error message

Finally
├─ Clean up resources
├─ Close connections if needed
└─ Ensure process doesn't hang
```

---

## 8. State Management Flow

```
┌─────────────────────────────────────────────────┐
│  APP STATE (React Component State)              │
├─────────────────────────────────────────────────┤
│                                                 │
│  messages: ChatMessage[]                        │
│  ├─ Updated: after each API response           │
│  ├─ Cleared: never (persistent in session)    │
│  └─ Used by: MessageList, scroll handlers      │
│                                                 │
│  isLoading: boolean                             │
│  ├─ Updated: when API call starts/ends         │
│  ├─ Used by: Show/hide spinner                 │
│  └─ Used by: Disable input during loading      │
│                                                 │
│  showTools: boolean                             │
│  ├─ Updated: toggle button click               │
│  └─ Used by: Conditionally render ToolsList   │
│                                                 │
│  connectionStatus: enum                         │
│  ├─ "connecting" → Initial state               │
│  ├─ "connected" → Health check passed          │
│  ├─ "error" → Connection failed                │
│  └─ Used by: Show status indicator             │
│                                                 │
└─────────────────────────────────────────────────┘
```
