export function getApiOrigin(): string {
  return window.location.origin;
}

export function buildPostUrl(postId: string): string {
  return `${getApiOrigin()}/post/${postId}`;
}

export function buildProfileUrl(username: string): string {
  return `${getApiOrigin()}/profile/${username}`;
}
