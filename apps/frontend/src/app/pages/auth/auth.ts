import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { validateAuthForm } from '../../core/helpers/auth-validation';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule],
  templateUrl: './auth.html',
})
export class AuthPageComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private router = inject(Router);

  private turnstileWidgetId: string | null = null;
  private scriptPollId: ReturnType<typeof setInterval> | null = null;

  @ViewChild('turnstileContainer')
  set turnstileContainer(el: ElementRef<HTMLDivElement> | undefined) {
    if (el?.nativeElement) {
      this.renderTurnstile(el.nativeElement);
    } else {
      this.cleanupTurnstile();
    }
  }

  type = signal<'login' | 'register'>('login');
  loading = signal(false);
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  turnstileSiteKey = signal('3x00000000000000000000FF');
  captchaEnabled = signal(false);
  captchaToken = signal('');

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

  async ngOnInit(): Promise<void> {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/user-dashboard']);
      return;
    }

    try {
      const settings = await this.auth.getAuthSettings();
      if (settings.turnstileSiteKey) {
        this.turnstileSiteKey.set(settings.turnstileSiteKey);
      }
      this.captchaEnabled.set(settings.captchaEnabled);
    } catch {
      this.captchaEnabled.set(true);
    }
  }

  ngOnDestroy(): void {
    this.cleanupTurnstile();
  }

  private renderTurnstile(container: HTMLElement): void {
    if (this.turnstileWidgetId) return;

    const tryRender = () => {
      if (window.turnstile && container) {
        if (this.scriptPollId) {
          clearInterval(this.scriptPollId);
          this.scriptPollId = null;
        }
        this.turnstileWidgetId = window.turnstile.render(container, {
          sitekey: this.turnstileSiteKey(),
          theme: 'light',
          callback: (token: string) => {
            this.captchaToken.set(token);
            if (this.errors()['captcha']) {
              const updated = { ...this.errors() };
              delete updated['captcha'];
              this.errors.set(updated);
            }
          },
          'expired-callback': () => this.captchaToken.set(''),
          'error-callback': () => this.captchaToken.set(''),
        });
        return true;
      }
      return false;
    };

    if (!tryRender()) {
      this.scriptPollId = setInterval(tryRender, 200);
    }
  }

  private cleanupTurnstile(): void {
    if (this.scriptPollId) {
      clearInterval(this.scriptPollId);
      this.scriptPollId = null;
    }
    if (this.turnstileWidgetId && window.turnstile) {
      window.turnstile.remove(this.turnstileWidgetId);
      this.turnstileWidgetId = null;
    }
    this.captchaToken.set('');
  }

  private resetCaptcha(): void {
    this.captchaToken.set('');
    if (this.turnstileWidgetId && window.turnstile) {
      window.turnstile.reset(this.turnstileWidgetId);
    }
  }

  toggleMode(): void {
    this.type.set(this.type() === 'login' ? 'register' : 'login');
    this.errors.set({});
    if (this.captchaEnabled()) {
      this.resetCaptcha();
    }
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

    if (this.captchaEnabled() && !this.captchaToken()) {
      validationErrors['captcha'] = 'Please complete the security check above.';
    }

    this.errors.set(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    this.loading.set(true);
    try {
      const token = this.captchaEnabled() ? this.captchaToken() : undefined;

      if (mode === 'register') {
        const res = await this.auth.register({
          name: this.name,
          surname: this.surname,
          dateOfBirth: this.dateOfBirth,
          email: this.email.trim().toLowerCase(),
          password: this.password,
          phoneNo: this.phoneNo,
          captchaToken: token,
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
          captchaToken: token,
        });
        this.auth.showNotification('success', 'Success', 'Login successful!');
        this.router.navigate(['/user-dashboard']);
      }
    } catch (err) {
      if (this.captchaEnabled()) {
        this.resetCaptcha();
      }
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
    if (this.captchaEnabled() && !this.captchaToken()) {
      this.auth.showNotification(
        'error',
        'CAPTCHA Required',
        'Please complete the security check on the form first.',
      );
      return;
    }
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
      const token = this.captchaEnabled() ? this.captchaToken() : undefined;
      await this.auth.forgotPassword(cleanedEmail, token);
      this.auth.showNotification(
        'success',
        'Reset Code Sent',
        'Check your Gmail (and Spam folder) for your 6-digit reset code.',
      );
      this.forgotModalOpen.set(false);
      this.forgotEmail = '';
      this.router.navigate(['/reset-password']);
    } catch (err) {
      if (this.captchaEnabled()) {
        this.resetCaptcha();
      }
      this.forgotModalOpen.set(false);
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
