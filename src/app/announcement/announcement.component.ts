import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AnnouncementService } from '../service/announcement.service';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-announcement',
  imports: [ReactiveFormsModule],
  templateUrl: './announcement.component.html',
  styleUrl: './announcement.component.css',
})
export class AnnouncementComponent {
  protected readonly auth = inject(AuthService);
  protected readonly service = inject(AnnouncementService);
  private readonly fb = inject(FormBuilder);

  protected form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    text: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
  });

  protected published = signal(false);
  protected error = signal('');
  protected pendingDelete = signal<number | null>(null);

  protected publish(): void {
    this.published.set(false);
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { title, text } = this.form.getRawValue();
    const ok = this.service.add(title, text);

    if (!ok) {
      this.error.set('A közleményt nem sikerült közzétenni.');
      return;
    }

    this.form.reset({ title: '', text: '' });
    this.published.set(true);
  }

  protected askDelete(id: number): void {
    this.pendingDelete.set(id);
  }

  protected cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  protected confirmDelete(id: number): void {
    this.service.remove(id);
    this.pendingDelete.set(null);
  }
}