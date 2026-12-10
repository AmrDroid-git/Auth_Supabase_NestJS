import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { validateAuthForm } from '../../core/helpers/auth-validation';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule],
  templateUrl: './auth.html',
})
export class AuthPageComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  type = signal<'login' | 'register'>('login');
  loading = signal(false);
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  today = new Date().toISOString().split('T')[0];

  name = '';
  surname = '';
  email = '';
  dateOfBirth = '';
  password = '';
  confirmPassword = '';
  phoneNo = '';

  errors = signal<Record<string, string>>({});

  // Forgot Password Modal
  forgotModalOpen = signal(false);
  forgotLoading = signal(false);
  forgotEmail = '';
  forgotError = signal('');

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/user-dashboard']);
    }
  }

  toggleMode(): void {
    this.type.set(this.type() === 'login' ? 'register' : 'login');
    this.errors.set({});
  }

  async onSubmit(): Promise<void> {
    const mode = this.type();
    const validationErrors = validateAuthForm(mode, {
      name: this.name,
      surname: this.surname,
      email: this.email,
      dateOfBirth: this.dateOfBirth,
      password: this.password,
      confirmPassword: this.confirmPassword,
      phoneNo: this.phoneNo,
    });

    this.errors.set(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    this.loading.set(true);
    try {
      if (mode === 'register') {
        const res = await this.auth.register({
          name: this.name,
          surname: this.surname,
          dateOfBirth: this.dateOfBirth,
          email: this.email.trim().toLowerCase(),
          password: this.password,
          phoneNo: this.phoneNo,
        });

        if (res.requiresVerification) {
          this.auth.showNotification(
            'success',
            'Code Sent',
            'Please check your Gmail (and Spam folder) for your 6-digit code.',
          );
          this.router.navigate(['/verify-email']);
        } else {
          this.auth.showNotification('success', 'Account Created', 'Registration successful!');
          this.router.navigate(['/user-dashboard']);
        }
      } else {
        await this.auth.login({
          email: this.email,
          password: this.password,
        });
        this.auth.showNotification('success', 'Success', 'Login successful!');
        this.router.navigate(['/user-dashboard']);
      }
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Authentication failed'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  async loginWith(provider: 'google' | 'facebook'): Promise<void> {
    this.loading.set(true);
    try {
      await this.auth.signInWithProvider(provider);
    } catch (err) {
      this.loading.set(false);
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, `${provider} login failed`),
      );
    }
  }

  openForgotModal(): void {
    this.forgotEmail = '';
    this.forgotError.set('');
    this.forgotModalOpen.set(true);
  }

  async handleForgotPassword(): Promise<void> {
    const cleanedEmail = this.forgotEmail.trim().toLowerCase();
    if (!/^\S+@\S+$/.test(cleanedEmail)) {
      this.forgotError.set('Invalid email');
      return;
    }
    this.forgotError.set('');
    this.forgotLoading.set(true);

    try {
      await this.auth.forgotPassword(cleanedEmail);
      this.auth.showNotification(
        'success',
        'Reset Code Sent',
        'Check your Gmail (and Spam folder) for your 6-digit reset code.',
      );
      this.forgotModalOpen.set(false);
      this.forgotEmail = '';
      this.router.navigate(['/reset-password']);
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to send reset code'),
      );
    } finally {
      this.forgotLoading.set(false);
    }
  }
}
