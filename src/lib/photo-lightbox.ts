// Which employee photo (if any) the app-wide zoom modal is showing — see
// components/photo-lightbox.tsx, mounted once in app-shell.tsx. Kept outside
// React state, like lib/role-switch.ts, so any avatar anywhere can open it.

import { useSyncExternalStore } from "react";

export type LightboxPhoto = { src: string; name: string };

let photo: LightboxPhoto | null = null;
const listeners = new Set<() => void>();

function set(next: LightboxPhoto | null) {
  photo = next;
  listeners.forEach((listener) => listener());
}

export function openPhotoLightbox(next: LightboxPhoto) {
  set(next);
}

export function closePhotoLightbox() {
  set(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePhotoLightbox(): LightboxPhoto | null {
  return useSyncExternalStore(
    subscribe,
    () => photo,
    () => null,
  );
}
