// Import product arrays from your two list screens
import { SMARTPHONE_PRODUCTS } from '../../screens/SmartphonesList';
import { LAPTOP_PRODUCTS } from '../../screens/LaptopsList';

// Notifications may not be available in Expo Go
let Notifications = null;
try {
  Notifications = require('expo-notifications');
} catch (error) {
  // Silently fail if notifications are not available (Expo Go environment)
  // This is expected behavior and not an error
}

function pickRandom(arr) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function ensurePermission() {
  if (!Notifications) {
    console.log('[Recommendations] Notifications not available in Expo Go');
    return false;
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const res = await Notifications.requestPermissionsAsync();
  return res.status === 'granted';
}

/**
 * Fetch wishlist items for the current user
 * Returns array of wishlist products in notification format
 */
async function fetchWishlistProducts(userId) {
  if (!userId) return [];

  try {
    // Import Firebase dependencies
    const { db } = require('../../firebase_config');
    const { collection, query, getDocs } = require('firebase/firestore');

    const wishlistRef = collection(db, 'users', userId, 'wishlist');
    const snapshot = await getDocs(query(wishlistRef));

    const wishlistItems = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data?.title && data?.price) {
        wishlistItems.push({
          id: doc.id,
          title: data.title,
          price: data.priceDisplay || data.price || 'Price N/A',
          url: data.url || data.link || '',
          type: 'wishlist',
        });
      }
    });

    return wishlistItems;
  } catch (error) {
    console.log('[Recommendations] Failed to fetch wishlist:', error?.message || error);
    return [];
  }
}

/**
 * Schedule daily notifications with random products from smartphones, laptops, and wishlist.
 * Each day randomly picks from one of three categories: smartphone, laptop, or wishlist item.
 */
export async function scheduleRecommendationCampaign(opts = {}) {
  if (!Notifications) {
    console.log('[Recommendations] Cannot schedule - notifications not available in Expo Go');
    return;
  }

  const days = opts?.days ?? 90;
  const userId = opts?.userId || null;
  const jitterHours = opts?.jitterHours ?? 4; // Random time variation within ±4 hours

  // Fetch wishlist items if userId is provided
  const wishlistItems = userId ? await fetchWishlistProducts(userId) : [];

  if (!SMARTPHONE_PRODUCTS?.length && !LAPTOP_PRODUCTS?.length && !wishlistItems?.length) {
    console.log('[Recommendations] No products available for notifications');
    return;
  }

  const now = new Date();

  // Schedule one notification per day for the next N days
  for (let i = 1; i <= days; i++) {
    const base = new Date(now);
    base.setDate(base.getDate() + i);

    // Set a random time between 9 AM and 7 PM (user-friendly hours)
    const baseHour = 9 + Math.floor(Math.random() * 10); // 9-18 (7 PM)
    base.setHours(baseHour, Math.floor(Math.random() * 60), 0, 0);

    // Add random jitter ±jitterHours
    const sign = Math.random() < 0.5 ? -1 : 1;
    const jitterMs = sign * (Math.random() * jitterHours) * 60 * 60 * 1000;
    const fireAt = new Date(base.getTime() + jitterMs);

    // Determine notification type: smartphone, laptop, or wishlist
    let type;
    let item;
    let pool;

    // If wishlist exists, add it to the rotation (33% chance each)
    if (wishlistItems.length > 0) {
      const rand = Math.random();
      if (rand < 0.33) {
        type = 'smartphone';
        pool = SMARTPHONE_PRODUCTS;
      } else if (rand < 0.66) {
        type = 'laptop';
        pool = LAPTOP_PRODUCTS;
      } else {
        type = 'wishlist';
        pool = wishlistItems;
      }
    } else {
      // No wishlist: alternate between smartphone and laptop
      type = Math.random() < 0.5 ? 'smartphone' : 'laptop';
      pool = type === 'smartphone' ? SMARTPHONE_PRODUCTS : LAPTOP_PRODUCTS;
    }

    item = pickRandom(pool);
    if (!item) continue;

    // Create appropriate notification content based on type
    let title;
    let emoji;

    if (type === 'wishlist') {
      title = 'Wishlist Item 💚';
      emoji = '💚';
    } else if (type === 'smartphone') {
      title = 'Daily Phone Pick';
      emoji = '📱';
    } else {
      title = 'Daily Laptop Pick';
      emoji = '💻';
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${title} ${emoji}`,
        body: `${item.title} — ${item.price}`,
        data: {
          type,
          id: item.id,
          url: item.url || item.link || '',
          source: type === 'wishlist' ? 'wishlist' : 'recommendations'
        },
      },
      trigger: { date: fireAt, channelId: 'pennywise-recos' },
    });
  }

  console.log(`[Recommendations] Scheduled ${days} daily notifications (smartphones, laptops, and ${wishlistItems.length} wishlist items)`);
}

export async function cancelRecommendationCampaign() {
  if (!Notifications) {
    console.log('[Recommendations] Cannot cancel - notifications not available in Expo Go');
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
}
