import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { validateAuthForm } from '../../core/helpers/auth-validation';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule],
  templateUrl: './reset-password.html',
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private auth = inject(AuthService);

  email = signal('');
  code = '';
  newPassword = '';
  confirmPassword = '';

  showNewPassword = signal(false);
  showConfirmPassword = signal(false);

  loading = signal(false);
  resending = signal(false);
  errors = signal<Record<string, string>>({});

  resendsRemaining = signal(3);
  secondsLeft = signal(240);
  resendCooldown = signal(15);

  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const pending = this.auth.getPendingReset();
    if (!pending?.email) {
      this.router.navigate(['/']);
      return;
    }

    this.email.set(pending.email);
    this.resendsRemaining.set(pending.resendsRemaining);
    this.syncCountdown(pending.expiresAt);

    this.timerId = setInterval(() => {
      if (this.secondsLeft() > 0) {
        this.secondsLeft.update((v) => v - 1);
      }
      if (this.resendCooldown() > 0) {
        this.resendCooldown.update((v) => v - 1);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  private syncCountdown(expiresAtIso: string): void {
    const diffSec = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000));
    this.secondsLeft.set(diffSec);
  }

  formattedTime(): string {
    const total = this.secondsLeft();
    const mins = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  }

  onCodeInput(value: string): void {
    this.code = value.replace(/\D/g, '').slice(0, 6);
    if (this.errors()['code']) {
      const updated = { ...this.errors() };
      delete updated['code'];
      this.errors.set(updated);
    }
  }

  async handleResetPassword(): Promise<void> {
    const validationErrors = validateAuthForm('reset-password', {
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword,
    });

    if (this.secondsLeft() === 0) {
      validationErrors['code'] = 'Code expired. Please click "Resend Code" below.';
    } else if (this.code.length !== 6) {
      validationErrors['code'] = 'Please enter the 6-digit verification code.';
    }

    this.errors.set(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    this.loading.set(true);
    try {
      await this.auth.resetPassword(this.email(), this.code, this.newPassword);
      this.auth.showNotification(
        'success',
        'Password Updated',
        'Password reset successful! You can now log in with your new password.',
      );
      this.router.navigate(['/']);
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Failed to reset password');
      this.errors.set({ ...this.errors(), code: msg });
      this.auth.showNotification('error', 'Error', msg);
    } finally {
      this.loading.set(false);
    }
  }

  async onResend(): Promise<void> {
    if (this.resendsRemaining() <= 0 || this.resendCooldown() > 0 || this.resending()) {
      return;
    }

    this.resending.set(true);
    try {
      const updated = await this.auth.resendResetCode(this.email());
      this.resendsRemaining.set(updated.resendsRemaining);
      this.syncCountdown(updated.expiresAt);
      this.resendCooldown.set(15);
      this.code = '';
      this.errors.set({});

      this.auth.showNotification(
        'success',
        'New Code Sent',
        `We sent a fresh 6-digit reset code to ${this.email()}.`,
      );
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Could not resend code');
      this.auth.showNotification('error', 'Error', msg);
    } finally {
      this.resending.set(false);
    }
  }

  backToLogin(): void {
    this.auth.clearPendingReset();
    this.router.navigate(['/']);
  }
}
