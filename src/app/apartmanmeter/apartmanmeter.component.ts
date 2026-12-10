import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../service/auth.service';
import { METER_LABELS, MeterService, MeterType } from '../service/meter.service';

@Component({
  imports: [ReactiveFormsModule, NgTemplateOutlet],
  selector: 'app-apartmanmeter',
  styleUrl: './apartmanmeter.component.css',
  templateUrl: './apartmanmeter.component.html',
})
export class ApartmanmeterComponent {
  builder = inject(FormBuilder);
  auth = inject(AuthService);
  meterService = inject(MeterService);

  readonly labels = METER_LABELS;

  // Képbeállítások
  readonly allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  readonly accept = 'image/jpeg,image/png,image/webp';
  readonly maxImages = 5;
  readonly maxSizeMb = 5;
  readonly photoRequiredMessage = 'A kép csatolása kötelező: csatolj legalább egy képet a mérőóráról.';

  // Vízóra: csak a köbmétert kell megadni, a liter automatikusan számolódik
  waterMeterForm = this.builder.group({
    cubicMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,3})?$/)]],
  });

  electricityMeterForm = this.builder.group({
    electricityMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
  });

  gasMeterForm = this.builder.group({
    gasMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
  });

  photos = signal<Record<MeterType, string[]>>({ water: [], electricity: [], gas: [] });
  errors = signal<Record<MeterType, string>>({ water: '', electricity: '', gas: '' });
  sentType = signal<MeterType | null>(null);

  myReadings() {
    const email = this.auth.user()?.email;
    return this.meterService.readings().filter(r => r.email === email);
  }

  photosFor(type: MeterType): string[] {
    return this.photos()[type];
  }

  errorFor(type: MeterType): string {
    return this.errors()[type];
  }

  // 1 m³ = 1000 liter
  litres(): string {
    const raw = this.waterMeterForm.controls.cubicMeter.value;
    if (raw === null || raw === '') return '';
    const n = Number(String(raw).replace(',', '.'));
    return Number.isFinite(n) ? String(Math.round(n * 1000)) : '';
  }

  // ===== Beküldés (mindegyik óra külön, kép kötelező) =====
  submitWater() {
    const formOk = this.waterMeterForm.valid;
    const photoOk = this.requirePhoto('water');
    if (!formOk) this.waterMeterForm.markAllAsTouched();
    if (!formOk || !photoOk) return;

    const cubic = String(this.waterMeterForm.value.cubicMeter);
    this.send('water', `${cubic} m³ (${this.litres()} l)`, () => this.waterMeterForm.reset());
  }

  submitElectricity() {
    const formOk = this.electricityMeterForm.valid;
    const photoOk = this.requirePhoto('electricity');
    if (!formOk) this.electricityMeterForm.markAllAsTouched();
    if (!formOk || !photoOk) return;

    const v = this.electricityMeterForm.value;
    this.send('electricity', `${v.electricityMeter} kWh`, () => this.electricityMeterForm.reset());
  }

  submitGas() {
    const formOk = this.gasMeterForm.valid;
    const photoOk = this.requirePhoto('gas');
    if (!formOk) this.gasMeterForm.markAllAsTouched();
    if (!formOk || !photoOk) return;

    const v = this.gasMeterForm.value;
    this.send('gas', `${v.gasMeter} m³`, () => this.gasMeterForm.reset());
  }

  private requirePhoto(type: MeterType): boolean {
    if (this.photos()[type].length === 0) {
      this.setError(type, this.photoRequiredMessage);
      return false;
    }
    return true;
  }

  private send(type: MeterType, value: string, reset: () => void) {
    const user = this.auth.user();
    if (!user) return;

    const ok = this.meterService.add({
      email: user.email,
      name: user.name,
      type,
      value,
      images: this.photos()[type],
    });

    if (!ok) {
      this.setError(type, 'A leolvasás nem fért el a böngésző tárolójában. Csatolj kevesebb vagy kisebb képet.');
      return;
    }

    reset();
    this.setPhotos(type, []);
    this.setError(type, '');
    this.sentType.set(type);
  }

  // ===== Képek =====
  async onFiles(type: MeterType, event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    input.value = '';

    this.sentType.set(null);
    this.setError(type, '');
    if (!files.length) return;

    const messages: string[] = [];
    const current = this.photos()[type];

    const valid = files.filter(f => {
      if (!this.allowedTypes.includes(f.type)) {
        messages.push(`${f.name}: nem támogatott formátum (csak JPG, PNG, WEBP).`);
        return false;
      }
      if (f.size > this.maxSizeMb * 1024 * 1024) {
        messages.push(`${f.name}: túl nagy (legfeljebb ${this.maxSizeMb} MB).`);
        return false;
      }
      return true;
    });

    const room = Math.max(this.maxImages - current.length, 0);
    if (valid.length > room) {
      messages.push(`Óránként legfeljebb ${this.maxImages} képet csatolhatsz.`);
    }

    try {
      const urls = await Promise.all(valid.slice(0, room).map(f => this.resizeImage(f)));
      this.setPhotos(type, [...current, ...urls]);
    } catch {
      messages.push('Nem sikerült beolvasni a képet.');
    }

    this.setError(type, messages.join(' '));
  }

  removePhoto(type: MeterType, index: number) {
    this.setPhotos(type, this.photos()[type].filter((_, i) => i !== index));
  }

  private setPhotos(type: MeterType, list: string[]) {
    this.photos.update(p => ({ ...p, [type]: list }));
  }

  private setError(type: MeterType, message: string) {
    this.errors.update(e => ({ ...e, [type]: message }));
  }

  private resizeImage(file: File, maxSize = 800): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Hibás kép'));
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  }
}