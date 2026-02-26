import express from "express";
import cors from "cors";
import { Ollama } from "ollama";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OLLAMA_MODEL = "llama3.2:3b-instruct-q8_0";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const MCP_USE_STDIO = process.env.MCP_USE_STDIO === "true";
const MCP_SERVER_URL = process.env.MCP_SERVER_URL || ""; // Only use if explicitly set
const MCP_SERVER_PATH = process.env.MCP_SERVER_PATH || "./server.py";
const DEFAULT_LLM_PROVIDER = process.env.LLM_PROVIDER || "ollama"; // "ollama", "chatgpt", "claude"
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY || "";
class MCPClientService {
    mcp;
    ollama = null;
    llmContext;
    transport = null;
    tools = [];
    isConnected = false;
    constructor(llmProvider = DEFAULT_LLM_PROVIDER) {
        this.llmContext = this.initializeLLM(llmProvider);
        this.mcp = new Client({
            name: "MCP Chat Client",
            version: "1.0.0",
        });
    }
    initializeLLM(provider) {
        switch (provider.toLowerCase()) {
            case "ollama":
                this.ollama = new Ollama({ host: OLLAMA_BASE_URL });
                console.log(`🦙 Initialized Ollama LLM (${OLLAMA_MODEL})`);
                return {
                    type: "ollama",
                    model: OLLAMA_MODEL,
                };
            case "chatgpt":
                if (!OPENAI_API_KEY) {
                    throw new Error("OPENAI_API_KEY environment variable is required for ChatGPT");
                }
                console.log("🤖 Initialized ChatGPT LLM (gpt-4)");
                return {
                    type: "chatgpt",
                    model: "gpt-4",
                    apiKey: OPENAI_API_KEY,
                };
            case "hexaware":
                console.log("🧠 Initialized Hexaware LLM");
                return {
                    type: "hexaware",
                    model: "hexaware-llm",
                };
            case "claude":
                if (!CLAUDE_API_KEY) {
                    throw new Error("CLAUDE_API_KEY environment variable is required for Claude");
                }
                console.log("🧠 Initialized Claude LLM (claude-3-opus)");
                return {
                    type: "claude",
                    model: "claude-3-opus-20240229",
                    apiKey: CLAUDE_API_KEY,
                };
            default:
                throw new Error(`Unknown LLM provider: ${provider}. Supported: ollama, chatgpt, claude`);
        }
    }
    getLLMContext() {
        return this.llmContext;
    }
    setLLMProvider(provider) {
        this.llmContext = this.initializeLLM(provider);
        console.log(`✅ Switched to ${provider} LLM provider`);
    }
    async initialize() {
        try {
            // Check if we're connecting to an HTTP MCP server
            if (MCP_SERVER_URL &&
                (MCP_SERVER_URL.startsWith("http://") ||
                    MCP_SERVER_URL.startsWith("https://"))) {
                console.log(`Connecting to HTTP MCP server at ${MCP_SERVER_URL}...`);
                // For HTTP servers, we'll make direct HTTP requests instead of using transport
                // The tools will be fetched via direct HTTP calls
                this.isConnected = true;
                await this.fetchHttpTools();
            }
            else {
                // Use stdio-based transport
                let command;
                let args;
                if (MCP_USE_STDIO) {
                    // Pass through stdio - expect piped input
                    command = "cat";
                    args = [];
                    console.log("⚠️  MCP_USE_STDIO mode: Expecting piped MCP server input");
                }
                else {
                    const serverScriptPath = MCP_SERVER_PATH;
                    const isJs = serverScriptPath.endsWith(".js");
                    const isPy = serverScriptPath.endsWith(".py");
                    const isSh = serverScriptPath.endsWith(".sh");
                    if (isJs) {
                        command = process.execPath;
                        args = [serverScriptPath];
                    }
                    else if (isPy) {
                        command = process.platform === "win32" ? "python" : "python3";
                        args = [serverScriptPath];
                    }
                    else if (isSh) {
                        command = "bash";
                        args = [serverScriptPath];
                    }
                    else {
                        // Assume it's directly executable (has shebang)
                        command = serverScriptPath;
                        args = [];
                    }
                    console.log(`Spawning MCP server from ${serverScriptPath}...`);
                }
                this.transport = new StdioClientTransport({
                    command,
                    args,
                });
                await this.mcp.connect(this.transport);
                this.isConnected = true;
                const toolsResult = await this.mcp.listTools();
                this.tools = toolsResult.tools.map((tool) => ({
                    name: tool.name,
                    description: tool.description || "",
                    input_schema: tool.inputSchema,
                }));
            }
            console.log("✅ MCP Client initialized with tools:", this.tools.map(({ name }) => name));
        }
        catch (e) {
            console.error("Failed to initialize MCP client:", e);
            throw e;
        }
    }
    async fetchHttpTools() {
        try {
            const response = await fetch(`${MCP_SERVER_URL.replace("/mcp", "")}/tools`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            const data = (await response.json());
            this.tools = (data.tools || []).map((tool) => ({
                name: tool.name,
                description: tool.description || "",
                input_schema: tool.inputSchema || {},
            }));
        }
        catch (e) {
            console.warn("Failed to fetch tools from HTTP MCP server:", e);
            this.tools = [];
        }
    }
    async executeTool(toolName, toolInput) {
        try {
            const result = await this.mcp.callTool({
                name: toolName,
                arguments: toolInput,
            });
            const content = result.content;
            if (content && content.length > 0) {
                return content.map((item) => item.text || "").join("\n");
            }
            return "Tool executed successfully";
        }
        catch (e) {
            console.error(`Error executing tool ${toolName}:`, e);
            throw e;
        }
    }
    async processQuery(query) {
        // Only Ollama supports tool calling in this implementation
        if (this.llmContext.type !== "ollama") {
            return await this.processQueryWithoutTools(query);
        }
        return await this.processQueryWithTools(query);
    }
    async processQueryWithTools(query) {
        // Convert to Ollama format
        const ollamaTools = this.tools.map((tool) => ({
            type: "function",
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.input_schema, // MCP uses JSON Schema format
            },
        }));
        try {
            console.log(`\n📝 Processing query: "${query}"`);
            const toolsDocs = this.getToolsDocumentation();
            console.log(`Tools documentation:\n${toolsDocs}\n`);
            // Build system prompt with available tools
            let systemPrompt = "You are a helpful assistant. Use available tools to answer questions when needed.";
            const messages = [
                {
                    role: "system",
                    content: `You are an expert assistant with these tools:\n${toolsDocs}\nOnly use the CALL_TOOL format described. Do not explain the tool; just call it.`,
                },
                { role: "user", content: query },
            ];
            let maxIterations = 5;
            let iteration = 0;
            let lastToolCalls = new Set();
            while (iteration < maxIterations) {
                iteration++;
                console.log(`\n[Iteration ${iteration}] Sending to Ollama...`);
                console.log(`Messages:\n${JSON.stringify(messages, null, 2)}\n`);
                if (!this.ollama) {
                    throw new Error("Ollama instance not initialized");
                }
                const response = await this.ollama.chat({
                    model: this.llmContext.model,
                    messages,
                    stream: false,
                    tools: ollamaTools.length > 0 ? ollamaTools : undefined,
                });
                const assistantMessage = response.message;
                console.log(`Assistant response:\n${JSON.stringify(assistantMessage, null, 2)}\n`);
                // Check if the assistant's response has tool calls
                if (assistantMessage.tool_calls &&
                    assistantMessage.tool_calls.length > 0) {
                    // Check if we're in an infinite loop of the same tool calls
                    const currentToolCalls = new Set(assistantMessage.tool_calls.map((tc) => tc.function.name));
                    const toolCallsStr = Array.from(currentToolCalls).sort().join(",");
                    if (lastToolCalls.has(toolCallsStr)) {
                        console.warn("⚠️  Model is repeating the same tool calls. Returning last response.");
                        return assistantMessage.content || "Tool execution completed";
                    }
                    lastToolCalls = currentToolCalls;
                    // Add assistant message with tool calls to conversation
                    messages.push({
                        role: "assistant",
                        content: assistantMessage.content || "",
                    });
                    // Execute each tool call
                    const toolResults = [];
                    for (const toolCall of assistantMessage.tool_calls) {
                        console.log(`\n🔧 Executing tool: ${toolCall.function.name}`);
                        console.log(`   Arguments: ${JSON.stringify(toolCall.function.arguments)}`);
                        try {
                            const toolResult = await this.executeTool(toolCall.function.name, toolCall.function.arguments || {});
                            console.log(`   Result: ${toolResult}`);
                            toolResults.push({
                                tool_name: toolCall.function.name,
                                role: "tool",
                                content: toolResult,
                            });
                        }
                        catch (toolError) {
                            console.error(`   Error: ${toolError}`);
                            toolResults.push({
                                tool_name: toolCall.function.name,
                                role: "tool",
                                content: `Error executing tool: ${toolError}`,
                            });
                        }
                    }
                    // Add tool results to messages - properly formatted for Ollama
                    for (const result of toolResults) {
                        messages.push({
                            role: "tool",
                            content: result.content,
                        });
                    }
                    // Continue the loop to get the next response from the assistant
                    continue;
                }
                else {
                    // No tool calls, return the assistant's response
                    const finalResponse = assistantMessage.content || "No response generated";
                    console.log(`\n✅ Final response: ${finalResponse}`);
                    return finalResponse;
                }
            }
            return "Unable to process query after maximum iterations";
        }
        catch (e) {
            console.error("Error processing query:", e);
            throw e;
        }
    }
    async processQueryWithoutTools(query) {
        try {
            console.log(`\n📝 Processing query with ${this.llmContext.type}: "${query}"`);
            if (this.llmContext.type === "chatgpt") {
                return await this.processWithChatGPT(query);
            }
            else if (this.llmContext.type === "claude") {
                return await this.processWithClaude(query);
            }
            throw new Error(`Unknown LLM provider: ${this.llmContext.type}`);
        }
        catch (e) {
            console.error("Error processing query:", e);
            throw e;
        }
    }
    async processWithChatGPT(query) {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${this.llmContext.apiKey}`,
            },
            body: JSON.stringify({
                model: this.llmContext.model,
                messages: [
                    {
                        role: "system",
                        content: "You are a helpful assistant.",
                    },
                    {
                        role: "user",
                        content: query,
                    },
                ],
                temperature: 0.7,
            }),
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`ChatGPT API error: ${response.status} - ${error}`);
        }
        const data = (await response.json());
        const content = data.choices?.[0]?.message?.content || "No response generated";
        console.log(`\n✅ ChatGPT response: ${content}`);
        return content;
    }
    async processWithClaude(query) {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.llmContext.apiKey || "",
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: this.llmContext.model,
                max_tokens: 2048,
                messages: [
                    {
                        role: "user",
                        content: query,
                    },
                ],
            }),
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Claude API error: ${response.status} - ${error}`);
        }
        const data = (await response.json());
        const content = data.content?.[0]?.text || "No response generated";
        console.log(`\n✅ Claude response: ${content}`);
        return content;
    }
    /**
     * Reads the markdown file and returns it as a string
     */
    getToolsDocumentation() {
        try {
            const mdPath = path.resolve(__dirname, "./agent_test_play_wright.md");
            return fs.readFileSync(mdPath, "utf-8");
        }
        catch (err) {
            console.error("Could not read tools documentation:", err);
            return "";
        }
    }
    /**
     * Main processing loop using the Markdown + Regex approach
     */
    async processQueryWithMarkdown(query) {
        const ollamaTools = this.tools.map((tool) => ({
            type: "function",
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.input_schema, // MCP uses JSON Schema format
            },
        }));
        const toolsDoc = this.getToolsDocumentation();
        const messages = [
            {
                role: "system",
                content: `You are an expert assistant with these tools:\n${toolsDoc}\nOnly use the CALL_TOOL format described. Do not explain the tool; just call it.`,
            },
            { role: "user", content: query },
        ];
        console.log(`\n📝 Processing query with Markdown approach: "${query}"`);
        console.log(`Initial messages:\n${JSON.stringify(messages, null, 2)}\n`);
        let iteration = 0;
        while (iteration < 5) {
            iteration++;
            const response = await this.ollama.chat({
                model: this.llmContext.model,
                messages,
                tools: ollamaTools.length > 0 ? ollamaTools : undefined,
            });
            const content = response.message.content;
            // Look for the CALL_TOOL pattern in the text response
            const toolCallMatch = content.match(/CALL_TOOL:\s*({.*})/);
            console.log("toolCallMatch:", toolCallMatch);
            console.log(`Assistant response:\n${content}\n`);
            if (toolCallMatch) {
                try {
                    const { name, arguments: args } = JSON.parse(toolCallMatch[1]);
                    console.log(`🔧 Detected call for: ${name}`);
                    // Execute tool (logic from your existing executeTool method)
                    const result = await this.executeTool(name, args);
                    // Feed result back into the conversation
                    messages.push({ role: "assistant", content });
                    messages.push({ role: "user", content: `TOOL_RESULT: ${result}` });
                    continue;
                }
                catch (e) {
                    return `Error parsing tool call: ${e}`;
                }
            }
            console.log(`\n✅ Final response after ${iteration} iterations: ${content}`);
            // No more tool calls found, return final text
            return content;
        }
        return "Reached maximum iterations.";
    }
    getTools() {
        return this.tools;
    }
    getConnectionStatus() {
        return this.isConnected;
    }
    async disconnect() {
        if (this.transport) {
            await this.transport.close();
            this.isConnected = false;
        }
    }
}
const app = express();
const PORT = process.env.PORT || 3001;
// Middleware
app.use(cors());
app.use(express.json());
// Initialize MCP Client Service
let mcpService = new MCPClientService(DEFAULT_LLM_PROVIDER);
let serviceInitialized = false;
// Initialize service on startup
async function initializeService() {
    try {
        await mcpService.initialize();
        serviceInitialized = true;
        console.log("✅ MCP service initialized successfully");
    }
    catch (e) {
        console.warn("⚠️  MCP service not available (server not found or failed to start)");
        console.warn("Chat will still work, but MCP tools won't be available");
        serviceInitialized = false;
        // Don't exit - server can still run without MCP
    }
}
// Code for hexaware LLM provider - this is a placeholder and should be replaced with actual API calls to Hexaware's LLM when available
const AZURE_API_KEY = process.env.AZURE_OPENAI_KEY;
const AZURE_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT;
const AZURE_DEPLOYMENT = process.env.AZURE_OPENAI_DEPLOYMENT;
if (!AZURE_API_KEY || !AZURE_ENDPOINT || !AZURE_DEPLOYMENT) {
    console.warn("Warning: Missing Azure OpenAI environment variables. See .env.example");
}
/**
 * Builds the complete URL for Azure OpenAI chat completions API.
 * @returns {string} The Azure OpenAI chat completions endpoint URL
 */
