import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-verify-email',
  imports: [FormsModule],
  templateUrl: './verify-email.html',
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = signal('');
  code = '';
  loading = signal(false);
  resending = signal(false);
  errorMsg = signal('');

  resendsRemaining = signal(3);
  secondsLeft = signal(240);
  resendCooldown = signal(15);

  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const pending = this.auth.getPendingVerification();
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
    if (this.errorMsg()) {
      this.errorMsg.set('');
    }
  }

  async onVerify(): Promise<void> {
    if (this.secondsLeft() === 0) {
      this.errorMsg.set('Code expired. Please click "Resend code" below.');
      return;
    }
    if (this.code.length !== 6) {
      this.errorMsg.set('Please enter the 6-digit verification code.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set('');

    try {
      await this.auth.verifyEmail(this.email(), this.code);
      this.auth.showNotification('success', 'Verified', 'Your email has been verified! Welcome.');
      this.router.navigate(['/user-dashboard']);
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Verification failed');
      this.errorMsg.set(msg);
      this.auth.showNotification('error', 'Verification Error', msg);
    } finally {
      this.loading.set(false);
    }
  }

  async onResend(): Promise<void> {
    if (this.resendsRemaining() <= 0 || this.resendCooldown() > 0 || this.resending()) {
      return;
    }

    this.resending.set(true);
    this.errorMsg.set('');

    try {
      const updated = await this.auth.resendVerification(this.email());
      this.resendsRemaining.set(updated.resendsRemaining);
      this.syncCountdown(updated.expiresAt);
      this.resendCooldown.set(15);
      this.code = '';

      this.auth.showNotification(
        'success',
        'New Code Sent',
        `We sent a fresh 6-digit code to ${this.email()}.`,
      );
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Could not resend code');
      this.errorMsg.set(msg);
      this.auth.showNotification('error', 'Error', msg);
    } finally {
      this.resending.set(false);
    }
  }

  backToRegister(): void {
    this.auth.clearPendingVerification();
    this.router.navigate(['/']);
  }
}
