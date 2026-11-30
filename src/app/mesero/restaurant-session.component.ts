import { Component, Input, inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-restaurant-session',
  standalone: true,
  template: `
    <div class="session-user"><strong>{{ auth.getCurrentUser()?.nombre || 'Mi sesión' }}</strong><span>{{ roleName }}</span></div>
    <button type="button" class="rt-btn rt-btn--primary rt-exit" aria-label="Cerrar sesión" (click)="auth.logout()">Salir</button>
  `,
  styles: [`
    :host { display: flex; align-items: center; gap: 4px; }
    .session-user { display: flex; flex-direction: column; max-width: 160px; gap: 2px; padding: 8px; font: 13px 'Inter', sans-serif; color: var(--rt-text); overflow-wrap: anywhere; }
    .session-user span { color: var(--rt-muted); font-size: 11px; }
    button.rt-exit { flex-shrink: 0; min-height: 44px; padding: 8px 16px; border: 1px solid var(--rt-primary); border-radius: var(--rt-radius-sm); background: var(--rt-primary); color: #fff; font: 600 .85rem Inter, sans-serif; cursor: pointer; }
    button.rt-exit:hover { background: var(--rt-primary-dark); border-color: var(--rt-primary-dark); }
    button.rt-exit:focus-visible { outline: 3px solid var(--rt-accent); outline-offset: 2px; }
    @media (max-width: 480px) { button.rt-exit { padding-inline: 12px; } }
    @media (max-width: 540px) { .session-user { max-width: 85px; padding: 4px; font-size: 11px; } }
  `]
})
export class RestaurantSessionComponent {
  @Input() roleName = '';
  readonly auth = inject(AuthService);
}
