"use client";

import { createContext, useContext } from "react";
import type { ThinkingId } from "@/lib/data";

export interface AttachmentMeta {
  name: string;
  size: number;
  type: string;
  previewUrl: string | null;
}

export interface ConvMessage {
  role: "user" | "assistant";
  content: string;
  at: number;
  meta?: string;
  attachments?: AttachmentMeta[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: ConvMessage[];
  updatedAt: number;
}

export interface WorkspaceContextValue {
  conversations: Conversation[];
  activeId: string | null;
  setConversationsState: (convs: Conversation[], act: string | null) => void;
  selectConversation: (id: string) => void;
  newChat: () => void;
  clearAllConversations: () => void;
  model: string;
  pickModel: (id: string, status: string, customToast?: string) => void;
  thinking: ThinkingId;
  setThinkingLevel: (id: ThinkingId) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  endpoint: string;
  saveEndpoint: (url: string) => void;
  toast: (msg: string) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceContext.Provider");
  }
  return ctx;
}
