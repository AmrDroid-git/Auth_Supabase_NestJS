import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AddressType,
  Gender,
  ProfileService,
  ProfileVisibility,
  UpdateProfilePayload,
  UserProfile,
} from '../../../../core/services/profile.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-edit-profile-modal',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './edit-profile-modal.html',
  styleUrl: './edit-profile-modal.css',
})
export class EditProfileModalComponent implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);

  profile = input.required<UserProfile>();
  closed = output<void>();
  saved = output<UserProfile>();

  saving = this.profileService.saving;
  errors = signal<Record<string, string>>({});

  // Profile fields (name & avatar intentionally excluded)
  username = '';
  bio = '';
  gender: Gender | '' = '';
  locale = 'en';
  currency = 'USD';
  timezone = '';

  // Privacy preferences
  profileVisibility: ProfileVisibility = 'PUBLIC';
  showOnlineStatus = true;

  // Default address fields
  includeAddress = false;
  addressLabel = 'Home';
  addressType: AddressType = 'BOTH';
  recipientName = '';
  addressPhone = '';
  streetLine1 = '';
  streetLine2 = '';
  city = '';
  state = '';
  postalCode = '';
  countryCode = '';

  readonly maxBioLength = 300;
  readonly maxUsernameLength = 30;

  ngOnInit(): void {
    const p = this.profile();
    this.username = p.username ?? '';
    this.bio = p.bio ?? '';
    this.gender = p.gender ?? '';
    this.locale = p.locale || 'en';
    this.currency = p.currency || 'USD';
    this.timezone = p.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';

    this.profileVisibility = p.preferences?.profileVisibility ?? 'PUBLIC';
    this.showOnlineStatus = p.preferences?.showOnlineStatus ?? true;

    const defAddr = p.addresses?.[0];
    if (defAddr) {
      this.includeAddress = true;
      this.addressLabel = defAddr.label ?? 'Home';
      this.addressType = defAddr.type ?? 'BOTH';
      this.recipientName = defAddr.recipientName;
      this.addressPhone = defAddr.phoneNo;
      this.streetLine1 = defAddr.streetLine1;
      this.streetLine2 = defAddr.streetLine2 ?? '';
      this.city = defAddr.city;
      this.state = defAddr.state ?? '';
      this.postalCode = defAddr.postalCode;
      this.countryCode = defAddr.countryCode;
    } else {
      this.recipientName = `${p.name} ${p.surname}`.trim();
      this.addressPhone = p.phoneNo ?? '';
    }
  }

  validate(): boolean {
    const errs: Record<string, string> = {};
    const trimmedUser = this.username.trim();

    if (trimmedUser.length > 0) {
      if (trimmedUser.length < 3) {
        errs['username'] = 'Nickname must be at least 3 characters';
      } else if (trimmedUser.length > this.maxUsernameLength) {
        errs['username'] = `Nickname cannot exceed ${this.maxUsernameLength} characters`;
      } else if (!/^[a-z0-9_.-]+$/i.test(trimmedUser)) {
        errs['username'] = 'Only letters, numbers, dots, underscores, and hyphens allowed';
      }
    }

    if (this.bio.trim().length > this.maxBioLength) {
      errs['bio'] = `Bio cannot exceed ${this.maxBioLength} characters`;
    }

    if (this.includeAddress) {
      if (this.recipientName.trim().length < 2)
        errs['recipientName'] = 'Recipient name is required';
      if (this.addressPhone.trim().length < 5) errs['addressPhone'] = 'Valid phone is required';
      if (this.streetLine1.trim().length < 3) errs['streetLine1'] = 'Street address is required';
      if (this.city.trim().length < 2) errs['city'] = 'City is required';
      if (this.postalCode.trim().length < 2) errs['postalCode'] = 'Postal code is required';
      if (this.countryCode.trim().length < 2 || this.countryCode.trim().length > 3) {
        errs['countryCode'] = 'Use 2–3 letter code (e.g., TN, US)';
      }
    }

    this.errors.set(errs);
    return Object.keys(errs).length === 0;
  }

  async onSubmit(): Promise<void> {
    if (!this.validate()) return;

    const payload: UpdateProfilePayload = {
      username: this.username.trim() ? this.username.trim().toLowerCase() : null,
      bio: this.bio.trim() ? this.bio.trim() : null,
      gender: this.gender || null,
      locale: this.locale,
      currency: this.currency,
      timezone: this.timezone.trim() || null,
      profileVisibility: this.profileVisibility,
      showOnlineStatus: this.showOnlineStatus,
    };

    if (this.includeAddress) {
      payload.defaultAddress = {
        label: this.addressLabel.trim() || 'Home',
        type: this.addressType,
        recipientName: this.recipientName.trim(),
        phoneNo: this.addressPhone.trim(),
        streetLine1: this.streetLine1.trim(),
        ...(this.streetLine2.trim() ? { streetLine2: this.streetLine2.trim() } : {}),
        city: this.city.trim(),
        ...(this.state.trim() ? { state: this.state.trim() } : {}),
        postalCode: this.postalCode.trim(),
        countryCode: this.countryCode.trim().toUpperCase(),
      };
    }

    try {
      const updated = await this.profileService.updateMyProfile(payload);
      this.auth.showNotification('success', 'Profile Updated', 'Your changes have been saved.');
      this.saved.emit(updated);
    } catch (err) {
      const msg = this.auth.extractErrorMessage(err, 'Could not update profile');
      this.auth.showNotification('error', 'Update Failed', msg);
    }
  }
}
