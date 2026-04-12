# 🚛 DumpTruck Logistics

> On-demand end dump truck logistics platform — the Uber for bulk material hauling

Connect contractors and material suppliers with verified dump truck drivers instantly. Request sand, gravel, asphalt, topsoil, demolition debris, and more — on-demand or scheduled.

---

## 🎯 Key Features

### Customer App
- **Order Creation** — Material type, quantity (tons/m³/loads), pickup & dropoff
- **Fixed Price** — Instant match at platform-calculated price
- **Bidding Model** — Set a budget, receive and compare driver bids  
- **Real-Time Tracking** — Live driver GPS via Socket.io
- **Multi-Trip Orders** — Large project support
- **Digital Proof of Delivery** — Photo, notes, timestamps
- **In-App Chat** — Message driver in real time

### Driver App
- **Job Marketplace** — Browse and accept open jobs
- **Bidding** — Place competitive bids on bidding-model orders
- **Status Workflow** — En Route → At Pickup → In Transit → Delivered
- **Live GPS Broadcasting** — Real-time location to customer
- **Earnings Dashboard** — Trip history, revenue, ratings

### Admin Dashboard
- **Fleet Monitor** — All drivers, online/offline, verify/revoke
- **Order Management** — Browse all orders with filters and pagination
- **Analytics** — Daily order volumes, material distribution, revenue
- **Pricing Zones** — Surge multipliers for high-demand areas

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS 10 + TypeScript |
| Database | PostgreSQL 16 + Prisma ORM |
| Cache / State | Redis 7 (ioredis) |
| Real-Time | Socket.io 4.7 |
| Auth | JWT + Passport + bcrypt |
| Frontend | Angular 21 (standalone, signals) |
| State Mgmt | NgRx SignalStore |
| Mobile | Capacitor 6 (iOS/Android) |
| Deployment | Docker + Nginx + PM2 + GitHub Actions |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- PostgreSQL 16
- Redis 7

### 1. Clone & Configure

```bash
git clone https://github.com/rachidpeaqock/dumptruck-logistics.git
cd dumptruck-logistics
cp backend/.env.example backend/.env
# Edit backend/.env with your values
```

### 2. Start Infrastructure

```bash
docker-compose up -d postgres redis
```

### 3. Backend

```bash
cd backend
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run start:dev
```

### 4. Frontend

```bash
cd frontend
npm install
npm start
# Open http://localhost:4200
```

### Or with Docker (full stack)

```bash
cd backend && npm run build && cd ..
docker-compose up --build
```

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register customer or driver |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders/estimate` | Price estimate |
| POST | `/api/orders` | Create order |
| GET | `/api/orders` | List orders |
| GET | `/api/orders/:id` | Order details |
| PATCH | `/api/orders/:id/status` | Update status |
| DELETE | `/api/orders/:id` | Cancel order |

### Drivers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/drivers/profile` | Driver profile |
| PATCH | `/api/drivers/profile` | Update profile |
| PATCH | `/api/drivers/availability` | Toggle online |
| PATCH | `/api/drivers/location` | Update GPS |
| GET | `/api/drivers/earnings` | Earnings report |
| GET | `/api/drivers/nearby?lat=&lng=` | Nearby drivers |

### Bids
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bids` | Submit bid |
| GET | `/api/bids/order/:orderId` | Get bids for order |
| POST | `/api/bids/:id/accept` | Accept a bid |
| DELETE | `/api/bids/:id` | Withdraw bid |

### Admin (requires ADMIN role)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/fleet` | All drivers |
| GET | `/api/admin/orders` | All orders |
| GET | `/api/admin/pricing-zones` | Pricing zones |
| POST | `/api/admin/pricing-zones` | Create/update zone |
| PATCH | `/api/admin/drivers/:id/verify` | Verify driver |

---

## 🔌 WebSocket Events (Socket.io)

**Namespace:** `/tracking`

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `driver:location` | `{ lat, lng, orderId? }` | Broadcast GPS |
| `driver:availability` | `{ isOnline }` | Toggle online |
| `order:watch` | `{ orderId }` | Subscribe to order |
| `order:unwatch` | `{ orderId }` | Unsubscribe |
| `chat:send` | `{ orderId, message }` | Send message |

### Server → Client
| Event | Description |
|-------|-------------|
| `driver:location_update` | Live GPS coordinates |
| `order:status_update` | Order status changed |
| `marketplace:new_order` | New job available |
| `bid:new` | New bid received |
| `chat:message` | Chat message |

---

## 💰 Business Model

- **Commission**: 15% per completed delivery
- **Surge Pricing**: Configurable per zone via admin panel
- **Subscription Plans**: BASIC / PRO tiers for contractors
- **Bidding Feature**: Marketplace for competitive pricing

---

## 🗂️ Order Status Flow

```
PENDING → BIDDING (if bidding model)
       ↓
    MATCHED (driver assigned)
       ↓
  EN_ROUTE_PICKUP
       ↓
   AT_PICKUP
       ↓
   IN_TRANSIT
       ↓
   DELIVERED
       ↓
   CONFIRMED ✅
```

---

## 🔒 Environment Variables

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/dumptruck_db"
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-strong-secret-here
CORS_ORIGIN=http://localhost:4200
PORT=3000
```

---

## 📱 Mobile (Capacitor)

```bash
cd frontend
npm run build:prod
npx cap add ios     # or android
npx cap open ios    # opens Xcode
```

---

## 🤝 Contributing

1. Fork the repo
2. Create feature branch: `git checkout -b feat/my-feature`
3. Commit: `git commit -m 'feat: add my feature'`
4. Push and open a PR

---

Built with ❤️ by the DumpTruck team
