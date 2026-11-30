// screens/SearchScreen.js — Search screen showing recent chat history and bottom input
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  ScrollView,
  Image,
  TextInput,
  BackHandler,
  Alert,
  Modal,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, CommonActions } from "@react-navigation/native";
import { useChat } from "../state/chatStore";
import { useThemeMode } from "../src/state/ThemeContext";
import { useAuth } from "../src/state/AuthContext";
import HeaderBand from "../components/HeaderBand";

const { width: SCREEN_W } = Dimensions.get("window");
function getLogoSize() {
  let width = SCREEN_W - 32;
  if (SCREEN_W < 360) {
    width = 320;
  }
  width = Math.min(width, 520);
  const height = Math.round(width / 3.258);
  return { width, height };
}
const LOGO_DIMENSIONS = getLogoSize();
function safeTop(insetsTop) {
  return Math.max(insetsTop ?? 0, 16);
}
const GREEN = "#22C55E";
const TEXT = "#111827";
const MUTED = "#6B7280";
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));
const HEADER_MIN = 120; // matched to Profile header band height
const HEADER_MAX = 200; // matched to Profile header band height
const HEADER_H = Math.min(Math.max(Math.round(SCREEN_W * 0.32), HEADER_MIN), HEADER_MAX); // header band sizing copied from Profile

// matched to Profile dark palette
const DARK_BACKGROUND = "#0F1115";
const DARK_SURFACE = "#111827";
const DARK_BORDER = "#1F2937";
const DARK_TEXT = "#F9FAFB";
const DARK_MUTED = "#9CA3AF";
const DARK_CHIP = "#1F2937";