function buildAzureChatUrl() {
    const apiVersion = process.env.AZURE_OPENAI_API_VERSION || "2024-02-01";
    const deploymentName = AZURE_DEPLOYMENT;
    return `${AZURE_ENDPOINT}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;
}
// app.post("/api/chat", async (req, res) => {
//   try {
//     if (!AZURE_API_KEY) {
//       return res.status(500).json({ error: "Azure API key not configured" });
//     }
//     console.log("[proxy] /api/chat", req.method, req.headers["content-type"]);
//     console.log("[proxy] Request body:", req.body);
//     console.log(
//       `[proxy] Using Azure endpoint: ${AZURE_ENDPOINT}, deployment: ${AZURE_DEPLOYMENT}`,
//     );
//     const { message } = req.body;
//     if (!message)
//       return res.status(400).send("Missing `messages` in request body");
//     const url = buildAzureChatUrl();
//     console.log("[proxy] Calling Azure at:", url);
//     const payload = {
//       message,
//       max_tokens: 2000,
//       temperature: 0.7,
//     };
//     console.log("[proxy] Azure response status:", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         "api-key": AZURE_API_KEY,
//       },
//       body: JSON.stringify(payload),
//     });
//     const azureRes = await fetch(url, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         "api-key": AZURE_API_KEY,
//       },
//       body: JSON.stringify(payload),
//     });
//     const text = await azureRes.text();
//     if (!azureRes.ok) {
//       console.error("[proxy] Azure returned", azureRes.status, text);
//       return res
//         .status(azureRes.status)
//         .json({ status: azureRes.status, body: text });
//     }
//     // try to parse JSON response from Azure
//     try {
//       const data = JSON.parse(text);
//       res.status(azureRes.status).json(data);
//     } catch (e) {
//       // non-JSON response
//       res.status(azureRes.status).send(text);
//     }
//   } catch (err) {
//     console.error("Proxy error:", err);
//     const errorMessage = err instanceof Error ? err.message : String(err);
//     res.status(500).json({ error: errorMessage });
//   }
// });
// Routes
app.get("/health", (req, res) => {
    const llmContext = mcpService.getLLMContext();
    res.json({
        status: "ok",
        mcp_connected: mcpService.getConnectionStatus(),
        llm_provider: llmContext.type,
        llm_model: llmContext.model,
    });
});
app.get("/api/llm-info", (req, res) => {
    const llmContext = mcpService.getLLMContext();
    res.json({
        provider: llmContext.type,
        model: llmContext.model,
    });
});
app.post("/api/llm-switch", (req, res) => {
    try {
        const { provider } = req.body;
        if (!provider || !["ollama", "chatgpt", "claude"].includes(provider)) {
            res.status(400).json({
                error: "Provider must be one of: ollama, chatgpt, claude",
            });
            return;
        }
        // Reinitialize with new provider
        mcpService = new MCPClientService(provider);
        const llmContext = mcpService.getLLMContext();
        res.json({
            message: `Switched to ${provider} LLM provider`,
            provider: llmContext.type,
            model: llmContext.model,
        });
    }
    catch (e) {
        console.error("Error switching LLM provider:", e);
        res.status(500).json({ error: `Failed to switch provider: ${e}` });
    }
});
app.get("/api/tools", (req, res) => {
    try {
        const tools = mcpService.getTools();
        res.json({ tools });
    }
    catch (e) {
        res.status(500).json({ error: "Failed to fetch tools" });
    }
});
app.post("/api/chat", async (req, res) => {
    try {
        const { message } = req.body;
        if (!message || typeof message !== "string") {
            res.status(400).json({ error: "Message is required" });
            return;
        }
        const response = await mcpService.processQuery(message);
        res.json({ response });
    }
    catch (e) {
        console.error("Chat error:", e);
        res.status(500).json({ error: "Failed to process message" });
    }
});
// Serve static files from build directory (for React app)
app.use(express.static(path.join(__dirname, "../ui/build")));
// Fallback to React app
app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../ui/build/index.html"), (err) => {
        if (err) {
            res.status(404).send("Page not found");
        }
    });
});
// Initialize and start server
initializeService().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});
// Graceful shutdown
process.on("SIGINT", async () => {
    console.log("\nShutting down...");
    await mcpService.disconnect();
    process.exit(0);
});
