import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-photo-viewer-modal',
  standalone: true,
  template: `
    <div class="viewer-backdrop" (click)="closed.emit()">
      <div class="viewer-topbar" (click)="$event.stopPropagation()">
        <span class="viewer-title">{{ title() }}</span>
        <button type="button" class="viewer-close" (click)="closed.emit()" aria-label="Close">
          ×
        </button>
      </div>
      <img
        [src]="imageUrl()"
        [alt]="title()"
        class="viewer-img"
        (click)="$event.stopPropagation()"
      />
    </div>
  `,
  styles: `
    .viewer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.92);
      z-index: 1800;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .viewer-topbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 58px;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #f8fafc;
    }

    .viewer-title {
      font-size: 15px;
      font-weight: 600;
    }

    .viewer-close {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      font-size: 24px;
      line-height: 1;
      cursor: pointer;
    }

    .viewer-close:hover {
      background: rgba(255, 255, 255, 0.25);
    }

    .viewer-img {
      max-width: 90vw;
      max-height: 82vh;
      border-radius: 10px;
      object-fit: contain;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }
  `,
})
export class PhotoViewerModalComponent {
  imageUrl = input.required<string>();
  title = input.required<string>();
  closed = output<void>();
}
