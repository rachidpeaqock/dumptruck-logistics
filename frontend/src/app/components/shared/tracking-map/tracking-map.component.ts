import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ElementRef,
  ViewChild,
  AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';

declare const L: any; // Leaflet global

export interface MapPoint {
  lat: number;
  lng: number;
  label?: string;
}

@Component({
  selector: 'app-tracking-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="map-wrapper">
      <!-- Live indicator ribbon -->
      <div class="map-ribbon" [class.live]="driverLocation">
        @if (driverLocation) {
          <span class="live-dot"></span>
          <span>Driver is live · {{ driverLocation.lat | number:'1.4-4' }}, {{ driverLocation.lng | number:'1.4-4' }}</span>
        } @else {
          <span class="waiting-dot"></span>
          <span>Waiting for driver location...</span>
        }
      </div>

      <!-- The actual map container -->
      <div #mapContainer class="leaflet-map"></div>

      <!-- Legend -->
      <div class="map-legend">
        <div class="legend-item"><span class="leg-dot pickup"></span> Pickup</div>
        <div class="legend-item"><span class="leg-dot dropoff"></span> Drop-off</div>
        @if (driverLocation) {
          <div class="legend-item"><span class="leg-dot driver"></span> Driver</div>
        }
      </div>
    </div>
  `,
  styles: [`
    .map-wrapper {
      position: relative;
      border-radius: var(--radius);
      overflow: hidden;
      border: 1px solid var(--border);
      box-shadow: var(--shadow-md);
    }

    .map-ribbon {
      position: absolute;
      top: 10px; left: 50%; transform: translateX(-50%);
      z-index: 1000;
      background: white;
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 5px 14px;
      font-size: 12px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 7px;
      box-shadow: var(--shadow-md);
      white-space: nowrap;
    }
    .map-ribbon.live { border-color: var(--success); }

    .live-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--success);
      animation: pulse-green 1.2s infinite;
      flex-shrink: 0;
    }
    .waiting-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--text-muted);
      flex-shrink: 0;
    }

    @keyframes pulse-green {
      0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.5); }
      50%       { box-shadow: 0 0 0 6px rgba(34,197,94,0); }
    }

    .leaflet-map {
      width: 100%;
      height: 380px;
      z-index: 1;
      background: #e8f0e8;
    }

    .map-legend {
      position: absolute;
      bottom: 10px; right: 10px;
      z-index: 1000;
      background: white;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      box-shadow: var(--shadow);
    }
    .legend-item { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; }
    .leg-dot {
      width: 10px; height: 10px; border-radius: 50%;
    }
    .leg-dot.pickup  { background: #22c55e; border: 2px solid white; box-shadow: 0 0 0 1px #22c55e; }
    .leg-dot.dropoff { background: #ef4444; border: 2px solid white; box-shadow: 0 0 0 1px #ef4444; }
    .leg-dot.driver  { background: #f97316; border: 2px solid white; box-shadow: 0 0 0 1px #f97316; }
  `],
})
export class TrackingMapComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;

  /** Pickup location */
  @Input() pickup!: MapPoint;
  /** Drop-off location */
  @Input() dropoff!: MapPoint;
  /** Live driver location — updates in real-time */
  @Input() driverLocation: MapPoint | null = null;
  /** Map height override */
  @Input() height = 380;

  private map: any = null;
  private pickupMarker: any = null;
  private dropoffMarker: any = null;
  private driverMarker: any = null;
  private routeLine: any = null;
  private driverTrail: any[] = []; // breadcrumb trail of past positions
  private trailPolyline: any = null;

  ngOnInit() {}

  ngAfterViewInit() {
    // Small delay so Angular finishes rendering the container
    setTimeout(() => this.initMap(), 100);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (!this.map) return;

    // Driver location updated
    if (changes['driverLocation'] && this.driverLocation) {
      this.updateDriverMarker(this.driverLocation.lat, this.driverLocation.lng);
    }
  }

  private initMap() {
    if (typeof L === 'undefined') {
      console.warn('Leaflet not loaded yet');
      return;
    }

    // Set container height
    this.mapContainer.nativeElement.style.height = `${this.height}px`;

    // Default center: midpoint between pickup and dropoff
    const centerLat = (this.pickup.lat + this.dropoff.lat) / 2;
    const centerLng = (this.pickup.lng + this.dropoff.lng) / 2;

    // Init Leaflet map
    this.map = L.map(this.mapContainer.nativeElement, {
      center: [centerLat, centerLng],
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
    });

    // OpenStreetMap tile layer (free, no API key)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(this.map);

    // Draw pickup marker (green)
    this.pickupMarker = L.marker(
      [this.pickup.lat, this.pickup.lng],
      { icon: this.buildIcon('pickup') }
    )
      .addTo(this.map)
      .bindPopup(`<strong>📍 Pickup</strong><br>${this.pickup.label || ''}`)
      .openPopup();

    // Draw dropoff marker (red)
    this.dropoffMarker = L.marker(
      [this.dropoff.lat, this.dropoff.lng],
      { icon: this.buildIcon('dropoff') }
    )
      .addTo(this.map)
      .bindPopup(`<strong>🏁 Drop-off</strong><br>${this.dropoff.label || ''}`);

    // Draw dashed route line between pickup and dropoff
    this.routeLine = L.polyline(
      [
        [this.pickup.lat, this.pickup.lng],
        [this.dropoff.lat, this.dropoff.lng],
      ],
      { color: '#94a3b8', weight: 2, dashArray: '6 6', opacity: 0.7 }
    ).addTo(this.map);

    // Fit map to show both markers
    this.fitBounds();

    // If driver location already known when map initializes
    if (this.driverLocation) {
      this.updateDriverMarker(this.driverLocation.lat, this.driverLocation.lng);
    }
  }

  private updateDriverMarker(lat: number, lng: number) {
    if (!this.map) return;

    // Track breadcrumb trail (keep last 20 positions)
    this.driverTrail.push([lat, lng]);
    if (this.driverTrail.length > 20) this.driverTrail.shift();

    // Update or create driver marker
    if (this.driverMarker) {
      this.driverMarker.setLatLng([lat, lng]);
    } else {
      this.driverMarker = L.marker([lat, lng], { icon: this.buildIcon('driver') })
        .addTo(this.map)
        .bindPopup('<strong>🚛 Driver</strong><br>Live location');
    }

    // Update trail polyline
    if (this.trailPolyline) {
      this.trailPolyline.setLatLngs(this.driverTrail);
    } else {
      this.trailPolyline = L.polyline(this.driverTrail, {
        color: '#f97316',
        weight: 3,
        opacity: 0.6,
      }).addTo(this.map);
    }

    // Pan map smoothly to follow driver
    this.map.panTo([lat, lng], { animate: true, duration: 0.8 });
  }

  private fitBounds() {
    if (!this.map) return;
    const bounds = L.latLngBounds(
      [this.pickup.lat, this.pickup.lng],
      [this.dropoff.lat, this.dropoff.lng]
    );
    this.map.fitBounds(bounds, { padding: [60, 60] });
  }

  // Custom SVG marker icons
  private buildIcon(type: 'pickup' | 'dropoff' | 'driver'): any {
    const configs = {
      pickup: {
        color: '#22c55e',
        emoji: '📍',
        size: 36,
      },
      dropoff: {
        color: '#ef4444',
        emoji: '🏁',
        size: 36,
      },
      driver: {
        color: '#f97316',
        emoji: '🚛',
        size: 44,
      },
    };

    const c = configs[type];
    const pulse = type === 'driver'
      ? `<circle cx="22" cy="22" r="18" fill="${c.color}" opacity="0.15">
           <animate attributeName="r" from="18" to="28" dur="1.5s" repeatCount="indefinite"/>
           <animate attributeName="opacity" from="0.15" to="0" dur="1.5s" repeatCount="indefinite"/>
         </circle>`
      : '';

    const html = `
      <div style="position:relative;width:${c.size}px;height:${c.size}px">
        <svg width="${c.size}" height="${c.size}" viewBox="0 0 44 44" style="position:absolute;top:0;left:0">
          ${pulse}
          <circle cx="22" cy="22" r="14" fill="${c.color}" stroke="white" stroke-width="3"/>
        </svg>
        <div style="
          position:absolute;top:50%;left:50%;
          transform:translate(-50%,-50%);
          font-size:${type === 'driver' ? 18 : 14}px;
          line-height:1;
          user-select:none;
        ">${c.emoji}</div>
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [c.size, c.size],
      iconAnchor: [c.size / 2, c.size / 2],
      popupAnchor: [0, -(c.size / 2)],
    });
  }

  ngOnDestroy() {
    this.map?.remove();
    this.map = null;
  }
}
