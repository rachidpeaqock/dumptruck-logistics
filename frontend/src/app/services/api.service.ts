import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import {
  AuthResponse, User, Order, Bid, Notification, PriceEstimate,
  OrderStatus, MaterialType, QuantityUnit, PricingModel
} from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ── Auth ──────────────────────────────────────────────────────────────────

  register(data: { email: string; password: string; name: string; phone?: string; role?: string }) {
    return this.http.post<AuthResponse>(`${this.base}/auth/register`, data);
  }

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.base}/auth/login`, { email, password });
  }

  me() {
    return this.http.get<User>(`${this.base}/auth/me`);
  }

  // ── Users ─────────────────────────────────────────────────────────────────

  updateProfile(data: { name?: string; phone?: string; avatarUrl?: string }) {
    return this.http.patch<User>(`${this.base}/users/profile`, data);
  }

  submitReview(data: { tripId: string; revieweeId: string; rating: number; comment?: string; isDriver: boolean }) {
    return this.http.post(`${this.base}/users/reviews`, data);
  }

  // ── Orders ────────────────────────────────────────────────────────────────

  getEstimate(data: any) {
    return this.http.post<PriceEstimate>(`${this.base}/orders/estimate`, data);
  }

  createOrder(data: {
    materialType: MaterialType;
    quantity: number;
    unit: QuantityUnit;
    materialNotes?: string;
    pickupAddress: string;
    pickupLat: number;
    pickupLng: number;
    dropoffAddress: string;
    dropoffLat: number;
    dropoffLng: number;
    pricingModel: PricingModel;
    budgetAmount?: number;
    scheduledFor?: string;
    isMultiTrip?: boolean;
    tripCount?: number;
  }) {
    return this.http.post<Order>(`${this.base}/orders`, data);
  }

  getOrders(params?: { status?: string; mine?: boolean }) {
    let p = new HttpParams();
    if (params?.status) p = p.set('status', params.status);
    if (params?.mine) p = p.set('mine', 'true');
    return this.http.get<Order[]>(`${this.base}/orders`, { params: p });
  }

  getOrder(id: string) {
    return this.http.get<Order>(`${this.base}/orders/${id}`);
  }

  updateOrderStatus(id: string, status: OrderStatus, extra?: { deliveryPhotoUrl?: string; deliveryNotes?: string }) {
    return this.http.patch<Order>(`${this.base}/orders/${id}/status`, { status, ...extra });
  }

  cancelOrder(id: string) {
    return this.http.delete<Order>(`${this.base}/orders/${id}`);
  }

  // ── Drivers ───────────────────────────────────────────────────────────────

  getDriverProfile() {
    return this.http.get(`${this.base}/drivers/profile`);
  }

  updateDriverProfile(data: any) {
    return this.http.patch(`${this.base}/drivers/profile`, data);
  }

  setAvailability(isOnline: boolean) {
    return this.http.patch(`${this.base}/drivers/availability`, { isOnline });
  }

  updateLocation(lat: number, lng: number) {
    return this.http.patch(`${this.base}/drivers/location`, { lat, lng });
  }

  getEarnings() {
    return this.http.get<any>(`${this.base}/drivers/earnings`);
  }

  getNearbyDrivers(lat: number, lng: number) {
    return this.http.get<any[]>(`${this.base}/drivers/nearby?lat=${lat}&lng=${lng}`);
  }

  // ── Bids ──────────────────────────────────────────────────────────────────

  submitBid(data: { orderId: string; amount: number; etaMinutes?: number; note?: string }) {
    return this.http.post<Bid>(`${this.base}/bids`, data);
  }

  getBidsForOrder(orderId: string) {
    return this.http.get<Bid[]>(`${this.base}/bids/order/${orderId}`);
  }

  acceptBid(bidId: string, orderId: string) {
    return this.http.post(`${this.base}/bids/${bidId}/accept`, { orderId });
  }

  withdrawBid(bidId: string) {
    return this.http.delete(`${this.base}/bids/${bidId}`);
  }

  // ── Notifications ─────────────────────────────────────────────────────────

  getNotifications() {
    return this.http.get<Notification[]>(`${this.base}/notifications`);
  }

  getUnreadCount() {
    return this.http.get<{ count: number }>(`${this.base}/notifications/unread-count`);
  }

  markNotificationRead(id: string) {
    return this.http.patch(`${this.base}/notifications/${id}/read`, {});
  }

  markAllRead() {
    return this.http.patch(`${this.base}/notifications/read-all`, {});
  }

  // ── Admin ─────────────────────────────────────────────────────────────────

  getAdminStats() {
    return this.http.get<any>(`${this.base}/admin/stats`);
  }

  getAdminFleet() {
    return this.http.get<any[]>(`${this.base}/admin/fleet`);
  }

  getAdminOrders(page = 1, limit = 20, status?: string) {
    let p = new HttpParams().set('page', page).set('limit', limit);
    if (status) p = p.set('status', status);
    return this.http.get<any>(`${this.base}/admin/orders`, { params: p });
  }

  getPricingZones() {
    return this.http.get<any[]>(`${this.base}/admin/pricing-zones`);
  }

  upsertPricingZone(data: any) {
    return this.http.post<any>(`${this.base}/admin/pricing-zones`, data);
  }

  verifyDriver(id: string, isVerified: boolean) {
    return this.http.patch(`${this.base}/admin/drivers/${id}/verify`, { isVerified });
  }
}
