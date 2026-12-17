import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { MeterService } from '../service/meter.service';
import { ReportService } from '../service/report.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent {
  protected readonly auth = inject(AuthService);
  private readonly reportService = inject(ReportService);
  private readonly meterService = inject(MeterService);

  protected initial = computed(() =>
    (this.auth.user()?.name ?? '?').trim().charAt(0).toUpperCase(),
  );

  protected roleLabel = computed(() => (this.auth.isAdmin() ? 'Adminisztrátor' : 'Lakó'));

  protected stats = computed(() => {
    const user = this.auth.user();
    if (!user) return [];

    if (this.auth.isAdmin()) {
      return [
        { label: 'Összes hibabejelentés', value: this.reportService.reports().length },
        {
          label: 'Elbírálásra váró leolvasás',
          value: this.meterService.readings().filter(r => r.status === 'Beküldve').length,
        },
      ];
    }

    return [
      {
        label: 'Saját hibabejelentéseim',
        value: this.reportService.reports().filter(r => r.reporter === user.name).length,
      },
      {
        label: 'Saját leolvasásaim',
        value: this.meterService.readings().filter(r => r.email === user.email).length,
      },
    ];
  });
}