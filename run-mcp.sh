#!/bin/bash
# MCP Server wrapper script
# Start the agentic MCP server
# node /Users/sonukumar/Documents/Study/agentic/build/index.js
# node /Users/sonukumar/Documents/Study/playwright/servers/src/everything/dist/index.js

LOG_FILE="mcp-server.log"
echo "Starting MCP server... Logs will be saved to $LOG_FILE"
npx -y @playwright/mcp@latest 2>&1 | tee "$LOG_FILE"

