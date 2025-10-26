import { db } from "../../firebase_config";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";

// Collection: top-level "wishlist"
// Doc id pattern: `${userId}_${productId}` to enforce one entry per user/product.
const COL = "wishlist";
const makeId = (userId, productId) => `${userId}_${productId}`;

export async function addToWishlist(userId, product) {
  if (!userId || !product?.id) throw new Error("addToWishlist: missing userId/product.id");
  const ref = doc(db, COL, makeId(userId, product.id));
  const payload = {
    userId,
    productId: product.id,
    title: product.title ?? "",
    price: Number(product.price ?? 0),
    image: product.image ?? "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, payload, { merge: true });
  if (__DEV__) console.log("[wishlist][write] ->", ref.path);
  return ref.id;
}

export async function removeFromWishlist(userId, productId) {
  if (!userId || !productId) throw new Error("removeFromWishlist: missing ids");
  const ref = doc(db, COL, makeId(userId, productId));
  await deleteDoc(ref);
  if (__DEV__) console.log("[wishlist][delete] ->", ref.path);
}

export async function getWishlist(userId) {
  if (!userId) return [];
  const q = query(collection(db, COL), where("userId", "==", userId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function isWishlisted(userId, productId) {
  if (!userId || !productId) return false;
  const ref = doc(db, COL, makeId(userId, productId));
  const snap = await getDoc(ref);
  return snap.exists();
}
