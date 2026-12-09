import { Injectable, signal } from '@angular/core';

export type MeterStatus = 'Beküldve' | 'Elfogadva' | 'Elutasítva';
export type MeterType = 'water' | 'electricity' | 'gas';

export const METER_LABELS: Record<MeterType, string> = {
  water: 'Vízóra',
  electricity: 'Villanyóra',
  gas: 'Gázóra',
};

export interface MeterReading {
  id: number;
  email: string;
  name: string;
  date: string;
  type: MeterType;
  value: string;
  images: string[];
  status: MeterStatus;
  adminMessage?: string;
}

const KEY = 'rers_meter_readings_v2';

@Injectable({ providedIn: 'root' })
export class MeterService {
  private readonly _readings = signal<MeterReading[]>(this.load());
  readonly readings = this._readings.asReadonly();

  // false, ha a képek nem fértek el a böngésző tárolójában
  add(data: Omit<MeterReading, 'id' | 'date' | 'status' | 'adminMessage'>): boolean {
    const list = this._readings();
    const id = list.length ? Math.max(...list.map(r => r.id)) + 1 : 1;
    const reading: MeterReading = {
      ...data,
      id,
      date: new Date().toLocaleString('hu-HU'),
      status: 'Beküldve',
    };
    return this.update([reading, ...list]);
  }

  // Csak a még el nem bírált (Beküldve) leolvasás módosítható, és üzenet kötelező
  setStatus(id: number, status: MeterStatus, message: string): boolean {
    const current = this._readings().find(r => r.id === id);
    if (!current || current.status !== 'Beküldve') return false;
    if (!message.trim()) return false;

    return this.update(
      this._readings().map(r =>
        r.id === id ? { ...r, status, adminMessage: message.trim() } : r,
      ),
    );
  }

  private update(list: MeterReading[]): boolean {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      return false;
    }
    this._readings.set(list);
    return true;
  }

  private load(): MeterReading[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as MeterReading[]) : [];
    } catch {
      return [];
    }
  }
}