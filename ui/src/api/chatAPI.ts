import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ChatMessage {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: Date;
}

export interface Tool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export const chatAPI = {
  sendMessage: async (message: string): Promise<string> => {
    const response = await apiClient.post("/api/chat", { message });
    return response.data.response;
  },

  getTools: async (): Promise<Tool[]> => {
    const response = await apiClient.get("/api/tools");
    return response.data.tools;
  },

  checkHealth: async (): Promise<{
    status: string;
    mcp_connected: boolean;
  }> => {
    const response = await apiClient.get("/health");
    return response.data;
  },
};
