import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth-settings',
  templateUrl: './auth-settings.html',
})
export class AuthSettingsComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(true);
  saving = signal(false);
  emailVerificationEnabled = signal(true);

  async ngOnInit(): Promise<void> {
    try {
      const res = await this.auth.getVerificationSetting();
      this.emailVerificationEnabled.set(res.emailVerificationEnabled);
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to load verification setting'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  async toggleVerification(): Promise<void> {
    if (this.saving()) return;

    const nextState = !this.emailVerificationEnabled();
    this.saving.set(true);

    try {
      const res = await this.auth.updateVerificationSetting(nextState);
      this.emailVerificationEnabled.set(res.emailVerificationEnabled);
      this.auth.showNotification(
        'success',
        'Setting Updated',
        res.emailVerificationEnabled
          ? 'Email OTP verification is now ENABLED for new registrations.'
          : 'Email OTP verification is now DISABLED. New users register immediately.',
      );
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to update setting'),
      );
    } finally {
      this.saving.set(false);
    }
  }

  goToAuth(): void {
    this.router.navigate(['/']);
  }
}
