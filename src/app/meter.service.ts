import { Injectable, signal } from '@angular/core';

export type MeterStatus = 'Beküldve' | 'Elfogadva' | 'Elutasítva';

export interface MeterReading {
  id: number;
  email: string;
  name: string;
  date: string;
  cubicMeter: string;
  litreMeter: string;
  electricity: string;
  gas: string;
  status: MeterStatus;
}

const KEY = 'rers_meter_readings';

@Injectable({ providedIn: 'root' })
export class MeterService {
  private readonly _readings = signal<MeterReading[]>(this.load());
  readonly readings = this._readings.asReadonly();

  add(data: Omit<MeterReading, 'id' | 'date' | 'status'>): void {
    const list = this._readings();
    const id = list.length ? Math.max(...list.map(r => r.id)) + 1 : 1;
    const reading: MeterReading = {
      ...data,
      id,
      date: new Date().toLocaleString('hu-HU'),
      status: 'Beküldve',
    };
    this.update([reading, ...list]);
  }

  setStatus(id: number, status: MeterStatus): void {
    this.update(this._readings().map(r => (r.id === id ? { ...r, status } : r)));
  }

  private update(list: MeterReading[]): void {
    this._readings.set(list);
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      // ha nincs tárolás, az adat csak az oldal frissítéséig él
    }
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