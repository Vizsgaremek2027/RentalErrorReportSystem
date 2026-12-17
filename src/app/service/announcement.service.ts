import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

export interface Announcement {
  id: number;
  title: string;
  text: string;
  date: string;
  author: string;
}

const KEY = 'rers_announcements';

@Injectable({ providedIn: 'root' })
export class AnnouncementService {
  private readonly auth = inject(AuthService);

  private readonly _items = signal<Announcement[]>(this.load());
  readonly items = this._items.asReadonly();

  // Csak admin tehet közzé közleményt
  add(title: string, text: string): boolean {
    const user = this.auth.user();
    if (!this.auth.isAdmin() || !user) return false;
    if (!title.trim() || !text.trim()) return false;

    const list = this._items();
    const id = list.length ? Math.max(...list.map(a => a.id)) + 1 : 1;
    const item: Announcement = {
      id,
      title: title.trim(),
      text: text.trim(),
      date: new Date().toLocaleString('hu-HU'),
      author: user.name,
    };
    return this.update([item, ...list]);
  }

  // Ha az admin neve változik, a közleményei az új nevét mutatják
  renameAuthor(oldName: string, newName: string): void {
    if (!this._items().some(a => a.author === oldName)) return;
    this.update(this._items().map(a => (a.author === oldName ? { ...a, author: newName } : a)));
  }

  private update(list: Announcement[]): boolean {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      return false;
    }
    this._items.set(list);
    return true;
  }

  private load(): Announcement[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Announcement[]) : [];
    } catch {
      return [];
    }
  }
}