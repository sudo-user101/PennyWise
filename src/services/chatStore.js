import { db } from "../../firebase_config";
import {
  doc,
  setDoc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  deleteDoc,
  limit,
} from "firebase/firestore";

function ensureUid(uid) {
  if (!uid) throw new Error("[chat] No signed-in user");
  return uid;
}

export function chatRef(uid, chatId) {
  const safeUid = ensureUid(uid);
  return doc(db, `users/${safeUid}/chats/${chatId}`);
}

export function messagesCol(uid, chatId) {
  const safeUid = ensureUid(uid);
  return collection(db, `users/${safeUid}/chats/${chatId}/messages`);
}

export async function ensureChat(uid, chatId, title = "New chat") {
  const ref = chatRef(uid, chatId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    console.log("[chat][create]", ref.path);
    await setDoc(
      ref,
      {
        chatId,
        title,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } else if (!snap.data()?.updatedAt) {
    await setDoc(
      ref,
      {
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } else if (title && title !== snap.data()?.title) {
    await setDoc(
      ref,
      {
        title,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  return ref;
}

export async function appendMessage(uid, chatId, message) {
  const col = messagesCol(uid, chatId);
  console.log("[chat][write msg]", col.path, message?.id);
  const messageData = {
    id: message.id,
    role: message.role,
    text: message.text,
    at: serverTimestamp(),
  };
  // Include chatMode if present
  if (message.chatMode) {
    messageData.chatMode = message.chatMode;
  }
  await addDoc(col, messageData);
  await setDoc(chatRef(uid, chatId), { updatedAt: serverTimestamp() }, { merge: true });
}

export function subscribeMessages(uid, chatId, onChange) {
  const col = messagesCol(uid, chatId);
  const q = query(col, orderBy("at", "asc"));
  return onSnapshot(q, (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function listChats(uid, onChange) {
  const safeUid = ensureUid(uid);
  const col = collection(db, `users/${safeUid}/chats`);
  return onSnapshot(query(col, orderBy("updatedAt", "desc")), (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function fetchMessagesOnce(uid, chatId, options = {}) {
  const col = messagesCol(uid, chatId);
  const constraints = [orderBy("at", "asc")];
  const cap = Number.isFinite(options.limit) ? Number(options.limit) : null;
  if (cap && cap > 0) {
    constraints.push(limit(cap));
  }
  const q = query(col, ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteConversation(uid, chatId) {
  const safeUid = ensureUid(uid);
  console.log("[chat][delete]", chatId);

  // Delete all messages in the subcollection first
  const messagesSnapshot = await getDocs(messagesCol(uid, chatId));
  const deletePromises = messagesSnapshot.docs.map((doc) => deleteDoc(doc.ref));
  await Promise.all(deletePromises);

  // Delete the chat document itself
  const ref = chatRef(uid, chatId);
  await deleteDoc(ref);
  console.log("[chat][delete] Complete:", ref.path);
}

export async function updateConversationTitle(uid, chatId, newTitle) {
  const safeUid = ensureUid(uid);
  const ref = chatRef(uid, chatId);
  console.log("[chat][update title]", chatId, newTitle);
  await setDoc(
    ref,
    {
      title: newTitle,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
