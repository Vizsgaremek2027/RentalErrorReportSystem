import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { METER_LABELS, MeterReading, MeterService, MeterStatus } from '../service/meter.service';
import Swal from 'sweetalert2';

interface Resident {
  email: string;
  name: string;
  latestDate: string;
  pending: number;
  accepted: number;
  rejected: number;
  readings: MeterReading[];
}

@Component({
  selector: 'app-adminmeters',
  templateUrl: './adminmeters.component.html',
  styleUrl: './adminmeters.component.css',
})
export class AdminmetersComponent {
  protected readonly meterService = inject(MeterService);
  protected readonly labels = METER_LABELS;

  protected selectedEmail = signal<string | null>(null);
  protected drafts = signal<Record<number, string>>({});
  protected viewer = signal<{ images: string[]; index: number } | null>(null);

  // Lakónként csoportosítva (a legújabb leolvasás van elöl)
  protected residents = computed<Resident[]>(() => {
    const map = new Map<string, Resident>();

    for (const r of this.meterService.readings()) {
      let g = map.get(r.email);
      if (!g) {
        g = {
          email: r.email,
          name: r.name,
          latestDate: r.date,
          pending: 0,
          accepted: 0,
          rejected: 0,
          readings: [],
        };
        map.set(r.email, g);
      }
      g.readings.push(r);
      if (r.status === 'Beküldött') g.pending++;
      else if (r.status === 'Elfogadva') g.accepted++;
      else g.rejected++;
    }

    // Akinél van elbírálatlan leolvasás, az kerül előre
    return [...map.values()].sort((a, b) => Number(b.pending > 0) - Number(a.pending > 0));
  });

  protected selected = computed<Resident | null>(() => {
    const email = this.selectedEmail();
    return email ? (this.residents().find(g => g.email === email) ?? null) : null;
  });

  protected openResident(email: string): void {
    this.selectedEmail.set(email);
  }

  protected closeResident(): void {
    this.selectedEmail.set(null);
  }

  protected setDraft(id: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.drafts.update(d => ({ ...d, [id]: value }));
  }

  protected draftFor(r: MeterReading): string {
    return this.drafts()[r.id] ?? '';
  }

  // Csak akkor lehet dönteni, ha még nincs elbírálva, és írtál üzenetet
  protected canDecide(r: MeterReading): boolean {
    return r.status === 'Beküldött' && this.draftFor(r).trim().length > 0;
  }

  protected decide(r: MeterReading, status: MeterStatus): void {
    if (!this.canDecide(r)) return;

    const ok = this.meterService.setStatus(
      r.id,
      status,
      this.draftFor(r)
    );

    if (ok) {
      this.drafts.update(d => {
        const { [r.id]: _removed, ...rest } = d;
        return rest;
      });

      Swal.fire({
        title: status === 'Elfogadva'
          ? 'Sikeres elfogadás!'
          : 'Sikeres elutasítás!',

        text: status === 'Elfogadva'
          ? 'A leolvasás sikeresen elfogadva.'
          : 'A leolvasás sikeresen elutasítva.',

        icon: 'success',
        confirmButtonText: 'Rendben'
      });
    } else {
      Swal.fire({
        title: 'Hiba történt!',
        text: 'A leolvasás státuszát nem sikerült módosítani.',
        icon: 'error',
        confirmButtonText: 'Rendben'
      });
    }
  }

  protected openViewer(images: string[], index: number): void {
    this.viewer.set({ images, index });
  }

  protected closeViewer(): void {
    this.viewer.set(null);
  }

  protected next(): void {
    const v = this.viewer();
    if (v) this.viewer.set({ ...v, index: (v.index + 1) % v.images.length });
  }

  protected prev(): void {
    const v = this.viewer();
    if (v) this.viewer.set({ ...v, index: (v.index - 1 + v.images.length) % v.images.length });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.viewer()) this.closeViewer();
    else this.closeResident();
  }

  protected showAlert(r: MeterReading, status: MeterStatus): void {
    if (!this.canDecide(r)) return;

    Swal.fire({
      title: status === 'Elfogadva'
        ? 'Biztosan elfogadod ezt a leolvasást?'
        : 'Biztosan elutasítod ezt a leolvasást?',

      text: 'Később nem lesz lehetőség a módosításra.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Elfogadom',
      cancelButtonText: 'Elutasítom',
      confirmButtonColor: status === 'Elfogadva'
        ? '#067c20'
        : '#db1d1d',
      cancelButtonColor: '#6c757da4'

    }).then((result) => {
      if (result.isConfirmed) {
        this.decide(r, status);
      }
    });
  }
}