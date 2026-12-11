import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  styleUrl: './navbar.css',
  template: `
    <nav class="navbar">
      <div class="logo">
        <!-- IconShieldLock -->
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3"
          />
          <path d="M12 11m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
          <path d="M12 12l0 2.5" />
        </svg>
      </div>

      <div class="navbarMain">
        <button
          class="link"
          [class.active]="isHomeActive()"
          data-tooltip="Home"
          (click)="goDashboard(0)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M15 21v-8a1 1 0 0 0 -1 -1h-4a1 1 0 0 0 -1 1v8" />
            <path
              d="M3 10a2 2 0 0 1 .709 -1.528l7 -5.999a2 2 0 0 1 2.582 0l7 5.999a2 2 0 0 1 .709 1.528v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9z"
            />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="!isProfileActive() && active() === 1"
          data-tooltip="Dashboard"
          (click)="goDashboard(1)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />
            <path d="M13.45 11.55l2.05 -2.05" />
            <path d="M6.4 20a9 9 0 1 1 11.2 0z" />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="!isProfileActive() && active() === 2"
          data-tooltip="Analytics"
          (click)="active.set(2)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M3 4m0 1a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1z"
            />
            <path d="M7 20l10 0" />
            <path d="M9 16l0 4" />
            <path d="M15 16l0 4" />
            <path d="M8 12l3 -3l2 2l3 -3" />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="!isProfileActive() && active() === 3"
          data-tooltip="Releases"
          (click)="active.set(3)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M11.795 21h-6.795a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v4" />
            <path d="M18 14v4h4" />
            <path d="M18 18m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
            <path d="M15 3v4" />
            <path d="M7 3v4" />
            <path d="M3 11h16" />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="isProfileActive()"
          data-tooltip="My Profile"
          (click)="goProfile()"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" />
            <path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="!isProfileActive() && active() === 5"
          data-tooltip="Security"
          (click)="active.set(5)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M18.9 7a8 8 0 0 1 1.1 5v1a6 6 0 0 0 .8 3" />
            <path d="M8 11a4 4 0 0 1 8 0v1a10 10 0 0 0 2 4" />
            <path d="M12 11v2a14 14 0 0 0 2.5 8" />
            <path d="M8 15a18 18 0 0 0 1.8 6" />
            <path d="M4.9 19a22 22 0 0 1 -.9 -7v-1a8 8 0 0 1 12 -6.95" />
          </svg>
        </button>

        <button
          class="link"
          [class.active]="!isProfileActive() && active() === 6"
          data-tooltip="Settings"
          (click)="active.set(6)"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z"
            />
            <path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
          </svg>
        </button>
      </div>

      <div class="navbarBottom">
        <button class="link" data-tooltip="Change account">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M16 3l4 4l-4 4" />
            <path d="M10 7l10 0" />
            <path d="M8 13l-4 4l4 4" />
            <path d="M4 17l9 0" />
          </svg>
        </button>

        <button class="link" data-tooltip="Logout" (click)="handleLogout()">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2"
            />
            <path d="M9 12h12l-3 -3" />
            <path d="M18 15l3 -3" />
          </svg>
        </button>
      </div>
    </nav>
  `,
})
export class NavbarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  active = signal(0);

  isProfileActive(): boolean {
    return this.router.url.startsWith('/user-dashboard/profile');
  }

  isHomeActive(): boolean {
    return !this.isProfileActive() && this.active() === 0;
  }

  goDashboard(tabIndex: number): void {
    this.active.set(tabIndex);
    this.router.navigate(['/user-dashboard']);
  }

  goProfile(): void {
    this.active.set(4);
    this.router.navigate(['/user-dashboard/profile']);
  }

  handleLogout(): void {
    this.auth.showNotification('error', 'Logout', 'You have been logged out');
    this.auth.logout();
  }
}
