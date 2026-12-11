import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NavbarComponent } from '../../components/navbar/navbar';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NavbarComponent, RouterOutlet, RouterLink],
  template: `
    <div class="dashboard-layout">
      <app-navbar />

      <main class="dashboard-main">
        @if (isDashboardRoot()) {
          <div class="mantine-paper welcome-card">
            <h2>Welcome back{{ userName() ? ', ' + userName() : '' }}!</h2>
            <p>Select an icon from the left bar or jump straight to your profile.</p>
            <a routerLink="/user-dashboard/profile" class="mantine-btn welcome-btn">
              Open My Profile
            </a>
          </div>
        }
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .dashboard-layout {
      display: flex;
      min-height: 100vh;
      width: 100%;
    }

    .dashboard-main {
      flex: 1;
      padding: 28px;
      background: #f1f5f9;
      min-width: 0;
    }

    .welcome-card {
      max-width: 560px;
      margin: 40px auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .welcome-card h2 {
      font-size: 20px;
      color: #141517;
    }

    .welcome-card p {
      font-size: 14px;
      color: #495057;
    }

    .welcome-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      align-self: flex-start;
      text-decoration: none;
      margin-top: 4px;
    }
  `,
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  isDashboardRoot(): boolean {
    return this.router.url === '/user-dashboard';
  }

  userName(): string {
    return this.auth.currentUser()?.['name'] ?? '';
  }

  async ngOnInit(): Promise<void> {
    try {
      const res = await this.auth.testDashboard();
      console.log(res);
    } catch {
      // 401 is handled by authInterceptor
    }
  }
}
