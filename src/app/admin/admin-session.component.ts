import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-admin-session',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="session" *ngIf="auth.currentUser$ | async as user">
      <div class="identity">
        <strong>{{ user.nombre }}</strong><small>{{ user.rol | titlecase }}</small>
      </div>
      <button type="button" class="rt-btn rt-btn--primary" (click)="auth.logout()" aria-label="Cerrar sesión">Salir</button>
    </div>
  `,
  styleUrls: ['./admin-session.component.scss']
})
export class AdminSessionComponent {
  readonly auth = inject(AuthService);
}
