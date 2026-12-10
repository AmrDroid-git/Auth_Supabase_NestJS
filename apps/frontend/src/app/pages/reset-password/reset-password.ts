import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { validateAuthForm } from '../../core/helpers/auth-validation';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule],
  templateUrl: './reset-password.html',
})
export class ResetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  token = signal('');
  tokenValid = signal<boolean | null>(null);
  loading = signal(false);

  newPassword = '';
  confirmPassword = '';
  errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const tokenParam = this.route.snapshot.queryParamMap.get('token');
    if (tokenParam) {
      this.token.set(tokenParam);
      this.tokenValid.set(true);
    } else {
      this.tokenValid.set(false);
    }
  }

  backToLogin(): void {
    this.router.navigate(['/']);
  }

  async handleResetPassword(): Promise<void> {
    const validationErrors = validateAuthForm('reset-password', {
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword,
    });
    this.errors.set(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    this.loading.set(true);
    try {
      await this.auth.resetPassword(this.token(), this.newPassword);
      this.auth.showNotification(
        'success',
        'Success',
        'Password reset successful! You can now login with your new password.',
      );
      setTimeout(() => this.router.navigate(['/']), 2000);
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to reset password'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
