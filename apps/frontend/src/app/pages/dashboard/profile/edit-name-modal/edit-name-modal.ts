import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProfileService, UserProfile } from '../../../../core/services/profile.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-edit-name-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="modal-backdrop" (click)="closed.emit()">
      <div class="name-modal-card" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3>Edit Full Name</h3>
            <p class="modal-sub">
              Your previous name will be saved in your name history with today's date
            </p>
          </div>
          <button type="button" class="toast-close" (click)="closed.emit()" aria-label="Close">
            ×
          </button>
        </div>

        <form (ngSubmit)="onSubmit()" class="form-stack">
          <div class="current-banner">
            <span class="current-label">Current Name</span>
            <strong>{{ profile().name }} {{ profile().surname }}</strong>
          </div>

          <div class="form-row-2">
            <div class="field-group">
              <label class="field-label" for="firstName">
                First Name <span class="req">*</span>
              </label>
              <input
                id="firstName"
                name="name"
                type="text"
                class="mantine-input"
                [class.has-error]="errors()['name']"
                maxlength="60"
                [(ngModel)]="name"
              />
              @if (errors()['name']) {
                <span class="field-error">{{ errors()['name'] }}</span>
              }
            </div>

            <div class="field-group">
              <label class="field-label" for="lastName">
                Last Name <span class="req">*</span>
              </label>
              <input
                id="lastName"
                name="surname"
                type="text"
                class="mantine-input"
                [class.has-error]="errors()['surname']"
                maxlength="60"
                [(ngModel)]="surname"
              />
              @if (errors()['surname']) {
                <span class="field-error">{{ errors()['surname'] }}</span>
              }
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="changeReason">Reason (Optional)</label>
            <input
              id="changeReason"
              name="reason"
              type="text"
              class="mantine-input"
              maxlength="150"
              placeholder="e.g. Legal name change, spelling correction..."
              [(ngModel)]="reason"
            />
          </div>

          @if (errors()['general']) {
            <span class="field-error">{{ errors()['general'] }}</span>
          }

          <div class="modal-actions">
            <button type="button" class="mantine-btn-outline" (click)="closed.emit()">
              Cancel
            </button>
            <button type="submit" class="mantine-btn" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Name' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: `
    .name-modal-card {
      background: #ffffff;
      width: 100%;
      max-width: 460px;
      border-radius: 10px;
      padding: 22px 24px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.28);
    }

    .modal-sub {
      font-size: 12px;
      color: #868e96;
      margin-top: 2px;
    }

    .current-banner {
      background: #f8f9fa;
      border: 1px solid #e9ecef;
      border-radius: 8px;
      padding: 10px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
      color: #212529;
    }

    .current-label {
      color: #868e96;
      font-weight: 500;
    }
  `,
})
export class EditNameModalComponent implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);

  profile = input.required<UserProfile>();
  closed = output<void>();
  saved = output<UserProfile>();

  saving = this.profileService.savingName;
  errors = signal<Record<string, string>>({});

  name = '';
  surname = '';
  reason = '';

  ngOnInit(): void {
    this.name = this.profile().name;
    this.surname = this.profile().surname;
  }

  validate(): boolean {
    const errs: Record<string, string> = {};
    const trimmedName = this.name.trim();
    const trimmedSurname = this.surname.trim();

    if (trimmedName.length < 2) {
      errs['name'] = 'First name must be at least 2 characters';
    }
    if (trimmedSurname.length < 1) {
      errs['surname'] = 'Last name is required';
    }
    if (trimmedName === this.profile().name && trimmedSurname === this.profile().surname) {
      errs['general'] = 'Please enter a different first or last name';
    }

    this.errors.set(errs);
    return Object.keys(errs).length === 0;
  }

  async onSubmit(): Promise<void> {
    if (!this.validate()) return;

    try {
      const updated = await this.profileService.updateMyName({
        name: this.name.trim(),
        surname: this.surname.trim(),
        reason: this.reason.trim() || null,
      });
      this.auth.showNotification(
        'success',
        'Name Updated',
        'Your name was updated and your previous name was saved to history.',
      );
      this.saved.emit(updated);
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Could not update name');
      this.auth.showNotification('error', 'Update Failed', msg);
    }
  }
}
