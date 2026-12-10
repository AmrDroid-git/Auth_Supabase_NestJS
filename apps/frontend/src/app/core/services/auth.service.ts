import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { hashPassword } from '../helpers/auth-validation';

export const TOKEN_KEY = 'auth_token';
export const USER_KEY = 'user_data';
export const PENDING_VERIFY_KEY = 'pending_verification';
export const PENDING_RESET_KEY = 'pending_password_reset';

export interface AuthResponse {
  accessToken: string;
  expiresIn?: number;
  user: Record<string, any>;
}

export interface PendingVerificationState {
  message: string;
  email: string;
  expiresAt: string;
  resendsRemaining: number;
}

export type RegisterResponse =
  | ({ requiresVerification: true } & PendingVerificationState)
  | ({ requiresVerification: false } & AuthResponse);

export interface AuthSettings {
  emailVerificationEnabled: boolean;
  captchaEnabled: boolean;
  turnstileSiteKey: string;
}

export interface AppNotification {
  type: 'success' | 'error';
  title: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private supabase: SupabaseClient;

  currentUser = signal<Record<string, any> | null>(this.loadStoredUser());
  notification = signal<AppNotification | null>(null);

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
  }

  private loadStoredUser(): Record<string, any> | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  showNotification(type: 'success' | 'error', title: string, message: string): void {
    this.notification.set({ type, title, message });
    setTimeout(() => {
      if (this.notification()?.message === message) {
        this.notification.set(null);
      }
    }, 5000);
  }

  clearNotification(): void {
    this.notification.set(null);
  }

  private saveSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.currentUser.set(res.user);
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

  setPendingVerification(state: PendingVerificationState): void {
    sessionStorage.setItem(PENDING_VERIFY_KEY, JSON.stringify(state));
  }

  getPendingVerification(): PendingVerificationState | null {
    const raw = sessionStorage.getItem(PENDING_VERIFY_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  clearPendingVerification(): void {
    sessionStorage.removeItem(PENDING_VERIFY_KEY);
  }

  setPendingReset(state: PendingVerificationState): void {
    sessionStorage.setItem(PENDING_RESET_KEY, JSON.stringify(state));
  }

  getPendingReset(): PendingVerificationState | null {
    const raw = sessionStorage.getItem(PENDING_RESET_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  clearPendingReset(): void {
    sessionStorage.removeItem(PENDING_RESET_KEY);
  }

  async getAuthSettings(): Promise<AuthSettings> {
    return firstValueFrom(
      this.http.get<AuthSettings>(`${environment.apiUrl}/auth/verification-setting`),
    );
  }

  async updateAuthSettings(patch: Partial<AuthSettings>): Promise<AuthSettings> {
    return firstValueFrom(
      this.http.patch<AuthSettings>(`${environment.apiUrl}/auth/verification-setting`, patch),
    );
  }

  async login(payload: {
    email: string;
    password: string;
    captchaToken?: string;
  }): Promise<AuthResponse> {
    const secureData = {
      email: payload.email,
      password: hashPassword(payload.password),
      ...(payload.captchaToken ? { captchaToken: payload.captchaToken } : {}),
    };
    const res = await firstValueFrom(
      this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, secureData),
    );
    this.saveSession(res);
    return res;
  }

  async register(payload: {
    name: string;
    surname: string;
    dateOfBirth: string;
    email: string;
    password: string;
    phoneNo: string;
    captchaToken?: string;
  }): Promise<RegisterResponse> {
    const secureData = {
      ...payload,
      password: hashPassword(payload.password),
    };
    const res = await firstValueFrom(
      this.http.post<RegisterResponse>(`${environment.apiUrl}/auth/register`, secureData),
    );
    if (res.requiresVerification) {
      this.setPendingVerification(res);
    } else {
      this.saveSession(res);
    }
    return res;
  }

  async verifyEmail(email: string, code: string): Promise<AuthResponse> {
    const res = await firstValueFrom(
      this.http.post<AuthResponse>(`${environment.apiUrl}/auth/verify-email`, {
        email,
        code,
      }),
    );
    this.clearPendingVerification();
    this.saveSession(res);
    return res;
  }

  async resendVerification(email: string): Promise<PendingVerificationState> {
    const res = await firstValueFrom(
      this.http.post<PendingVerificationState>(`${environment.apiUrl}/auth/resend-verification`, {
        email,
      }),
    );
    this.setPendingVerification(res);
    return res;
  }

  async forgotPassword(email: string, captchaToken?: string): Promise<PendingVerificationState> {
    const res = await firstValueFrom(
      this.http.post<PendingVerificationState>(`${environment.apiUrl}/auth/forgot-password`, {
        email,
        ...(captchaToken ? { captchaToken } : {}),
      }),
    );
    this.setPendingReset(res);
    return res;
  }

  async resendResetCode(email: string): Promise<PendingVerificationState> {
    const res = await firstValueFrom(
      this.http.post<PendingVerificationState>(`${environment.apiUrl}/auth/resend-reset-code`, {
        email,
      }),
    );
    this.setPendingReset(res);
    return res;
  }

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const res = await firstValueFrom(
      this.http.post<{ message: string }>(`${environment.apiUrl}/auth/reset-password`, {
        email,
        code,
        newPassword: hashPassword(newPassword),
      }),
    );
    this.clearPendingReset();
    return res;
  }

  async testDashboard(): Promise<string> {
    return firstValueFrom(
      this.http.get(`${environment.apiUrl}/users/test`, { responseType: 'text' }),
    );
  }

  async signInWithProvider(provider: 'google' | 'facebook' | 'github' | 'linkedin'): Promise<void> {
    const { error } = await this.supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/o-auth`,
      },
    });
    if (error) throw error;
  }

  async completeOAuthLogin(): Promise<string> {
    const {
      data: { session },
      error,
    } = await this.supabase.auth.getSession();

    if (error || !session) {
      throw new Error('OAuth session not found');
    }

    const { access_token, user } = session;
    const provider = (user.app_metadata?.['provider'] || 'GOOGLE').toUpperCase();
    const profile = {
      email: user.email,
      fullName: user.user_metadata?.['name'] || user.user_metadata?.['full_name'] || '',
      provider,
      token: access_token,
    };

    const res = await firstValueFrom(
      this.http.post<AuthResponse>(`${environment.apiUrl}/auth/oauth-login`, profile),
    );
    this.saveSession(res);
    return provider;
  }

  extractErrorMessage(err: any, fallback = 'Authentication failed'): string {
    const msg =
      err?.error?.error?.message?.message || err?.error?.message || err?.message || fallback;
    return Array.isArray(msg) ? msg[0] : msg;
  }

  async logout(): Promise<void> {
    await this.supabase.auth.signOut();
    this.clearSession();
    this.router.navigate(['/']);
  }
}
