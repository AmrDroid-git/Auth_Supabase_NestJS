import { Component, OnInit, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { NavbarComponent } from '../../components/navbar/navbar';

@Component({
  selector: 'app-dashboard',
  imports: [NavbarComponent],
  template: `<app-navbar />`,
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);

  async ngOnInit(): Promise<void> {
    try {
      const res = await this.auth.testDashboard();
      console.log(res);
    } catch {
      // 401 is handled by authInterceptor
    }
  }
}
