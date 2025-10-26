import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChat } from "../state/chatStore";
import { sendToFlowise } from "../src/services/flowise";
import { ensureChat, appendMessage, subscribeMessages } from "../src/services/chatStore";
import { useAuth } from "../src/state/AuthContext";
import { getGuestCount, incrementGuestCount, MAX_GUEST_MESSAGES } from "../src/state/GuestLimit";
import { useThemeMode } from "../src/state/ThemeContext";

// BACKEND HOOK: define base URL, auth headers/tokens, and session management here when wiring the server.

const BOT_ERROR = "Unable to communicate with the server. Please try again later.";
const { width: SCREEN_W } = Dimensions.get("window");
const LOGO_MIN = 200; // floor so it’s clearly bigger
const LOGO_MAX = 260; // ceiling so it’s not too big
const LOGO_W = Math.max(LOGO_MIN, Math.min(Math.round(SCREEN_W * 0.52), LOGO_MAX));
const LOGO_ASPECT = 3.26; // width / height (keeps proportions crisp)
// If still small on very wide phones, raise 0.52 → 0.56; if too big, lower to 0.48.

function TypingIndicator({ palette }) {
  const dots = useRef([new Animated.Value(0.3), new Animated.Value(0.3), new Animated.Value(0.3)]).current;

  useEffect(() => {
    const loops = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 140),
          Animated.timing(dot, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 320,
            useNativeDriver: true,
          }),
        ])
      )
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [dots]);

  return (
    <View style={styles.typingRow}>
      <View style={[styles.typingIndicator, { backgroundColor: palette.assistantBubble }]}>
        {dots.map((dot, index) => (
          <Animated.View key={index} style={[styles.dot, { opacity: dot }]} />
        ))}
      </View>
    </View>
  );
}

