// Client-only. When any staff API call comes back 401 (the passcode saved
// in this browser no longer matches - e.g. it was changed from another
// device), the page reports it here and StaffGate / the /panel dashboard
// sign the person out with a clear message, instead of quietly showing
// empty lists.
export const STAFF_AUTH_EXPIRED_EVENT = "nexcore:staff-auth-expired";

export function reportStaffAuthExpired() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(STAFF_AUTH_EXPIRED_EVENT));
}
