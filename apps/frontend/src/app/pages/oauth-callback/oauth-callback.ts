import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  template: `
    <div class="auth-page" style="color: #ffffff;">
      <p>Completing sign-in...</p>
    </div>
  `,
})
export class OAuthCallbackComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  async ngOnInit(): Promise<void> {
    try {
      const provider = await this.auth.completeOAuthLogin();
      this.auth.showNotification('success', 'Success', `${provider} login successful!`);
      this.router.navigate(['/user-dashboard']);
    } catch (err) {
      this.auth.showNotification(
        'error',
        'Error',
        this.auth.extractErrorMessage(err, 'OAuth login failed. Please try again.'),
      );
      this.router.navigate(['/']);
    }
  }
}
