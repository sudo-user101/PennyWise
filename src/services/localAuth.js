const LOCAL_USERS = {
  admin: {
    password: 'admin',
    user: {
      uid: 'local-admin',
      email: 'admin',
      displayName: 'Admin',
      providerId: 'local',
    },
  },
  'admin@local': {
    password: 'admin',
    user: {
      uid: 'local-admin',
      email: 'admin@local',
      displayName: 'Admin',
      providerId: 'local',
    },
  },
};

export function authenticateLocal(identifier, password) {
  const key = String(identifier || '').trim().toLowerCase();
  const entry = LOCAL_USERS[key];
  if (entry && entry.password === password) {
    return { ...entry.user };
  }
  return null;
}
