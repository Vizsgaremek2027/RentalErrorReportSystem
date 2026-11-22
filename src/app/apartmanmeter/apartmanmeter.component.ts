import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { submit } from '@angular/forms/signals';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  imports: [ReactiveFormsModule, RouterOutlet],
  selector: 'app-apartmanmeter',
  styleUrl: './apartmanmeter.component.css',
  templateUrl: './apartmanmeter.component.html',
})
export class ApartmanmeterComponent {
  builder = inject(FormBuilder);

  waterMeterForm = this.builder.group({
    cubicMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]],
    litreMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]]
  })

  electricityMeterForm = this.builder.group({
    electricityMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]]
  })

  gasMeterForm = this.builder.group({
    gasMeter: ['', [Validators.required, Validators.pattern(/^\d+([.,]\d{1,2})?$/)]]
  })

  submit() {
    if (this.waterMeterForm.valid && 
      this.electricityMeterForm.valid && 
      this.gasMeterForm.valid) {
      const cubicMeter = this.waterMeterForm.get('cubicMeter')?.value;
      const litreMeter = this.waterMeterForm.get('litreMeter')?.value;
      const electricityMeter = this.electricityMeterForm.get('electricityMeter')?.value;
      const gasMeter = this.gasMeterForm.get('gasMeter')?.value;
    }
  }

  }
