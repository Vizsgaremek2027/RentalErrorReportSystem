import { Component, inject } from '@angular/core';
import { MeterService, MeterStatus } from '../meter.service';

@Component({
  selector: 'app-adminmeters',
  templateUrl: './adminmeters.component.html',
  styleUrl: './adminmeters.component.css',
})
export class AdminmetersComponent {
  protected readonly meterService = inject(MeterService);

  protected setStatus(id: number, status: MeterStatus): void {
    this.meterService.setStatus(id, status);
  }
}