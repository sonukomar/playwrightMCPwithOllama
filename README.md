# MCP Client

A full-stack application that combines the Model Context Protocol (MCP) with a chat-based AI interface. This project integrates multiple LLM providers (Ollama, OpenAI, Claude) and supports tool execution through MCP servers like Playwright.

## Project Overview

MCP Client is a TypeScript/React application that:

- **Connects to MCP servers** to access and execute external tools
- **Provides an AI-powered chat interface** through a React frontend
- **Supports multiple LLM providers** including Ollama, OpenAI, and Claude
- **Enables tool execution** with capabilities like browser automation via Playwright
- **Offers both CLI and Web UI** for interacting with MCP tools

## Tech Stack

### Backend

- **Node.js** with Express.js for the REST API
- **TypeScript** for type-safe development
- **@modelcontextprotocol/sdk** for MCP protocol implementation
- **Ollama** for local LLM inference
- **Playwright MCP** for browser automation capabilities

### Frontend

- **React** with TypeScript
- **Tailwind CSS** for styling
- **PostCSS** for CSS processing

## Project Structure

```
mcp_client/
├── index.ts                 # CLI entry point for MCP client
├── server.ts               # Express server and MCP service
├── package.json            # Backend dependencies
├── tsconfig.json           # TypeScript configuration
├── opencode.json           # MCP and tool configuration
│
├── ui/                     # React frontend application
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api/            # API client (chatAPI)
│   │   └── components/     # React components
│   │       ├── MessageList.tsx
│   │       ├── MessageInput.tsx
│   │       └── ToolsList.tsx
│   ├── package.json        # Frontend dependencies
│   └── tsconfig.json
│
├── build/                  # Compiled output
│   ├── index.js
│   ├── server.js
│   └── tests/
│
├── docs/                   # Documentation
│   ├── PROJECT_DOCUMENTATION.md
│   └── DETAILED_DIAGRAMS.md
│
├── specs/                  # Test specifications
│
└── seed.spec.ts           # Playwright seed test
```

## Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Ollama** (if using local LLM, available at [ollama.ai](https://ollama.ai))
- **Playwright** (for browser automation tests)

### Setup

1. **Clone the repository and install dependencies:**

```bash
npm install
npm run install-ui
```

2. **Configure environment variables:**

Create a `.env` file in the root directory:

```env
# Ollama configuration
OLLAMA_BASE_URL=http://localhost:11434
# Available models: llama3.2:3b, llama2, mistral, neural-chat, etc.

# MCP Server configuration
MCP_SERVER_PATH=./server.py
MCP_USE_STDIO=true

# LLM Provider (ollama, chatgpt, claude, hexaware)
LLM_PROVIDER=ollama

# Optional: For OpenAI integration
# OPENAI_API_KEY=your_key_here

# Optional: For Claude integration
# CLAUDE_API_KEY=your_key_here
```

3. **Start Ollama (if using local LLM):**

```bash
ollama serve
```

In another terminal, pull a model:

```bash
ollama pull llama3.2:3b
```

## Usage

### Development Mode

Run both backend and frontend in development:

```bash
npm run dev
```

Or run them separately:

```bash
# Terminal 1: Backend server
npm run dev:server

# Terminal 2: Frontend UI
npm run dev:ui
```

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm start
```

### CLI Usage

For direct command-line interaction with the MCP client:

```bash
npm run dev:server
```

Then use the interactive CLI to:

- Query the AI model
- List available tools
- Execute tools through the MCP protocol

## API Endpoints

### Chat Endpoint

**POST** `/api/chat`

Send a message and get an AI response with tool execution:

```json
{
  "message": "Your message here",
  "history": []
}
```

### Health Check

**GET** `/api/health`

Check server and MCP connection status

### Tools Endpoint

**GET** `/api/tools`

List all available tools from connected MCP servers

## Features

### Multi-Provider LLM Support

- **Ollama**: Local, privacy-focused LLM inference
- **OpenAI**: GPT models with API key
- **Claude**: Anthropic's Claude models
- **Hexaware**: Custom provider option

### Tool Execution

- Discover available tools from MCP servers
- Execute tools through natural language
- View tool results in the chat interface

### Browser Automation

- Playwright MCP integration for web automation
- Browser testing and interaction capabilities

## Configuration

### opencode.json

The `opencode.json` file configures:

- MCP server connections
- Available tools and agents
- Tool permissions and mapping
- Custom agent configurations

### Example MCP Server Setup

```json
{
  "mcp": {
    "playwright-test": {
      "type": "local",
      "command": ["npx", "playwright", "run-test-mcp-server"],
      "enabled": true
    }
  }
}
```

## Scripts

| Script                 | Description                        |
| ---------------------- | ---------------------------------- |
| `npm run build`        | Build both backend and frontend    |
| `npm run build:server` | Build backend only                 |
| `npm run build:ui`     | Build frontend only                |
| `npm start`            | Start production server            |
| `npm run dev:server`   | Start backend in development mode  |
| `npm run dev:ui`       | Start frontend in development mode |
| `npm run dev`          | Start both in development mode     |
| `npm run install-ui`   | Install frontend dependencies      |

## Testing

Playwright tests are configured in the project. Run tests with:

```bash
npm run test
```

Test files are located in the `build/tests/` directory.

## Documentation

- **[PROJECT_DOCUMENTATION.md](./docs/PROJECT_DOCUMENTATION.md)** - Comprehensive project documentation
- **[DETAILED_DIAGRAMS.md](./docs/DETAILED_DIAGRAMS.md)** - Architecture and flow diagrams
- **[specs/README.md](./specs/README.md)** - Test specifications

## Contributing

1. Create a feature branch from `main`
2. Make your changes
3. Commit with clear messages
4. Push and create a pull request

## Environment Variables Reference

| Variable          | Default                  | Description                 |
| ----------------- | ------------------------ | --------------------------- |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL           |
| `LLM_PROVIDER`    | `ollama`                 | Active LLM provider         |
| `MCP_SERVER_PATH` | `./server.py`            | Path to MCP server          |
| `MCP_USE_STDIO`   | `false`                  | Use stdio transport for MCP |
| `OPENAI_API_KEY`  | -                        | OpenAI API key              |
| `CLAUDE_API_KEY`  | -                        | Claude API key              |

## Troubleshooting

### Ollama Connection Issues

- Ensure Ollama is running: `ollama serve`
- Check `OLLAMA_BASE_URL` in `.env`
- Verify model is pulled: `ollama pull llama3.2:3b`

### MCP Server Connection

- Verify MCP_SERVER_PATH points to correct server
- Check server permissions and executability
- Review console logs for specific error messages

### Frontend Build Issues

- Clear `node_modules`: `rm -rf node_modules ui/node_modules`
- Reinstall: `npm install && npm run install-ui`
- Clear build cache: `rm -rf build ui/build`

## License

ISC

## Author

Sonu Kumar

---

For more information, refer to the [Model Context Protocol documentation](https://modelcontextprotocol.io/).

# playwrightMCPwithOllama
