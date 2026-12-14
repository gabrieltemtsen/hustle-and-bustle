const KEY = "hb_admin_password";

export function getAdminPassword(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(KEY);
}

export function setAdminPassword(password: string) {
  sessionStorage.setItem(KEY, password);
}

export function clearAdminPassword() {
  sessionStorage.removeItem(KEY);
}
