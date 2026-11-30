// src/utils/firebaseAccess.js
export function getAuthInstance() {
  const { getApp } = require("firebase/app");
  const { getAuth } = require("firebase/auth");
  return getAuth(getApp());
}

export function getFirestoreInstance() {
  const { getApp } = require("firebase/app");
  const { getFirestore } = require("firebase/firestore");
  return getFirestore(getApp(), "pennydb");
}

export function getStorageInstance() {
  const { getApp } = require("firebase/app");
  const { getStorage } = require("firebase/storage");
  return getStorage(getApp());
}
