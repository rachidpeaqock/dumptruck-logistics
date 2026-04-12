import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="landing">
      <!-- Hero -->
      <nav class="land-nav">
        <div class="land-nav-inner">
          <div class="brand">
            <span>🚛</span>
            <strong>DumpTruck</strong>
          </div>
          <div class="nav-actions">
            <a routerLink="/login" class="btn btn-ghost">Log in</a>
            <a routerLink="/register" class="btn btn-primary">Get Started</a>
          </div>
        </div>
      </nav>

      <section class="hero">
        <div class="hero-inner">
          <div class="hero-badge badge badge-orange">On-Demand Logistics</div>
          <h1 class="hero-title">
            The <span class="highlight">Uber</span> for<br/>
            Dump Truck Hauling
          </h1>
          <p class="hero-sub">
            Connect instantly with verified dump truck drivers to haul sand, gravel,
            asphalt, and bulk materials — on-demand or scheduled.
          </p>
          <div class="hero-cta">
            <a routerLink="/register" class="btn btn-primary btn-lg">
              🚛 &nbsp;Request a Truck
            </a>
            <a routerLink="/register" [queryParams]="{role: 'DRIVER'}" class="btn btn-outline btn-lg">
              Become a Driver
            </a>
          </div>
          <p class="hero-note">Free to sign up • No subscription required</p>
        </div>
        <div class="hero-visual">
          <div class="truck-animation">
            <div class="road"></div>
            <div class="truck">🚛</div>
            <div class="dust"></div>
          </div>
        </div>
      </section>

      <!-- Stats -->
      <section class="stats-band">
        <div class="stat-item"><strong>2,400+</strong><span>Active Drivers</span></div>
        <div class="stat-item"><strong>18,000+</strong><span>Deliveries</span></div>
        <div class="stat-item"><strong>95%</strong><span>On-Time Rate</span></div>
        <div class="stat-item"><strong>50+ cities</strong><span>Coverage</span></div>
      </section>

      <!-- Features -->
      <section class="features">
        <div class="container">
          <h2 class="section-heading">Everything you need to haul smarter</h2>
          <div class="features-grid">
            @for (f of features; track f.title) {
              <div class="feature-card card">
                <div class="feature-icon">{{ f.icon }}</div>
                <h3>{{ f.title }}</h3>
                <p>{{ f.desc }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- How it works -->
      <section class="how-it-works">
        <div class="container">
          <h2 class="section-heading">How it works</h2>
          <div class="steps">
            <div class="step"><div class="step-num">1</div><h4>Request</h4><p>Enter material, quantity, pickup & drop-off location</p></div>
            <div class="step-arrow">→</div>
            <div class="step"><div class="step-num">2</div><h4>Match</h4><p>Get matched instantly or receive bids from nearby drivers</p></div>
            <div class="step-arrow">→</div>
            <div class="step"><div class="step-num">3</div><h4>Track</h4><p>Follow your driver in real-time on the map</p></div>
            <div class="step-arrow">→</div>
            <div class="step"><div class="step-num">4</div><h4>Confirm</h4><p>Digital proof of delivery, then pay securely in-app</p></div>
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="bottom-cta">
        <h2>Ready to haul smarter?</h2>
        <p>Join thousands of contractors and drivers on DumpTruck</p>
        <div class="cta-buttons">
          <a routerLink="/register" class="btn btn-primary btn-lg">Create Account</a>
          <a routerLink="/login" class="btn btn-outline btn-lg" style="color:white;border-color:white">Sign In</a>
        </div>
      </section>

      <footer class="land-footer">
        <div class="container">
          <span>🚛 DumpTruck Logistics © 2026</span>
          <span>On-demand bulk material hauling</span>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .landing { min-height: 100vh; background: white; }
    .land-nav {
      position: sticky; top: 0; z-index: 50;
      background: rgba(255,255,255,0.95); backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border); height: 64px;
    }
    .land-nav-inner {
      max-width: 1200px; margin: 0 auto; padding: 0 24px;
      height: 100%; display: flex; align-items: center; justify-content: space-between;
    }
    .brand { display: flex; align-items: center; gap: 8px; font-size: 20px; color: var(--primary); }
    .brand strong { font-weight: 800; }
    .nav-actions { display: flex; gap: 8px; align-items: center; }

    .hero {
      max-width: 1200px; margin: 0 auto; padding: 80px 24px 48px;
      display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center;
    }
    .hero-badge { margin-bottom: 20px; font-size: 13px; }
    .hero-title { font-size: 56px; font-weight: 900; line-height: 1.1; margin-bottom: 20px; color: var(--secondary); }
    .highlight { color: var(--primary); }
    .hero-sub { font-size: 18px; color: var(--text-muted); line-height: 1.6; margin-bottom: 32px; max-width: 480px; }
    .hero-cta { display: flex; gap: 12px; flex-wrap: wrap; }
    .hero-note { margin-top: 16px; font-size: 13px; color: var(--text-muted); }

    .hero-visual {
      display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #fff7ed, #fed7aa);
      border-radius: 24px; padding: 48px; min-height: 320px;
    }
    .truck-animation { position: relative; width: 200px; height: 120px; }
    .road {
      position: absolute; bottom: 0; left: -20px; right: -20px;
      height: 6px; background: var(--secondary); border-radius: 3px;
    }
    .truck {
      font-size: 72px; position: absolute; bottom: 6px; left: 50%;
      transform: translateX(-50%);
      animation: bounce 2s ease-in-out infinite;
    }
    .dust {
      position: absolute; bottom: 6px; right: -10px;
      width: 40px; height: 20px;
      background: radial-gradient(ellipse, rgba(0,0,0,0.15) 0%, transparent 70%);
      animation: dust 2s ease-in-out infinite;
    }
    @keyframes bounce {
      0%, 100% { transform: translateX(-50%) translateY(0); }
      50% { transform: translateX(-50%) translateY(-6px); }
    }
    @keyframes dust { 0%, 100% { opacity: 0.6; } 50% { opacity: 0; } }

    .stats-band {
      background: var(--secondary); color: white; padding: 40px 24px;
      display: flex; justify-content: center; gap: 64px; flex-wrap: wrap;
    }
    .stat-item { text-align: center; }
    .stat-item strong { display: block; font-size: 36px; font-weight: 800; color: var(--primary); }
    .stat-item span { font-size: 14px; opacity: 0.7; margin-top: 4px; }

    .features, .how-it-works { padding: 80px 24px; }
    .section-heading { font-size: 36px; font-weight: 800; text-align: center; margin-bottom: 48px; }
    .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    .feature-card { padding: 28px; }
    .feature-icon { font-size: 36px; margin-bottom: 16px; }
    .feature-card h3 { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
    .feature-card p { font-size: 14px; color: var(--text-muted); line-height: 1.6; }

    .how-it-works { background: var(--bg); }
    .steps { display: flex; align-items: center; justify-content: center; gap: 16px; flex-wrap: wrap; }
    .step { text-align: center; max-width: 160px; }
    .step-num {
      width: 48px; height: 48px; border-radius: 50%;
      background: var(--primary); color: white;
      font-size: 20px; font-weight: 800;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 12px;
    }
    .step h4 { font-weight: 700; margin-bottom: 6px; }
    .step p { font-size: 13px; color: var(--text-muted); }
    .step-arrow { font-size: 24px; color: var(--primary); }

    .bottom-cta {
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: white; text-align: center; padding: 80px 24px;
    }
    .bottom-cta h2 { font-size: 40px; font-weight: 800; margin-bottom: 12px; }
    .bottom-cta p { font-size: 18px; opacity: 0.9; margin-bottom: 32px; }
    .cta-buttons { display: flex; gap: 16px; justify-content: center; flex-wrap: wrap; }

    .land-footer {
      background: var(--secondary); color: white; padding: 24px;
      .container { display: flex; justify-content: space-between; align-items: center; font-size: 14px; opacity: 0.7; }
    }

    @media (max-width: 768px) {
      .hero { grid-template-columns: 1fr; padding: 48px 24px; }
      .hero-title { font-size: 40px; }
      .hero-visual { display: none; }
      .features-grid { grid-template-columns: 1fr; }
      .stats-band { gap: 32px; }
      .steps { flex-direction: column; }
      .step-arrow { transform: rotate(90deg); }
    }
  `],
})
export class LandingComponent {
  features = [
    { icon: '⚡', title: 'Instant Matching', desc: 'Get matched with a verified driver in minutes. Fixed price or let drivers bid for your job.' },
    { icon: '📍', title: 'Real-Time Tracking', desc: 'Watch your driver navigate to pickup and delivery — live GPS updates every few seconds.' },
    { icon: '💰', title: 'Transparent Pricing', desc: 'Pay by distance + load weight. No hidden fees. Volume pricing for large projects.' },
    { icon: '📋', title: 'Digital Proof', desc: 'Photo proof of delivery, timestamps, and digital signatures. No paperwork.' },
    { icon: '🏗️', title: 'Multi-Trip Orders', desc: 'Large construction project? Schedule continuous hauls with a single order request.' },
    { icon: '⭐', title: 'Rated Drivers', desc: 'All drivers are vetted and rated by customers. Choose the best for your job.' },
  ];
}
