import { Component, OnDestroy, inject, input, output, signal } from '@angular/core';
import { PhotoKind, ProfileService, UserProfile } from '../../../../core/services/profile.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-photo-upload-modal',
  standalone: true,
  template: `
    <div class="modal-backdrop" (click)="closed.emit()">
      <div class="upload-modal-card" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div>
            <h3>{{ kind() === 'avatar' ? 'Update Profile Photo' : 'Update Cover Photo' }}</h3>
            <p class="modal-sub">JPEG, PNG, WebP, or GIF · Max 5 MB</p>
          </div>
          <button type="button" class="toast-close" (click)="closed.emit()">×</button>
        </div>

        <div
          class="drop-zone"
          [class.dragging]="isDragging()"
          (dragover)="onDragOver($event)"
          (dragleave)="isDragging.set(false)"
          (drop)="onDrop($event)"
          (click)="fileInput.click()"
        >
          <input
            #fileInput
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            (change)="onFileSelected($event)"
          />

          @if (previewUrl(); as src) {
            @if (kind() === 'avatar') {
              <img [src]="src" alt="Avatar preview" class="preview-avatar" />
            } @else {
              <img [src]="src" alt="Cover preview" class="preview-cover" />
            }
            <span class="change-hint">Click or drop another image to replace</span>
          } @else {
            <div class="drop-empty">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                <polyline points="7 9 12 4 17 9" />
                <line x1="12" y1="4" x2="12" y2="16" />
              </svg>
              <p><strong>Click to choose a photo</strong> or drag and drop it here</p>
            </div>
          }
        </div>

        @if (errorMsg()) {
          <p class="field-error" style="margin-top: 8px;">{{ errorMsg() }}</p>
        }

        <div class="modal-actions">
          <button type="button" class="mantine-btn-outline" (click)="closed.emit()">Cancel</button>
          <button
            type="button"
            class="mantine-btn"
            [disabled]="!selectedFile() || uploading()"
            (click)="onUpload()"
          >
            {{ uploading() ? 'Uploading...' : 'Save Photo' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .upload-modal-card {
      background: #ffffff;
      width: 100%;
      max-width: 480px;
      border-radius: 10px;
      padding: 22px 24px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.28);
    }

    .modal-sub {
      font-size: 12px;
      color: #868e96;
      margin-top: 2px;
    }

    .drop-zone {
      border: 2px dashed #ced4da;
      border-radius: 10px;
      padding: 24px 16px;
      background: #f8f9fa;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      cursor: pointer;
      transition:
        border-color 0.15s ease,
        background-color 0.15s ease;
    }

    .drop-zone:hover,
    .drop-zone.dragging {
      border-color: #228be6;
      background: #e7f5ff;
    }

    .drop-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #495057;
      font-size: 13px;
      text-align: center;
    }

    .preview-avatar {
      width: 148px;
      height: 148px;
      border-radius: 50%;
      object-fit: cover;
      border: 4px solid #ffffff;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);
    }

    .preview-cover {
      width: 100%;
      height: 150px;
      border-radius: 8px;
      object-fit: cover;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
    }

    .change-hint {
      font-size: 12px;
      color: #495057;
    }
  `,
})
export class PhotoUploadModalComponent implements OnDestroy {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);

  kind = input.required<PhotoKind>();
  closed = output<void>();
  uploaded = output<UserProfile>();

  uploading = this.profileService.uploadingPhoto;
  selectedFile = signal<File | null>(null);
  previewUrl = signal<string | null>(null);
  errorMsg = signal<string | null>(null);
  isDragging = signal(false);

  private readonly maxBytes = 5 * 1024 * 1024;
  private readonly allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.applyFile(file);
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (file) this.applyFile(file);
  }

  private applyFile(file: File): void {
    this.errorMsg.set(null);

    if (!this.allowedTypes.includes(file.type)) {
      this.errorMsg.set('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > this.maxBytes) {
      this.errorMsg.set('Image size must be 5 MB or less.');
      return;
    }

    const oldUrl = this.previewUrl();
    if (oldUrl) URL.revokeObjectURL(oldUrl);

    this.selectedFile.set(file);
    this.previewUrl.set(URL.createObjectURL(file));
  }

  async onUpload(): Promise<void> {
    const file = this.selectedFile();
    if (!file) return;

    try {
      const updated = await this.profileService.uploadPhoto(this.kind(), file);
      this.auth.showNotification(
        'success',
        this.kind() === 'avatar' ? 'Profile Photo Updated' : 'Cover Photo Updated',
        'Your new photo is live.',
      );
      this.uploaded.emit(updated);
    } catch (err) {
      this.errorMsg.set(this.auth.extractErrorMessage(err, 'Failed to upload photo'));
    }
  }

  ngOnDestroy(): void {
    const url = this.previewUrl();
    if (url) URL.revokeObjectURL(url);
  }
}
