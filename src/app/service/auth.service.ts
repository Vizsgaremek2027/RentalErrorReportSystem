import { Injectable, computed, signal } from '@angular/core';

export type Role = 'user' | 'admin';
export interface User { name: string; email: string; role: Role; }
interface StoredUser extends User { password: string; }

export type ProfileResult = { ok: true } | { ok: false; error: string };

const SESSION_KEY = 'rers_user';
const USERS_KEY = 'rers_users';

// IDEIGLENES: beépített, fix admin fiók, később a Laravel adatbázisból jön
const ADMIN: StoredUser = {
  name: 'Adminisztrátor',
  email: 'admin@rers.hu',
  password: 'Admin-2026!',
  role: 'admin',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<User | null>(this.loadSession());
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  // Regisztráció: false, ha az e-mail cím már foglalt
  register(name: string, email: string, password: string): boolean {
    const mail = email.trim().toLowerCase();
    const users = this.loadUsers();
    if (mail === ADMIN.email || users.some(u => u.email === mail)) return false;
    users.push({ name: name.trim(), email: mail, password, role: 'user' });
    this.write(USERS_KEY, users, true);
    return true;
  }

  // Belépés: csak létező fiókkal és helyes jelszóval
  login(email: string, password: string): User | null {
    const mail = email.trim().toLowerCase();
    const found = [ADMIN, ...this.loadUsers()].find(
      u => u.email === mail && u.password === password,
    );
    if (!found) return null;
    const user: User = { name: found.name, email: found.email, role: found.role };
    this._user.set(user);
    this.write(SESSION_KEY, user, false);
    return user;
  }

  logout(): void {
    this._user.set(null);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* nincs tárolás */ }
  }

  // Név és e-mail cím módosítása (az admin adatai fixek)
  updateProfile(name: string, email: string): ProfileResult {
    const current = this._user();
    if (!current) return { ok: false, error: 'Nem vagy bejelentkezve.' };
    if (current.role === 'admin') {
      return { ok: false, error: 'Az admin fiók adatai fixek, nem módosíthatók.' };
    }

    const newName = name.trim();
    const newMail = email.trim().toLowerCase();

    if (!newName) return { ok: false, error: 'Adj meg egy nevet.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newMail)) {
      return { ok: false, error: 'Adj meg egy érvényes e-mail címet.' };
    }

    const users = this.loadUsers();
    const taken =
      newMail === ADMIN.email ||
      users.some(u => u.email === newMail && u.email !== current.email);
    if (taken) return { ok: false, error: 'Ez az e-mail cím már foglalt.' };

    const index = users.findIndex(u => u.email === current.email);
    if (index === -1) return { ok: false, error: 'A fiók nem található.' };
    users[index] = { ...users[index], name: newName, email: newMail };
    this.write(USERS_KEY, users, true);

    const updated: User = { name: newName, email: newMail, role: current.role };
    this._user.set(updated);
    this.write(SESSION_KEY, updated, false);
    return { ok: true };
  }

  // Jelszócsere: a jelenlegi jelszó megadása kötelező (az admin jelszava fix)
  changePassword(currentPassword: string, newPassword: string): ProfileResult {
    const current = this._user();
    if (!current) return { ok: false, error: 'Nem vagy bejelentkezve.' };
    if (current.role === 'admin') {
      return { ok: false, error: 'Az admin fiók adatai fixek, nem módosíthatók.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'Az új jelszó legyen legalább 6 karakter.' };
    }

    const users = this.loadUsers();
    const index = users.findIndex(u => u.email === current.email);
    if (index === -1) return { ok: false, error: 'A fiók nem található.' };
    if (users[index].password !== currentPassword) {
      return { ok: false, error: 'A jelenlegi jelszó hibás.' };
    }

    users[index] = { ...users[index], password: newPassword };
    this.write(USERS_KEY, users, true);
    return { ok: true };
  }

  // Hova kerüljön a felhasználó belépés után
  homeUrl(): string {
    const user = this._user();
    if (!user) return '/home';
    return user.role === 'admin' ? '/admin' : '/user';
  }

  private loadSession(): User | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      const user = raw ? (JSON.parse(raw) as User) : null;
      return user?.email ? user : null;
    } catch {
      return null;
    }
  }

  private loadUsers(): StoredUser[] {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? (JSON.parse(raw) as StoredUser[]) : [];
    } catch {
      return [];
    }
  }

  private write(key: string, value: unknown, persistent: boolean): void {
    try {
      (persistent ? localStorage : sessionStorage).setItem(key, JSON.stringify(value));
    } catch {
      // ha a tárolás nem elérhető, az adat csak az oldal frissítéséig él
    }
  }
}