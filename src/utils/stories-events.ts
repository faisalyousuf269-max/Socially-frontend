export const STORIES_UPDATED_EVENT = 'socialy:stories-updated';

export function notifyStoriesUpdated(): void {
  window.dispatchEvent(new Event(STORIES_UPDATED_EVENT));
}