export default function SearchScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const TOP_SAFE = safeTop(insets.top);
  const { listChats, deleteChat, updateChatTitle } = useChat();
  const { mode } = useThemeMode();
  const { role } = useAuth();

  // State declarations
  const isNavigatingRef = useRef(false);
  const [editingChatId, setEditingChatId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState("title"); // "title" or "date"
  const [showFilterOptions, setShowFilterOptions] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempDateInput, setTempDateInput] = useState("");

  // Filter chats based on search query and filter mode
  const allChats = listChats().filter(
    (chat) => {
      const hasUser = chat.messages.some((message) => message.role === "user");
      if (__DEV__ && !chat.ephemeral && !hasUser) {
        console.log(`[SearchScreen] Filtering out chat ${chat.id}: ephemeral=${chat.ephemeral}, hasUser=${hasUser}`);
      }
      return !chat.ephemeral && hasUser;
    }
  );

  if (__DEV__) {
    console.log(`[SearchScreen] allChats count: ${allChats.length}`);
  }

  // Helper function to get chat modes used in a chat
  const getChatModes = useCallback((chat) => {
    if (!chat || !chat.messages) return { hasSearch: false, hasConversation: false };

    const modes = chat.messages.reduce((acc, msg) => {
      if (msg.chatMode === "search") acc.hasSearch = true;
      if (msg.chatMode === "conversation") acc.hasConversation = true;
      return acc;
    }, { hasSearch: false, hasConversation: false });

    if (__DEV__) {
      const chatModes = chat.messages.map(m => m.chatMode).filter(Boolean);
      if (chatModes.length > 0) {
        console.log(`[SearchScreen] getChatModes for chat ${chat.id}:`, modes, `(${chatModes.length} messages with chatMode)`);
      }
    }

    return modes;
  }, []);

  // Helper function to format dates in a readable way
  const formatChatDate = useCallback((timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes < 10 ? `0${minutes}` : minutes;
    const time = `${displayHours}:${displayMinutes} ${ampm}`;

    // If less than a week old, show readable date without year
    if (diffDays < 7) {
      return `${day} ${month}, ${time}`;
    }

    // If older than a week, include year and use numeric format
    return `${day}/${date.getMonth() + 1}/${year}, ${time}`;
  }, []);

  const chats = useMemo(() => {
    let filtered = allChats;

    if (searchQuery.trim()) {
      if (filterMode === "title") {
        // Search by chat title
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter((chat) => {
          const title = (chat.title || "New chat").toLowerCase();
          return title.includes(query);
        });
      } else if (filterMode === "date" && selectedDate) {
        // Filter by date (same day)
        filtered = filtered.filter((chat) => {
          const chatDate = new Date(chat.updatedAt);
          const selectedDateObj = new Date(selectedDate);
          return (
            chatDate.getFullYear() === selectedDateObj.getFullYear() &&
            chatDate.getMonth() === selectedDateObj.getMonth() &&
            chatDate.getDate() === selectedDateObj.getDate()
          );
        });
      }
    }

    if (__DEV__) {
      console.log(`[SearchScreen] chats useMemo: ${filtered.length} chats`, filtered.map(c => c.id));
    }

    return filtered;
  }, [allChats, searchQuery, filterMode, selectedDate]);

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? DARK_BACKGROUND : "#FFFFFF",
      surface: mode === "dark" ? DARK_SURFACE : "#FFFFFF",
      card: mode === "dark" ? "#1A2333" : "#FFFFFF",
      border: mode === "dark" ? DARK_BORDER : "#E5E7EB",
      text: mode === "dark" ? DARK_TEXT : TEXT,
      muted: mode === "dark" ? DARK_MUTED : MUTED,
      chip: mode === "dark" ? DARK_CHIP : "#F3F4F6",
    }),
    [mode]
  );

  const handleOpenChat = useCallback(
    (chatId) => {
      navigation.navigate("ChatAssistant", { chatId });
    },
    [navigation]
  );

  const handleDeleteChat = useCallback(
    (chatId, chatTitle) => {
      Alert.alert(
        "Delete chat",
        `Are you sure you want to delete "${chatTitle || 'New chat'}"? This cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                await deleteChat(chatId);
              } catch (error) {
                Alert.alert("Delete failed", error?.message || "Could not delete chat. Please try again.");
              }
            },
          },
        ]
      );
    },
    [deleteChat]
  );

  const handleStartEdit = useCallback((chatId, currentTitle) => {
    setEditingChatId(chatId);
    setEditTitle(currentTitle || "");
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editingChatId || !editTitle.trim()) {
      setEditingChatId(null);
      setEditTitle("");
      return;
    }

    try {
      await updateChatTitle(editingChatId, editTitle.trim());
      setEditingChatId(null);
      setEditTitle("");
    } catch (error) {
      Alert.alert("Update failed", error?.message || "Could not update chat title. Please try again.");
    }
  }, [editingChatId, editTitle, updateChatTitle]);

  const handleCancelEdit = useCallback(() => {
    setEditingChatId(null);
    setEditTitle("");
  }, []);

  const handleToggleFilterOptions = useCallback(() => {
    setShowFilterOptions((prev) => !prev);
  }, []);

  const handleSelectFilterMode = useCallback((mode) => {
    setFilterMode(mode);
    setShowFilterOptions(false);
    setSearchQuery("");
    if (mode === "title") {
      setSelectedDate(null);
    }
  }, []);

  const handleOpenDatePicker = useCallback(() => {
    setShowDatePicker(true);
    // Pre-fill with today's date if no date selected
    const today = new Date();
    setTempDateInput(
      selectedDate
        ? selectedDate.toISOString().split("T")[0]
        : today.toISOString().split("T")[0]
    );
  }, [selectedDate]);

  const handleDateConfirm = useCallback(() => {
    if (tempDateInput) {
      const date = new Date(tempDateInput);
      if (!isNaN(date.getTime())) {
        setSelectedDate(date);
        setSearchQuery(tempDateInput);
        setShowDatePicker(false);
      }
    }
  }, [tempDateInput]);

  const handleDateCancel = useCallback(() => {
    setShowDatePicker(false);
    setTempDateInput("");
  }, []);

  const handleQuickDateSelect = useCallback((daysAgo) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    setSelectedDate(date);
    setSearchQuery(date.toISOString().split("T")[0]);
    setShowDatePicker(false);
  }, []);

  const getSearchPlaceholder = useCallback(() => {
    if (filterMode === "title") {
      return "Search chat titles...";
    } else {
      return selectedDate
        ? `Filtering by: ${selectedDate.toLocaleDateString()}`
        : "Tap to select date...";
    }
  }, [filterMode, selectedDate]);

  const goHomeSafe = useCallback(() => {
    if (isNavigatingRef.current) {
      return;
    }
    isNavigatingRef.current = true;
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: "Tabs",
            state: { index: 0, routes: [{ name: "Home" }] },
          },
        ],
      })
    );
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        goHomeSafe();
        return true;
      });
      return () => {
        subscription.remove();
        isNavigatingRef.current = false;
      };
    }, [goHomeSafe])
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>

      <HeaderBand height={HEADER_H} dark={mode === "dark"}>
        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          style={[styles.logoOnHeader, { top: TOP_SAFE + 8 }]}
          resizeMode="contain"
          pointerEvents="none"
          accessibilityRole="image"
          accessibilityLabel="Pennywise"
        />
      </HeaderBand>

      <View pointerEvents="box-none" style={styles.overlay}>
        <Pressable
          onPress={goHomeSafe}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={[styles.backChip(TOP_SAFE), { backgroundColor: palette.chip }]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.rightSpacer(TOP_SAFE)} pointerEvents="none" />
      </View>

      <ScrollView
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={[styles.content, { backgroundColor: palette.background }]}
        showsVerticalScrollIndicator={false}
      >
        <View pointerEvents="none" style={styles.hero}>
          <Image
            source={BRAND_BG}
            style={[styles.heroImage, { opacity: mode === "dark" ? 0.35 : 1 }]}
            resizeMode="contain"
            pointerEvents="none"
          />
        </View>

        <Text style={[styles.sectionHeading, { color: palette.text }]}>Recent chats</Text>

        {role === "guest" ? (
          <View style={[styles.guestPrompt, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Ionicons name="lock-closed-outline" size={48} color={GREEN} style={{ marginBottom: 16 }} />
            <Text style={[styles.guestPromptTitle, { color: palette.text }]}>Create an account to save chats</Text>
            <Text style={[styles.guestPromptMessage, { color: palette.muted }]}>
              Sign up to save your chat history and access it across all your devices.
            </Text>
            <Pressable
              style={styles.createAccountButton}
              onPress={() => navigation.navigate("Register")}
              accessibilityRole="button"
              accessibilityLabel="Create account"
            >
              <Text style={styles.createAccountButtonText}>Create account</Text>
            </Pressable>
          </View>
        ) : chats.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.emptyStateText, { color: palette.muted }]}>No chats yet</Text>
          </View>
        ) : (
          chats.map((chat) => {
            const { hasSearch, hasConversation } = getChatModes(chat);
            return (
              <View
                key={chat.id}
                style={[styles.historyItem, { backgroundColor: palette.card, borderColor: palette.border }]}
              >
                <Pressable
                  onPress={() => handleOpenChat(chat.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open chat last updated ${new Date(chat.updatedAt).toLocaleString()}`}
                  style={styles.historyContent}
                >
                  <View style={styles.historyTextContainer}>
                    <Text numberOfLines={2} style={[styles.historyTitle, { color: palette.text }]}>
                      {chat.title ?? "New chat"}
                    </Text>
                    <View style={styles.historyMetaRow}>
                      <Text style={[styles.historyMeta, { color: palette.muted }]}>
                        {formatChatDate(chat.updatedAt)}
                      </Text>
                      {(hasSearch || hasConversation) && (
                        <View style={styles.modeIcons}>
                          {hasSearch && (
                            <Ionicons name="globe-outline" size={14} color={palette.muted} style={{ marginLeft: 8 }} />
                          )}
                          {hasConversation && (
                            <Ionicons name="chatbubble-outline" size={14} color={palette.muted} style={{ marginLeft: 6 }} />
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              <View style={styles.historyActions}>
                <Pressable
                  onPress={() => handleStartEdit(chat.id, chat.title)}
                  accessibilityRole="button"
                  accessibilityLabel="Edit chat title"
                  hitSlop={10}
                  style={[styles.actionButton, { backgroundColor: palette.chip }]}
                >
                  <Feather name="edit-2" size={16} color={palette.text} />
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteChat(chat.id, chat.title)}
                  accessibilityRole="button"
                  accessibilityLabel="Delete chat"
                  hitSlop={10}
                  style={[styles.actionButton, { backgroundColor: palette.chip }]}
                >
                  <Feather name="trash-2" size={16} color="#EF4444" />
                </Pressable>
              </View>
            </View>
            );
          })
        )}

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* Bottom search bar with filter */}
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 16 + insets.bottom }}>
        {/* Filter options dropdown */}
        {showFilterOptions && (
          <View
            style={[
              styles.filterDropdown,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Pressable
              onPress={() => handleSelectFilterMode("title")}
              style={[
                styles.filterOption,
                filterMode === "title" && styles.filterOptionActive,
                filterMode === "title" && { backgroundColor: palette.chip },
              ]}
            >
              <Feather name="message-square" size={16} color={palette.text} />
              <Text style={[styles.filterOptionText, { color: palette.text }]}>Chat title</Text>
              {filterMode === "title" && <Feather name="check" size={16} color={GREEN} />}
            </Pressable>
            <View style={[styles.filterDivider, { backgroundColor: palette.border }]} />
            <Pressable
              onPress={() => handleSelectFilterMode("date")}
              style={[
                styles.filterOption,
                filterMode === "date" && styles.filterOptionActive,
                filterMode === "date" && { backgroundColor: palette.chip },
              ]}
            >
              <Feather name="calendar" size={16} color={palette.text} />
              <Text style={[styles.filterOptionText, { color: palette.text }]}>Date</Text>
              {filterMode === "date" && <Feather name="check" size={16} color={GREEN} />}
            </Pressable>
          </View>
        )}

        {/* Search bar */}
        <View
          style={[
            styles.bottomSearchBar,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
            },
          ]}
        >
          <Pressable
            onPress={handleToggleFilterOptions}
            accessibilityRole="button"
            accessibilityLabel="Toggle filter options"
            hitSlop={10}
            style={styles.plusButton}
          >
            <Ionicons
              name={showFilterOptions ? "close" : "add"}
              size={20}
              color={showFilterOptions ? GREEN : palette.text}
            />
          </Pressable>
          <Pressable
            style={styles.searchInputContainer}
            onPress={filterMode === "date" ? handleOpenDatePicker : undefined}
          >
            <TextInput
              value={filterMode === "title" ? searchQuery : ""}
              onChangeText={filterMode === "title" ? setSearchQuery : undefined}
              placeholder={getSearchPlaceholder()}
              placeholderTextColor={palette.muted}
              style={[styles.bottomInput, { color: palette.text }]}
              editable={filterMode === "title"}
              pointerEvents={filterMode === "date" ? "none" : "auto"}
            />
          </Pressable>
          {searchQuery && (
            <Pressable
              onPress={() => {
                setSearchQuery("");
                setSelectedDate(null);
              }}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={10}
              style={styles.clearButton}
            >
              <Ionicons name="close-circle" size={18} color={palette.muted} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Edit Title Modal */}
      <Modal visible={editingChatId !== null} transparent animationType="fade" onRequestClose={handleCancelEdit}>
        <Pressable style={styles.modalOverlay} onPress={handleCancelEdit}>
          <View style={[styles.modalContent, { backgroundColor: palette.card }]} onStartShouldSetResponder={() => true}>
            <Text style={[styles.modalTitle, { color: palette.text }]}>Edit chat title</Text>
            <TextInput
              value={editTitle}
              onChangeText={setEditTitle}
              placeholder="Enter chat title"
              placeholderTextColor={palette.muted}
              style={[styles.modalInput, { color: palette.text, borderColor: palette.border }]}
              autoFocus
              onSubmitEditing={handleSaveEdit}
            />
            <View style={styles.modalButtons}>
              <Pressable
                onPress={handleCancelEdit}
                style={[styles.modalButton, { backgroundColor: palette.chip }]}
              >
                <Text style={[styles.modalButtonText, { color: palette.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveEdit}
                style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: GREEN }]}
              >
                <Text style={[styles.modalButtonText, { color: "#FFFFFF" }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Date Picker Modal */}
      <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={handleDateCancel}>
        <Pressable style={styles.modalOverlay} onPress={handleDateCancel}>
          <View style={[styles.modalContent, { backgroundColor: palette.card }]} onStartShouldSetResponder={() => true}>
            <Text style={[styles.modalTitle, { color: palette.text }]}>Select date</Text>

            {/* Quick date options */}
            <View style={styles.quickDateButtons}>
              <Pressable
                onPress={() => handleQuickDateSelect(0)}
                style={[styles.quickDateButton, { backgroundColor: palette.chip }]}
              >
                <Text style={[styles.quickDateButtonText, { color: palette.text }]}>Today</Text>
              </Pressable>
              <Pressable
                onPress={() => handleQuickDateSelect(1)}
                style={[styles.quickDateButton, { backgroundColor: palette.chip }]}
              >
                <Text style={[styles.quickDateButtonText, { color: palette.text }]}>Yesterday</Text>
              </Pressable>
              <Pressable
                onPress={() => handleQuickDateSelect(7)}
                style={[styles.quickDateButton, { backgroundColor: palette.chip }]}
              >
                <Text style={[styles.quickDateButtonText, { color: palette.text }]}>7 days ago</Text>
              </Pressable>
            </View>

            {/* Manual date input */}
            <Text style={[styles.dateInputLabel, { color: palette.muted }]}>Or enter date (YYYY-MM-DD):</Text>
            <TextInput
              value={tempDateInput}
              onChangeText={setTempDateInput}
              placeholder="2024-01-15"
              placeholderTextColor={palette.muted}
              style={[styles.modalInput, { color: palette.text, borderColor: palette.border }]}
              keyboardType="numbers-and-punctuation"
            />

            <View style={styles.modalButtons}>
              <Pressable
                onPress={handleDateCancel}
                style={[styles.modalButton, { backgroundColor: palette.chip }]}
              >
                <Text style={[styles.modalButtonText, { color: palette.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleDateConfirm}
                style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: GREEN }]}
              >
                <Text style={[styles.modalButtonText, { color: "#FFFFFF" }]}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

/* -------------------------------- Styles -------------------------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  logoOnHeader: {
    position: "absolute",
    alignSelf: "center",
    width: LOGO_DIMENSIONS.width,
    height: LOGO_DIMENSIONS.height,
    zIndex: 10,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "box-none",
  },
  backChip: (TOP_SAFE) => ({
    position: "absolute",
    left: 12,
    top: TOP_SAFE + 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  }),
  rightSpacer: (TOP_SAFE) => ({
    position: "absolute",
    right: 12,
    top: TOP_SAFE + 8,
    width: 40,
    height: 40,
  }),
  hero: {
    height: DECOR_SIZE,
    width: DECOR_SIZE,
    marginLeft: -16,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  heroImage: {
    width: DECOR_SIZE,
    height: DECOR_SIZE,
  },
 content: { paddingHorizontal: 16, paddingTop: 0 },
 sectionHeading: { fontSize: 18, fontWeight: "700", color: TEXT, marginTop: 0, marginBottom: 16 },
 emptyState: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyStateText: { fontSize: 15, color: MUTED },
  guestPrompt: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  guestPromptTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  guestPromptMessage: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  createAccountButton: {
    backgroundColor: GREEN,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    minWidth: 160,
    alignItems: "center",
  },
  createAccountButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  historyContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: { fontSize: 15, color: TEXT, marginBottom: 6 },
  historyMetaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyMeta: { fontSize: 12, color: MUTED },
  modeIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  modalButtonPrimary: {
    // Primary button styling handled by backgroundColor
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  quickDateButtons: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  quickDateButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  quickDateButtonText: {
    fontSize: 13,
    fontWeight: "500",
  },
  dateInputLabel: {
    fontSize: 13,
    marginBottom: 8,
  },
  filterDropdown: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  filterOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  filterOptionActive: {
    // Active state handled by backgroundColor
  },
  filterOptionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  filterDivider: {
    height: StyleSheet.hairlineWidth,
  },
  bottomSearchBar: {
    borderRadius: 32,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 4,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  plusButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInputContainer: {
    flex: 1,
    paddingHorizontal: 8,
  },
  bottomInput: {
    fontSize: 14,
    color: TEXT,
    paddingVertical: 8,
  },
  clearButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});