export default function ChatAssistantScreen({ navigation, route }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(20)).current;
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [inputValue, setInputValue] = useState("");
  const [isLoadingReply, setIsLoadingReply] = useState(false);
  const [messages, setMessages] = useState([]);
  const { addUser, addBot, exists, createChat, pruneEmpty, syncMessages } = useChat();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const [chatId, setChatId] = useState(null);

  useEffect(() => {
    const routeId = route?.params?.chatId;

    if (routeId && exists(routeId)) {
      if (chatId !== routeId) {
        setChatId(routeId);
      }
      return;
    }

    if (chatId && exists(chatId)) {
      if (routeId !== chatId) {
        navigation.setParams({ chatId });
      }
      return;
    }

    const newId = createChat();
    setChatId(newId);
    navigation.setParams({ chatId: newId });
  }, [route?.params?.chatId, exists, createChat, navigation, chatId]);

  // BACKEND HOOK: initialize or resume a chat session here (e.g., fetch/create sessionId).

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      inputRef.current?.focus?.();
    });
  }, [fadeAnim, translateAnim]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      const timeoutId = setTimeout(() => {
        inputRef.current?.focus?.();
      }, 80);

      const interactionHandle = InteractionManager.runAfterInteractions(() => {
        if (isActive) {
          inputRef.current?.focus?.();
        }
      });

      return () => {
        isActive = false;
        clearTimeout(timeoutId);
        interactionHandle?.cancel?.();
        if (chatId) {
          pruneEmpty(chatId);
        }
      };
    }, [chatId, pruneEmpty])
  );

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const { role } = useAuth();
  const { mode } = useThemeMode();

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? "#0F1115" : "#FFFFFF",
      headerBg: mode === "dark" ? "#111827" : "#FFFFFF",
      border: mode === "dark" ? "#1F2937" : "#E5E7EB",
      text: mode === "dark" ? "#F9FAFB" : "#111827",
      subText: mode === "dark" ? "#D1D5DB" : "#6B7280",
      assistantBubble: mode === "dark" ? "#1F2937" : "#F3F4F6",
      bubbleText: mode === "dark" ? "#F9FAFB" : "#111827",
      inputBg: mode === "dark" ? "#111827" : "#FFFFFF",
      icon: mode === "dark" ? "#F9FAFB" : "#111827",
      placeholder: "#9CA3AF",
      closeBg: mode === "dark" ? "#1F2937" : "#FFFFFFEE",
      sendBg: mode === "dark" ? "#064E3B" : "#ECFDF5",
    }),
    [mode]
  );

  const reportChatError = useCallback((error, fallbackMessage) => {
    const code = error?.code || "unknown";
    const message = error?.message || String(error);
    console.error("[chat][error]", code, message);
    Alert.alert("Chat issue", fallbackMessage);
  }, []);

  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      return undefined;
    }

    let unsubscribe;
    try {
      unsubscribe = subscribeMessages(chatId, (rows) => {
        const normalized = rows.map((row) => {
          const atValue = row.at?.toMillis ? row.at.toMillis() : typeof row.at === "number" ? row.at : Date.now();
          return {
            id: row.id,
            role: row.role === "bot" ? "assistant" : row.role,
            text: row.text || "",
            at: atValue,
          };
        });
        setMessages(normalized);
        syncMessages(chatId, normalized);
      });
    } catch (error) {
      if (String(error?.message || error).includes("No signed-in user")) {
        console.error("[chat][error]", "listen", error?.message || error);
      } else {
        reportChatError(error, "Unable to load messages. Please try again.");
      }
      setMessages([]);
      return undefined;
    }

    return () => {
      unsubscribe?.();
    };
  }, [chatId, reportChatError, syncMessages]);

  const handleSend = useCallback(async () => {
    if (!chatId) {
      return;
    }

    const trimmed = (inputValue || "").trim();
    if (!trimmed) {
      return;
    }

    if (role === "guest") {
      const count = await getGuestCount();
      if (count >= MAX_GUEST_MESSAGES) {
        const limitBot = addBot(chatId, "You’ve reached the 3-message guest limit. Please sign in to continue.");
        if (limitBot?.message) {
          try {
            await ensureChat(chatId, limitBot.message.text || "New chat");
            await appendMessage(chatId, limitBot.message);
          } catch (error) {
            reportChatError(error, "Couldn't save chat notice.");
          }
        }
        return;
      }
      await incrementGuestCount();
    }

    const userEntry = addUser(chatId, trimmed);
    if (!userEntry?.message) {
      return;
    }

    setInputValue("");
    setIsLoadingReply(true);

    try {
      await ensureChat(chatId, userEntry.title || "New chat");
    } catch (error) {
      reportChatError(error, "Couldn't save your chat.");
    }

    try {
      await appendMessage(chatId, userEntry.message);
    } catch (error) {
      reportChatError(error, "Couldn't save your message.");
    }

    try {
      const flowiseRes = await sendToFlowise(trimmed);
      const botReply =
        typeof flowiseRes === "string"
          ? flowiseRes
          : flowiseRes?.text || flowiseRes?.message || flowiseRes?.response || JSON.stringify(flowiseRes);
      const botEntry = addBot(chatId, botReply);
      if (botEntry?.message) {
        try {
          await appendMessage(chatId, botEntry.message);
        } catch (error) {
          reportChatError(error, "Couldn't save assistant reply.");
        }
      }
    } catch (error) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.log("[chat] flowise error:", error?.message || error);
      }
      const failEntry = addBot(chatId, BOT_ERROR);
      if (failEntry?.message) {
        try {
          await appendMessage(chatId, failEntry.message);
        } catch (appendError) {
          reportChatError(appendError, "Couldn't save error message.");
        }
      }
    } finally {
      setIsLoadingReply(false);
    }
  }, [addBot, addUser, appendMessage, chatId, ensureChat, incrementGuestCount, inputValue, reportChatError, role]);

  const renderItem = ({ item }) => {
    const isUser = item.role === "user";
    return (
      <View
        style={[styles.messageRow, { justifyContent: isUser ? "flex-end" : "flex-start" }]}
      >
        <View
          style={[
            styles.bubble,
            isUser
              ? styles.userBubble
              : [styles.assistantBubble, { backgroundColor: palette.assistantBubble }],
          ]}
        >
          <Text style={[styles.bubbleText, { color: isUser ? "#FFFFFF" : palette.bubbleText }]}>
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  const handleClose = useCallback(() => {
    if (chatId) {
      pruneEmpty(chatId);
    }
    navigation.goBack();
  }, [chatId, pruneEmpty, navigation]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <Animated.View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            height: insets.top + 64,
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }],
            backgroundColor: palette.headerBg,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close chat"
          hitSlop={10}
          style={({ pressed }) => [
            styles.closeBtn,
            {
              top: insets.top + 8,
              opacity: pressed ? 0.85 : 1,
              backgroundColor: palette.closeBg,
            },
          ]}
        >
          <Feather name="x" size={20} color={palette.text} />
        </Pressable>

        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          style={styles.headerLogo}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel="Pennywise logo"
        />

        <View style={[styles.headerSpacer, { top: insets.top + 8 }]} />
      </Animated.View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 16 : 0}
      >
        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }],
            backgroundColor: palette.background,
          }}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={[styles.messagesContent, { backgroundColor: palette.background }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={isLoadingReply ? <TypingIndicator palette={palette} /> : null}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.inputBar,
            {
              opacity: fadeAnim,
              transform: [{ translateY: translateAnim }],
              borderTopColor: palette.border,
              backgroundColor: palette.headerBg,
            },
          ]}
        >
          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.text,
              },
            ]}
            placeholder="Message…"
            placeholderTextColor={palette.placeholder}
            accessibilityLabel="Message composer"
            returnKeyType="send"
            autoFocus
            blurOnSubmit={Platform.OS === "android" ? false : undefined}
            value={inputValue}
            onChangeText={setInputValue}
            onSubmitEditing={handleSend}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={handleSend}
            style={({ pressed }) => [
              styles.sendBtn,
              { backgroundColor: palette.sendBg },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons name="send" size={18} color="#22C55E" />
          </Pressable>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" },
  header: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
  },
  typingRow: {
    paddingVertical: 12,
    paddingRight: 12,
    alignItems: "flex-start",
  },
  typingIndicator: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#CBD5F5",
    marginHorizontal: 4,
  },
  closeBtn: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  headerLogo: {
    width: LOGO_W,
    height: undefined,
    aspectRatio: LOGO_ASPECT,
  },
  headerSpacer: {
    position: "absolute",
    right: 12,
    width: 40,
    height: 40,
  },
  flex: { flex: 1 },
  messagesContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  messageRow: { marginBottom: 12, flexDirection: "row" },
  bubble: {
    maxWidth: "78%",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  assistantBubble: { backgroundColor: "transparent", borderTopLeftRadius: 4 },
  userBubble: { backgroundColor: "#22C55E", borderTopRightRadius: 4 },
  bubbleText: { fontSize: 14, color: "#111827", lineHeight: 20 },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "transparent",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "transparent",
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#111827",
    marginRight: 12,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
});
