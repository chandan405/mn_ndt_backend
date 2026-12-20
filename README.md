# mn_ndt_backend

Malla NDT Pvt. Ltd. — Modular Monolithic NestJS REST API (`malla-ndt-api`).

## Stack
- Node.js + NestJS + TypeScript
- MongoDB Atlas / Mongoose ODM
- Redis + BullMQ background workers
- JWT Access + Refresh Token Rotation & RBAC Permissions

## Setup
```bash
npm install
cp .env.example .env
npm run seed
npm run start:dev
```

## Scripts
- `npm run lint` — ESLint check
- `npm test` — Jest unit test suite
- `npm run build` — Compile NestJS production bundle (`dist/`)
- `npm run start:prod` — Run compiled API server
- `npm run worker:prod` — Run BullMQ background worker
