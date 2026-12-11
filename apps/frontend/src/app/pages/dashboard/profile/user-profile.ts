import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { PhotoKind, ProfileService } from '../../../core/services/profile.service';
import { AuthService } from '../../../core/services/auth.service';
import { EditProfileModalComponent } from './edit-profile-modal/edit-profile-modal';
import { PhotoUploadModalComponent } from './photo-upload-modal/photo-upload-modal';
import { PhotoViewerModalComponent } from './photo-viewer-modal/photo-viewer-modal';
import { EditNameModalComponent } from './edit-name-modal/edit-name-modal';
import { NameHistoryModalComponent } from './name-history-modal/name-history-modal';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [
    DatePipe,
    EditProfileModalComponent,
    PhotoUploadModalComponent,
    PhotoViewerModalComponent,
    EditNameModalComponent,
    NameHistoryModalComponent,
  ],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.css',
})
export class UserProfileComponent implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);

  profile = this.profileService.profile;
  loading = this.profileService.loading;
  deletingPhoto = this.profileService.uploadingPhoto;

  isEditOpen = signal(false);
  isEditNameOpen = signal(false);
  isNameHistoryOpen = signal(false);
  activeMenu = signal<PhotoKind | null>(null);
  uploadKind = signal<PhotoKind | null>(null);
  viewingPhoto = signal<{ url: string; title: string } | null>(null);
  confirmDeleteKind = signal<PhotoKind | null>(null);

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

  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeMenu.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.activeMenu.set(null);
    this.viewingPhoto.set(null);
    this.uploadKind.set(null);
    this.confirmDeleteKind.set(null);
    this.isEditNameOpen.set(false);
    this.isNameHistoryOpen.set(false);
  }

  toggleMenu(kind: PhotoKind, event: Event): void {
    event.stopPropagation();
    this.activeMenu.update((curr) => (curr === kind ? null : kind));
  }

  openViewPhoto(kind: PhotoKind): void {
    const user = this.profile();
    this.activeMenu.set(null);
    if (!user) return;

    if (kind === 'avatar' && user.avatarUrl) {
      this.viewingPhoto.set({
        url: user.avatarUrl,
        title: `${user.name} ${user.surname} — Profile Photo`,
      });
    } else if (kind === 'cover' && user.coverUrl) {
      this.viewingPhoto.set({
        url: user.coverUrl,
        title: `${user.name} ${user.surname} — Cover Photo`,
      });
    }
  }

  openUploadPhoto(kind: PhotoKind): void {
    this.activeMenu.set(null);
    this.uploadKind.set(kind);
  }

  requestDeletePhoto(kind: PhotoKind): void {
    this.activeMenu.set(null);
    this.confirmDeleteKind.set(kind);
  }

  async confirmDelete(): Promise<void> {
    const kind = this.confirmDeleteKind();
    if (!kind) return;

    try {
      await this.profileService.deletePhoto(kind);
      this.confirmDeleteKind.set(null);
      this.auth.showNotification(
        'success',
        kind === 'avatar' ? 'Profile Photo Removed' : 'Cover Photo Removed',
        'Your photo has been deleted.',
      );
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Delete Failed',
        this.auth.extractErrorMessage(err, 'Could not delete photo'),
      );
    }
  }

  openEdit(): void {
    this.isEditOpen.set(true);
  }

  closeEdit(): void {
    this.isEditOpen.set(false);
  }

  openEditName(): void {
    this.isNameHistoryOpen.set(false);
    this.isEditNameOpen.set(true);
  }

  openNameHistory(): void {
    this.isNameHistoryOpen.set(true);
  }
}
