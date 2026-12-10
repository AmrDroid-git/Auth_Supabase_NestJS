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
  savingVerification = signal(false);
  savingCaptcha = signal(false);

  emailVerificationEnabled = signal(true);
  captchaEnabled = signal(true);

  async ngOnInit(): Promise<void> {
    try {
      const res = await this.auth.getAuthSettings();
      this.emailVerificationEnabled.set(res.emailVerificationEnabled);
      this.captchaEnabled.set(res.captchaEnabled);
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to load auth settings'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  async toggleEmailVerification(): Promise<void> {
    if (this.savingVerification()) return;

    const nextState = !this.emailVerificationEnabled();
    this.savingVerification.set(true);

    try {
      const res = await this.auth.updateAuthSettings({
        emailVerificationEnabled: nextState,
      });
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
        this.auth.extractErrorMessage(err, 'Failed to update email verification setting'),
      );
    } finally {
      this.savingVerification.set(false);
    }
  }

  async toggleCaptcha(): Promise<void> {
    if (this.savingCaptcha()) return;

    const nextState = !this.captchaEnabled();
    this.savingCaptcha.set(true);

    try {
      const res = await this.auth.updateAuthSettings({
        captchaEnabled: nextState,
      });
      this.captchaEnabled.set(res.captchaEnabled);
      this.auth.showNotification(
        'success',
        'Setting Updated',
        res.captchaEnabled
          ? 'Cloudflare Turnstile CAPTCHA is now ENABLED on Login & Register.'
          : 'Cloudflare Turnstile CAPTCHA is now DISABLED.',
      );
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to update CAPTCHA setting'),
      );
    } finally {
      this.savingCaptcha.set(false);
    }
  }

  goToAuth(): void {
    this.router.navigate(['/']);
  }
}
