import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      @for (t of toasts(); track t.id) {
        <div class="toast" [class]="'toast-' + t.type" (click)="dismiss(t.id)">
          <span class="toast-icon">{{ icons[t.type] }}</span>
          {{ t.message }}
        </div>
      }
    </div>
  `,
  styles: [`
    .toast { cursor: pointer; display: flex; align-items: flex-start; gap: 10px; }
    .toast-success { border-left: 4px solid #22c55e; }
    .toast-error   { border-left: 4px solid #ef4444; }
    .toast-info    { border-left: 4px solid #3b82f6; }
    .toast-warning { border-left: 4px solid #eab308; }
    .toast-icon { font-size: 16px; flex-shrink: 0; margin-top: 1px; }
  `],
})
export class ToastComponent {
  private toastService = inject(ToastService);
  toasts = this.toastService.toasts;
  icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  dismiss(id: string) { this.toastService.dismiss(id); }
}
