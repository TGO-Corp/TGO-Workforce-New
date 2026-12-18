// Tiny external store backing the Employee Profile modal (see
// components/employee-profile-modal.tsx). Every place that used to link to
// /directory/$employeeId (EmployeeNameLink, the header search, ...) now
// calls openEmployeeProfile() instead, so clicking an employee's name never
// navigates away from — and unmounts — whatever list/table it was clicked
// from (e.g. the Employee Directory table losing its current page).
//
// Kept outside React state, same reasoning as lib/role-switch.ts: many
// unrelated components need to trigger it without a shared ancestor to hold
// the state.

import { useSyncExternalStore } from "react";

let employeeId: string | null = null;
const listeners = new Set<() => void>();

function set(next: string | null) {
  employeeId = next;
  listeners.forEach((listener) => listener());
}

export function openEmployeeProfile(id: string) {
  set(id);
}

export function closeEmployeeProfile() {
  set(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useEmployeeProfileModalState(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => employeeId,
    () => null,
  );
}
