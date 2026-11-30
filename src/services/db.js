import { getFirestoreInstance } from '../utils/firebaseAccess';
const db = getFirestoreInstance();

export async function ensureUserDoc(uid, base = {}) {
  if (!db || !uid) return null; // allow guest mode
  try {
    const { doc, getDoc, setDoc, serverTimestamp } = await import('firebase/firestore');
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const now = serverTimestamp();
      await setDoc(
        ref,
        {
          firstName: base.firstName || '',
          lastName: base.lastName || '',
          email: (base.email || '').toLowerCase(),
          role: base.role || 'student',
          createdAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
    }
    return ref;
  } catch (_) {
    return null;
  }
}
