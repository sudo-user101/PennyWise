import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ensureChat,
  listChats as listChatsRemote,
  fetchMessagesOnce,
  deleteConversation,
  updateConversationTitle,
} from "../src/services/chatStore";
import { useAuth } from "../src/state/AuthContext";

const ChatContext = createContext(null);

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createMessage(role, text, chatMode = null) {
  const normalizedRole = role === "bot" ? "assistant" : role;
  return {
    id: createId(),
    role: normalizedRole,
    text,
    type: "text",
    status: "sent",
    at: Date.now(),
    createdAt: Date.now(),
    chatMode, // "search", "conversation", or null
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
  const rawAt = entry.at ?? entry.createdAt ?? entry.sentAt ?? entry.timestamp;
  const at = normalizeTimestamp(rawAt);
  const role = entry.role === "bot" ? "assistant" : entry.role;
  const normalized = {
    id: entry.id,
    role,
    text: entry.text || "",
    at,
  };
  // Preserve chatMode if present
  if (entry.chatMode) {
    normalized.chatMode = entry.chatMode;
  }
  return normalized;
}

export function ChatProvider({ children }) {
  const [chats, setChats] = useState({});
  const [hydrated, setHydrated] = useState(false);
  const prefetchedChatsRef = useRef(new Set());
  const { user, role } = useAuth();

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
    // Don't call ensureChat here - we'll create it in Firestore when the user sends their first message
    return id;
  }, []);

  const ensureLocalChat = useCallback((chatId, base = {}) => {
    const now = Date.now();
    setChats((prev) => {
      // If chat already exists, don't modify it
      if (prev[chatId]) {
        return prev;
      }
      // Create new chat
      return {
        ...prev,
        [chatId]: {
          id: chatId,
          chatId,
          title: base.title ?? null,
          messages: Array.isArray(base.messages) ? base.messages : [],
          createdAt: base.createdAt ?? now,
          updatedAt: base.updatedAt ?? now,
          ephemeral: base.ephemeral ?? true,
        },
      };
    });
    // Return the structure for reference
    return {
      id: chatId,
      chatId,
      title: base.title ?? null,
      messages: Array.isArray(base.messages) ? base.messages : [],
      createdAt: base.createdAt ?? now,
      updatedAt: base.updatedAt ?? now,
      ephemeral: base.ephemeral ?? true,
    };
  }, []);

  const addUser = useCallback((chatId, text, chatMode = null) => {
    let outcome = null;
    setChats((prev) => {
      let chat = prev[chatId];
      if (!chat) {
        if (__DEV__) {
          console.warn(
            `Chat with id "${chatId}" not found when adding user message. Creating placeholder chat.`,
          );
        }
        chat = ensureLocalChat(chatId);
      }

      const existingMessages = Array.isArray(chat.messages) ? chat.messages : [];
      const message = createMessage("user", text, chatMode);
      const isFirstMessage = existingMessages.length === 0;
      const title = isFirstMessage ? snippetFrom(text) : chat.title;

      console.log("[DEBUG] addUser: Pushing user message to store. chatId:", chatId, "text preview:", text.substring(0, 50), "message ID:", message.id);

      outcome = { message, isFirstMessage, title };

      const updatedMessages = [...existingMessages, message];
      console.log("[DEBUG] addUser: Message count after push:", updatedMessages.length);

      return {
        ...prev,
        [chatId]: {
          ...chat,
          title,
          messages: updatedMessages,
          createdAt: isFirstMessage ? message.at : chat.createdAt ?? message.at,
          updatedAt: message.at,
          ephemeral: false,
        },
      };
    });
    return outcome;
  }, [ensureLocalChat]);

  const addBot = useCallback((chatId, text, chatMode = null) => {
    let outcome = null;
    setChats((prev) => {
      let chat = prev[chatId];

      // If the chat is missing for any reason (race condition or first-time send),
      // create a minimal placeholder so the bot message can still be appended.
      if (!chat) {
        if (__DEV__) {
          console.warn(
            `Chat with id "${chatId}" not found when adding bot message. Creating placeholder chat.`,
          );
        }
        chat = ensureLocalChat(chatId);
      }

      const existingMessages = Array.isArray(chat.messages) ? chat.messages : [];
      const message = createMessage("bot", text, chatMode);

      console.log("[DEBUG] addBot: Pushing bot message to store. chatId:", chatId, "text preview:", text.substring(0, 50), "message ID:", message.id);

      outcome = { message };

      const updatedMessages = [...existingMessages, message];
      console.log("[DEBUG] addBot: Message count after push:", updatedMessages.length);

      return {
        ...prev,
        [chatId]: {
          ...chat,
          messages: updatedMessages,
          updatedAt: message.at,
          ephemeral: false,
        },
      };
    });
    return outcome;
  }, [ensureLocalChat]);

  const pushAssistantMessage = useCallback((chatId, message) => {
    if (!chatId || !message) {
      if (__DEV__) {
        console.warn("[chatStore] pushAssistantMessage: invalid chatId or message");
      }
      return;
    }

    setChats((prev) => {
      let chat = prev[chatId];

      // Ensure chat exists
      if (!chat) {
        if (__DEV__) {
          console.warn(
            `[chatStore] Chat "${chatId}" not found when pushing assistant message. Creating placeholder.`,
          );
        }
        chat = ensureLocalChat(chatId);
      }

      const existingMessages = Array.isArray(chat.messages) ? chat.messages : [];

      // Ensure message has required fields
      const normalizedMessage = {
        id: message.id || createId(),
        role: message.role === "bot" ? "assistant" : message.role || "assistant",
        text: message.text || "",
        at: message.at || Date.now(),
        chatMode: message.chatMode || null,
        type: message.type || "text",
        status: message.status || "sent",
        // Preserve any additional fields (products, etc.)
        ...message,
      };

      // Append message (no deduplication - each message should have unique ID)
      const updatedMessages = [...existingMessages, normalizedMessage];

      // Sort by timestamp to ensure correct order
      updatedMessages.sort((a, b) => {
        const atA = typeof a.at === "number" ? a.at : 0;
        const atB = typeof b.at === "number" ? b.at : 0;
        return atA - atB;
      });

      return {
        ...prev,
        [chatId]: {
          ...chat,
          messages: updatedMessages,
          updatedAt: normalizedMessage.at,
          ephemeral: false,
        },
      };
    });
  }, [ensureLocalChat]);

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

  const deleteChat = useCallback(
    async (chatId) => {
      const uid = user?.uid;
      if (!uid) {
        throw new Error("User not authenticated");
      }

      // Optimistic update: remove from local state immediately
      const backup = chats[chatId];
      setChats((prev) => {
        const next = { ...prev };
        delete next[chatId];
        return next;
      });

      try {
        await deleteConversation(uid, chatId);
        console.log("[chat][delete] Success:", chatId);
      } catch (error) {
        // Revert on failure
        console.error("[chat][delete][error]", error?.message || error);
        if (backup) {
          setChats((prev) => ({ ...prev, [chatId]: backup }));
        }
        throw error;
      }
    },
    [user?.uid, chats]
  );

  const updateChatTitle = useCallback(
    async (chatId, newTitle) => {
      const uid = user?.uid;
      if (!uid) {
        throw new Error("User not authenticated");
      }

      // Optimistic update: update in local state immediately
      const backup = chats[chatId];
      setChats((prev) => {
        const chat = prev[chatId];
        if (!chat) return prev;
        return {
          ...prev,
          [chatId]: {
            ...chat,
            title: newTitle,
            updatedAt: Date.now(),
          },
        };
      });

      try {
        await updateConversationTitle(uid, chatId, newTitle);
        console.log("[chat][update title] Success:", chatId, newTitle);
      } catch (error) {
        // Revert on failure
        console.error("[chat][update title][error]", error?.message || error);
        if (backup) {
          setChats((prev) => ({ ...prev, [chatId]: backup }));
        }
        throw error;
      }
    },
    [user?.uid, chats]
  );

  useEffect(() => {
    let unsubscribe = null;

    // Guest users keep their local chats but don't sync with Firebase
    if (role === "guest") {
      setHydrated(true);
      return () => {};
    }

    // Non-authenticated users (no user at all) clear chats
    if (!user?.uid) {
      setChats({});
      setHydrated(false);
      prefetchedChatsRef.current = new Set();
      return () => {};
    }

    try {
      const uid = user.uid;
      unsubscribe = listChatsRemote(uid, (entries) => {
        setHydrated(true);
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

        entries.forEach((entry) => {
          const key = entry.chatId || entry.id;
          if (!key || prefetchedChatsRef.current.has(key)) {
            return;
          }
          prefetchedChatsRef.current.add(key);
          fetchMessagesOnce(uid, key, { limit: 50 })
            .then((rows) => {
              syncMessages(key, rows);
            })
            .catch((error) => {
              prefetchedChatsRef.current.delete(key);
              if (__DEV__) {
                // eslint-disable-next-line no-console
                console.log("[chat][prefetch][error]", key, error?.message || error);
              }
            });
        });
      });
    } catch (error) {
      console.error("[chat][error]", error?.code || "listChats", error?.message || error);
      setHydrated(true);
    }

    return () => {
      setHydrated(false);
      prefetchedChatsRef.current = new Set();
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user?.uid, role, syncMessages]);

  const value = useMemo(
    () => ({
      createChat,
      addUser,
      addBot,
      pushAssistantMessage,
      ensureLocalChat,
      getMessages,
      listChats,
      exists,
      pruneEmpty,
      syncMessages,
      deleteChat,
      updateChatTitle,
      hydrated,
      chats,
    }),
    [createChat, addUser, addBot, pushAssistantMessage, ensureLocalChat, getMessages, listChats, exists, pruneEmpty, syncMessages, deleteChat, updateChatTitle, hydrated, chats]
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
      pushAssistantMessage: () => {},
      ensureLocalChat: () => ({}),
      getMessages: () => [],
      listChats: () => [],
      exists: () => false,
      pruneEmpty: () => false,
      syncMessages: () => {},
      deleteChat: async () => {},
      updateChatTitle: async () => {},
      hydrated: false,
      chats: {},
    };
  }
  return context;
}
