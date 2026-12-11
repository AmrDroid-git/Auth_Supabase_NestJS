import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProfileService } from '../../../core/services/profile.service';
import { AuthService } from '../../../core/services/auth.service';
import { EditProfileModalComponent } from './edit-profile-modal/edit-profile-modal';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [DatePipe, EditProfileModalComponent],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.css',
})
export class UserProfileComponent implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);

  profile = this.profileService.profile;
  loading = this.profileService.loading;
  isEditOpen = signal(false);

  initials = computed(() => {
    const p = this.profile();
    if (!p) return '?';
    return `${p.name?.[0] ?? ''}${p.surname?.[0] ?? ''}`.toUpperCase();
  });

  defaultAddress = computed(() => this.profile()?.addresses?.[0] ?? null);

  async ngOnInit(): Promise<void> {
    try {
      await this.profileService.loadMyProfile();
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'Failed to load profile'),
      );
    }
  }

  openEdit(): void {
    this.isEditOpen.set(true);
  }

  closeEdit(): void {
    this.isEditOpen.set(false);
  }
}
