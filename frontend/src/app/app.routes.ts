import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  // Public
  {
    path: '',
    loadComponent: () => import('./components/auth/landing/landing.component').then(m => m.LandingComponent),
    title: 'DumpTruck — On-Demand Dump Truck Logistics',
  },
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login/login.component').then(m => m.LoginComponent),
    title: 'Login — DumpTruck',
  },
  {
    path: 'register',
    loadComponent: () => import('./components/auth/register/register.component').then(m => m.RegisterComponent),
    title: 'Register — DumpTruck',
  },
  {
    path: 'oauth-callback',
    loadComponent: () => import('./components/auth/oauth-callback/oauth-callback.component').then(m => m.OAuthCallbackComponent),
    title: 'Signing in — DumpTruck',
  },

  // Customer
  {
    path: 'customer',
    canActivate: [authGuard, roleGuard('CUSTOMER')],
    children: [
      {
        path: '',
        loadComponent: () => import('./components/customer/dashboard/dashboard.component').then(m => m.CustomerDashboardComponent),
        title: 'Dashboard — DumpTruck',
      },
      {
        path: 'new-order',
        loadComponent: () => import('./components/customer/new-order/new-order.component').then(m => m.NewOrderComponent),
        title: 'New Order — DumpTruck',
      },
      {
        path: 'orders',
        loadComponent: () => import('./components/customer/order-list/order-list.component').then(m => m.OrderListComponent),
        title: 'My Orders — DumpTruck',
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./components/customer/order-detail/order-detail.component').then(m => m.OrderDetailComponent),
        title: 'Order Tracking — DumpTruck',
      },
    ],
  },

  // Driver
  {
    path: 'driver',
    canActivate: [authGuard, roleGuard('DRIVER')],
    children: [
      {
        path: '',
        loadComponent: () => import('./components/driver/marketplace/marketplace.component').then(m => m.MarketplaceComponent),
        title: 'Job Marketplace — DumpTruck',
      },
      {
        path: 'job/:id',
        loadComponent: () => import('./components/driver/active-job/active-job.component').then(m => m.ActiveJobComponent),
        title: 'Active Job — DumpTruck',
      },
      {
        path: 'earnings',
        loadComponent: () => import('./components/driver/earnings/earnings.component').then(m => m.EarningsComponent),
        title: 'Earnings — DumpTruck',
      },
      {
        path: 'profile',
        loadComponent: () => import('./components/driver/profile/driver-profile.component').then(m => m.DriverProfileComponent),
        title: 'Driver Profile — DumpTruck',
      },
    ],
  },

  // Admin
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard('ADMIN')],
    children: [
      {
        path: '',
        loadComponent: () => import('./components/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
        title: 'Admin Dashboard — DumpTruck',
      },
      {
        path: 'fleet',
        loadComponent: () => import('./components/admin/fleet/fleet.component').then(m => m.FleetComponent),
        title: 'Fleet Monitor — DumpTruck',
      },
      {
        path: 'orders',
        loadComponent: () => import('./components/admin/orders/admin-orders.component').then(m => m.AdminOrdersComponent),
        title: 'All Orders — DumpTruck',
      },
      {
        path: 'pricing',
        loadComponent: () => import('./components/admin/pricing/pricing.component').then(m => m.PricingComponent),
        title: 'Pricing Zones — DumpTruck',
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
