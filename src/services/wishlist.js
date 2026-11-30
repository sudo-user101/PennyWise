import { db } from "../../firebase_config";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { prettyRetailer } from "../utils/retailer";

function ensureUser(userId) {
  if (!userId) throw new Error("wishlist: missing userId");
  return userId;
}

function wishlistCollection(userId) {
  const uid = ensureUser(userId);
  return collection(db, `users/${uid}/wishlist`);
}

function wishlistDoc(userId, productId) {
  const uid = ensureUser(userId);
  if (!productId) throw new Error("wishlist: missing productId");
  return doc(db, `users/${uid}/wishlist/${productId}`);
}

export async function addToWishlist(userId, product) {
  if (!product?.id) throw new Error("addToWishlist: missing product.id");
  const ref = wishlistDoc(userId, product.id);
  const url = product.link || product.url || "";
  const payload = {
    userId,
    productId: product.id,
    title: product.title ?? "",
    name: product.name ?? "",
    brand: product.brand ?? "",
    price: Number(product.price ?? 0),
    priceDisplay: product.priceDisplay ?? "",
    image: product.image ?? "",
    link: product.link ?? product.url ?? "",
    url,
    retailer: prettyRetailer(product.retailer, url),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, payload, { merge: true });
  if (__DEV__) console.log("[wishlist][write] ->", ref.path);
  return ref.id;
}

export async function removeFromWishlist(userId, productId) {
  if (!productId) throw new Error("removeFromWishlist: missing productId");
  const ref = wishlistDoc(userId, productId);
  await deleteDoc(ref);
  if (__DEV__) console.log("[wishlist][delete] ->", ref.path);
}

export async function getWishlist(userId) {
  if (!userId) return [];
  const col = wishlistCollection(userId);
  const snap = await getDocs(col);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function isWishlisted(userId, productId) {
  if (!userId || !productId) return false;
  const ref = wishlistDoc(userId, productId);
  const snap = await getDoc(ref);
  return snap.exists();
}
