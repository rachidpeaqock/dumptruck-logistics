import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from './api.service';
import { User, UserRole } from '../models';
import { tap } from 'rxjs';

const TOKEN_KEY = 'dt_token';
const ROLE_KEY = 'dt_role';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _user = signal<User | null>(null);
  private _loading = signal(false);

  readonly user = this._user.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly isAuthenticated = computed(() => !!this._user());
  readonly role = computed(() => this._user()?.role || null);

  constructor(private api: ApiService, private router: Router) {
    this.loadCurrentUser();
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get storedRole(): UserRole | null {
    return localStorage.getItem(ROLE_KEY) as UserRole | null;
  }

  login(email: string, password: string) {
    return this.api.login(email, password).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.accessToken);
        localStorage.setItem(ROLE_KEY, res.role);
        this.loadCurrentUser();
      }),
    );
  }

  register(data: any) {
    return this.api.register(data).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.accessToken);
        localStorage.setItem(ROLE_KEY, res.role);
        this.loadCurrentUser();
      }),
    );
  }

  loadCurrentUser() {
    if (!this.token) return;
    this._loading.set(true);
    this.api.me().subscribe({
      next: (user) => { this._user.set(user); this._loading.set(false); },
      error: () => { this.logout(); this._loading.set(false); },
    });
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  redirectToDashboard() {
    const role = this.storedRole;
    if (role === 'DRIVER') this.router.navigate(['/driver']);
    else if (role === 'ADMIN') this.router.navigate(['/admin']);
    else this.router.navigate(['/customer']);
  }
}
