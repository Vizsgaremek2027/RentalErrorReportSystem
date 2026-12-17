import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../service/auth.service';
import { MeterService } from '../service/meter.service';
import { ReportService } from '../service/report.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent {
  protected readonly auth = inject(AuthService);
  private readonly reportService = inject(ReportService);
  private readonly meterService = inject(MeterService);
  private readonly fb = inject(FormBuilder);

  protected editing = signal(false);
  protected changingPw = signal(false);
  protected infoMsg = signal('');
  protected infoError = signal('');
  protected pwMsg = signal('');
  protected pwError = signal('');

  protected infoForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email]],
  });

  protected pwForm = this.fb.nonNullable.group({
    current: ['', Validators.required],
    next: ['', [Validators.required, Validators.minLength(6)]],
    confirm: ['', Validators.required],
  });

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
          value: this.meterService.readings().filter(r => r.status === 'Beküldött').length,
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

  // ===== Név és e-mail cím (csak lakónak) =====
  protected startEdit(): void {
    const u = this.auth.user();
    if (!u || this.auth.isAdmin()) return;
    this.infoForm.reset({ name: u.name, email: u.email });
    this.infoMsg.set('');
    this.infoError.set('');
    this.editing.set(true);
  }

  protected cancelEdit(): void {
    this.editing.set(false);
    this.infoError.set('');
  }

  protected saveInfo(): void {
    this.infoError.set('');

    if (this.infoForm.invalid) {
      this.infoForm.markAllAsTouched();
      return;
    }

    const old = this.auth.user();
    if (!old) return;

    const { name, email } = this.infoForm.getRawValue();
    const result = this.auth.updateProfile(name, email);

    if (!result.ok) {
      this.infoError.set(result.error);
      return;
    }

    // A korábbi leolvasások kövessék az új nevet és e-mail címet
    const updated = this.auth.user();
    if (updated) {
      this.meterService.renameUser(old.email, updated.email, updated.name);
    }

    this.editing.set(false);
    this.infoMsg.set('Az adataidat frissítettük.');
  }

  // ===== Jelszó (csak lakónak) =====
  protected startPw(): void {
    if (this.auth.isAdmin()) return;
    this.pwForm.reset({ current: '', next: '', confirm: '' });
    this.pwMsg.set('');
    this.pwError.set('');
    this.changingPw.set(true);
  }

  protected cancelPw(): void {
    this.changingPw.set(false);
    this.pwError.set('');
  }

  protected savePassword(): void {
    this.pwError.set('');

    if (this.pwForm.invalid) {
      this.pwForm.markAllAsTouched();
      return;
    }

    const { current, next, confirm } = this.pwForm.getRawValue();

    if (next !== confirm) {
      this.pwError.set('A két új jelszó nem egyezik.');
      return;
    }

    const result = this.auth.changePassword(current, next);

    if (!result.ok) {
      this.pwError.set(result.error);
      return;
    }

    this.changingPw.set(false);
    this.pwMsg.set('A jelszavadat módosítottuk.');
  }
}