import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { MeterService } from '../meter.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-apartmanmeter',
  styleUrl: './apartmanmeter.component.css',
  templateUrl: './apartmanmeter.component.html',
})
export class ApartmanmeterComponent {
  builder = inject(FormBuilder);
  auth = inject(AuthService);
  meterService = inject(MeterService);

  sent = signal(false);

  waterMeterForm = this.builder.group({
    cubicMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
    litreMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
  });

  electricityMeterForm = this.builder.group({
    electricityMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
  });

  gasMeterForm = this.builder.group({
    gasMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
  });

  myReadings() {
    const email = this.auth.user()?.email;
    return this.meterService.readings().filter(r => r.email === email);
  }

  submit() {
    this.sent.set(false);

    if (
      this.waterMeterForm.invalid ||
      this.electricityMeterForm.invalid ||
      this.gasMeterForm.invalid
    ) {
      this.waterMeterForm.markAllAsTouched();
      this.electricityMeterForm.markAllAsTouched();
      this.gasMeterForm.markAllAsTouched();
      return;
    }

    const user = this.auth.user();
    if (!user) return;

    this.meterService.add({
      email: user.email,
      name: user.name,
      cubicMeter: String(this.waterMeterForm.value.cubicMeter ?? ''),
      litreMeter: String(this.waterMeterForm.value.litreMeter ?? ''),
      electricity: String(this.electricityMeterForm.value.electricityMeter ?? ''),
      gas: String(this.gasMeterForm.value.gasMeter ?? ''),
    });

    this.waterMeterForm.reset();
    this.electricityMeterForm.reset();
    this.gasMeterForm.reset();
    this.sent.set(true);
  }
}