import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService, USER_KEY } from './auth.service';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
export type ProfileVisibility = 'PUBLIC' | 'FRIENDS_ONLY' | 'PRIVATE';
export type AddressType = 'SHIPPING' | 'BILLING' | 'BOTH';
export type PhotoKind = 'avatar' | 'cover';

export interface UserAddress {
  id?: string;
  label?: string | null;
  type: AddressType;
  recipientName: string;
  phoneNo: string;
  streetLine1: string;
  streetLine2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  countryCode: string;
  isDefault?: boolean;
}

export interface UserPreference {
  profileVisibility: ProfileVisibility;
  showOnlineStatus: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  marketingEmails: boolean;
  theme: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  surname: string;
  dateOfBirth: string | null;
  phoneNo: string | null;
  provider: string;
  username: string | null;
  bio: string | null;
  gender: Gender | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  status: string;
  isVerified: boolean;
  locale: string;
  currency: string;
  timezone: string | null;
  createdAt: string;
  roles: string[];
  preferences: UserPreference | null;
  addresses: UserAddress[];
  nameHistory: UserNameHistoryItem[];
}

export interface UpdateProfilePayload {
  username?: string | null;
  bio?: string | null;
  gender?: Gender | null;
  locale?: string;
  currency?: string;
  timezone?: string | null;
  profileVisibility?: ProfileVisibility;
  showOnlineStatus?: boolean;
  defaultAddress?: Omit<UserAddress, 'id' | 'isDefault'>;
}

export interface UserNameHistoryItem {
  id: string;
  oldName: string;
  oldSurname: string;
  reason: string | null;
  changedAt: string;
}

export interface UpdateNamePayload {
  name: string;
  surname: string;
  reason?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  profile = signal<UserProfile | null>(null);
  loading = signal(false);
  saving = signal(false);
  uploadingPhoto = signal(false);
  savingName = signal(false);

  private syncAuthUser(updated: UserProfile): void {
    const stored = this.auth.currentUser();
    if (!stored) return;
    const merged = {
      ...stored,
      name: updated.name,
      surname: updated.surname,
      username: updated.username,
      bio: updated.bio,
      avatarUrl: updated.avatarUrl,
      coverUrl: updated.coverUrl,
      locale: updated.locale,
      currency: updated.currency,
    };
    localStorage.setItem(USER_KEY, JSON.stringify(merged));
    this.auth.currentUser.set(merged);
  }

  async updateMyName(payload: UpdateNamePayload): Promise<UserProfile> {
    this.savingName.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<UserProfile>(`${environment.apiUrl}/users/me/name`, payload),
      );
      this.profile.set(updated);
      this.syncAuthUser(updated);
      return updated;
    } finally {
      this.savingName.set(false);
    }
  }

  async loadMyProfile(): Promise<UserProfile> {
    this.loading.set(true);
    try {
      const data = await firstValueFrom(
        this.http.get<UserProfile>(`${environment.apiUrl}/users/me`),
      );
      this.profile.set(data);
      this.syncAuthUser(data);
      return data;
    } finally {
      this.loading.set(false);
    }
  }

  async updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<UserProfile>(`${environment.apiUrl}/users/me`, payload),
      );
      this.profile.set(updated);
      this.syncAuthUser(updated);
      return updated;
    } finally {
      this.saving.set(false);
    }
  }

  async uploadPhoto(kind: PhotoKind, file: File): Promise<UserProfile> {
    this.uploadingPhoto.set(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const updated = await firstValueFrom(
        this.http.post<UserProfile>(`${environment.apiUrl}/users/me/${kind}`, formData),
      );
      this.profile.set(updated);
      this.syncAuthUser(updated);
      return updated;
    } finally {
      this.uploadingPhoto.set(false);
    }
  }

  async deletePhoto(kind: PhotoKind): Promise<UserProfile> {
    this.uploadingPhoto.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.delete<UserProfile>(`${environment.apiUrl}/users/me/${kind}`),
      );
      this.profile.set(updated);
      this.syncAuthUser(updated);
      return updated;
    } finally {
      this.uploadingPhoto.set(false);
    }
  }
}
