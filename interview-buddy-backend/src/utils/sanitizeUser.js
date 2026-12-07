// Strips server-only fields before a user document ever reaches the client.
export const sanitizeUser = (user) => {
  const plain = user.toObject ? user.toObject() : user;
  const { passwordHash, __v, ...safe } = plain;
  return safe;
};
