import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ensureChat, listChats as listChatsRemote } from "../src/services/chatStore";
import { useAuth } from "../src/state/AuthContext";

const ChatContext = createContext(null);

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createMessage(role, text) {
  const normalizedRole = role === "bot" ? "assistant" : role;
  return {
    id: createId(),
    role: normalizedRole,
    text,
    at: Date.now(),
  };
}

function snippetFrom(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  const limit = 60;
  return trimmed.length > limit ? `${trimmed.slice(0, limit - 3)}...` : trimmed;
}

function normalizeTimestamp(value) {
  if (!value) return Date.now();
  if (typeof value === "number") return value;
  if (value?.toMillis) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  return Date.now();
}

function normalizeMessage(entry) {
  if (!entry) return null;
  const at = normalizeTimestamp(entry.at);
  const role = entry.role === "bot" ? "assistant" : entry.role;
  return {
    id: entry.id,
    role,
    text: entry.text || "",
    at,
  };
}

export function ChatProvider({ children }) {
  const [chats, setChats] = useState({});
  const { user } = useAuth();

  useEffect(() => {
    let unsubscribe = null;

    if (!user?.uid) {
      setChats({});
      return () => {};
    }

    try {
      unsubscribe = listChatsRemote((entries) => {
        setChats((prev) => {
          const next = { ...prev };
          const seen = new Set();

          entries.forEach((entry) => {
            const key = entry.chatId || entry.id;
            if (!key) {
              return;
            }
            seen.add(key);

            const existing = prev[key] || {};
            next[key] = {
              ...existing,
              ...entry,
              id: key,
              chatId: key,
              title: entry.title ?? existing.title ?? null,
              createdAt: entry.createdAt ? normalizeTimestamp(entry.createdAt) : existing.createdAt ?? Date.now(),
              updatedAt: entry.updatedAt ? normalizeTimestamp(entry.updatedAt) : existing.updatedAt ?? Date.now(),
              messages: existing.messages || [],
              ephemeral: false,
            };
          });

          Object.keys(next).forEach((key) => {
            if (!seen.has(key) && !next[key]?.ephemeral) {
              delete next[key];
            }
          });

          return next;
        });
      });
    } catch (error) {
      console.error("[chat][error]", error?.code || "listChats", error?.message || error);
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user?.uid]);

  const createChat = useCallback(() => {
    const id = createId();
    const now = Date.now();
    setChats((prev) => ({
      ...prev,
      [id]: {
        id,
        title: null,
        messages: [],
        createdAt: now,
        updatedAt: now,
        ephemeral: true,
      },
    }));
    try {
      ensureChat(id).catch((error) => {
        console.error("[chat][error]", error?.code || "ensureChat", error?.message || error);
      });
    } catch (error) {
      console.error("[chat][error]", error?.code || "ensureChat", error?.message || error);
    }
    return id;
  }, []);

  const addUser = useCallback((chatId, text) => {
    let outcome = null;
    setChats((prev) => {
      const chat = prev[chatId];
      if (!chat) {
        if (__DEV__) {
          console.warn(`Chat with id "${chatId}" not found when adding user message.`);
        }
        return prev;
      }

      const message = createMessage("user", text);
      const isFirstMessage = chat.messages.length === 0;
      const title = isFirstMessage ? snippetFrom(text) : chat.title;

      outcome = { message, isFirstMessage, title };

      return {
        ...prev,
        [chatId]: {
          ...chat,
          title,
          messages: [...chat.messages, message],
          createdAt: isFirstMessage ? message.at : chat.createdAt,
          updatedAt: message.at,
          ephemeral: isFirstMessage ? false : chat.ephemeral,
        },
      };
    });
    return outcome;
  }, []);

  const addBot = useCallback((chatId, text) => {
    let outcome = null;
    setChats((prev) => {
      const chat = prev[chatId];
      if (!chat) {
        if (__DEV__) {
          console.warn(`Chat with id "${chatId}" not found when adding bot message.`);
        }
        return prev;
      }

      const message = createMessage("bot", text);
      outcome = { message };
      return {
        ...prev,
        [chatId]: {
          ...chat,
          messages: [...chat.messages, message],
          updatedAt: message.at,
        },
      };
    });
    return outcome;
  }, []);

  const getMessages = useCallback(
    (chatId) => {
      const chat = chats[chatId];
      return chat ? chat.messages : [];
    },
    [chats]
  );

  const listChats = useCallback(
    ({ includeEphemeral = false } = {}) => {
      return Object.values(chats)
        .filter((chat) => includeEphemeral || !chat.ephemeral)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    },
    [chats]
  );

  const exists = useCallback((chatId) => Boolean(chats[chatId]), [chats]);

  const pruneEmpty = useCallback((chatId) => {
    let removed = false;
    setChats((prev) => {
      const chat = prev[chatId];
      if (!chat || chat.messages.length > 0) {
        return prev;
      }

      const next = { ...prev };
      delete next[chatId];
      removed = true;
      return next;
    });
    return removed;
  }, []);

  const syncMessages = useCallback((chatId, entries) => {
    setChats((prev) => {
      const normalized = (entries || []).map(normalizeMessage).filter(Boolean);
      const lastAt = normalized.length ? normalized[normalized.length - 1].at : prev[chatId]?.updatedAt ?? Date.now();
      const existing = prev[chatId];
      const base = existing || {
        id: chatId,
        chatId,
        title: null,
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        ephemeral: true,
      };
      return {
        ...prev,
        [chatId]: {
          ...base,
          messages: normalized,
          updatedAt: lastAt,
          ephemeral: normalized.length > 0 ? false : base.ephemeral,
        },
      };
    });
  }, []);

  const value = useMemo(
    () => ({ createChat, addUser, addBot, getMessages, listChats, exists, pruneEmpty, syncMessages }),
    [createChat, addUser, addBot, getMessages, listChats, exists, pruneEmpty, syncMessages]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    if (__DEV__) {
      console.warn("useChat called outside of ChatProvider; returning safe fallbacks.");
    }
    return {
      createChat: () => null,
      addUser: () => null,
      addBot: () => null,
      getMessages: () => [],
      listChats: () => [],
      exists: () => false,
      pruneEmpty: () => false,
      syncMessages: () => {},
    };
  }
  return context;
}
