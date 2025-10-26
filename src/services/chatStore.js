import { auth, db } from "../../firebase_config";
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
} from "firebase/firestore";

function requireUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("[chat] No signed-in user");
  return uid;
}

export function chatRef(chatId) {
  const uid = requireUid();
  return doc(db, `users/${uid}/chats/${chatId}`);
}

export function messagesCol(chatId) {
  const uid = requireUid();
  return collection(db, `users/${uid}/chats/${chatId}/messages`);
}

export async function ensureChat(chatId, title = "New chat") {
  const ref = chatRef(chatId);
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

export async function appendMessage(chatId, message) {
  const col = messagesCol(chatId);
  console.log("[chat][write msg]", col.path, message?.id);
  await addDoc(col, {
    id: message.id,
    role: message.role,
    text: message.text,
    at: serverTimestamp(),
  });
  await setDoc(chatRef(chatId), { updatedAt: serverTimestamp() }, { merge: true });
}

export function subscribeMessages(chatId, onChange) {
  const col = messagesCol(chatId);
  const q = query(col, orderBy("at", "asc"));
  console.log("[chat][listen]", col.path);
  return onSnapshot(q, (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function listChats(onChange) {
  const uid = requireUid();
  const col = collection(db, `users/${uid}/chats`);
  console.log("[chat][list]", col.path);
  return onSnapshot(query(col, orderBy("updatedAt", "desc")), (snap) => {
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}
