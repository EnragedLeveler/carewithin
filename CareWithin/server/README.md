# CareWithin Server

Tiny Express + Mongoose API that stores user profiles and scan history for the CareWithin app.

## Setup

```bash
cd server
npm install
cp .env.example .env   # then edit MONGODB_URI / PORT
npm run dev
```

The server listens on `PORT` (default `3000`).

### MongoDB

You need a MongoDB instance reachable from the server. Either:

- **Local**: install [MongoDB Community](https://www.mongodb.com/try/download/community), start `mongod`, and use the default `mongodb://127.0.0.1:27017/carewithin`.
- **Atlas (cloud, free tier works)**: create a free cluster, allow your IP, and paste the SRV URI into `MONGODB_URI`.

## API

All routes are scoped per `deviceId` (a UUID the mobile app generates on first launch).

| Method | Path                                          | Purpose                                |
| ------ | --------------------------------------------- | -------------------------------------- |
| GET    | `/health`                                     | health + DB status                     |
| GET    | `/api/users/:deviceId`                        | fetch (or create) profile + history    |
| PUT    | `/api/users/:deviceId`                        | upsert `name`, `email`, `allergies[]`  |
| POST   | `/api/users/:deviceId/history`                | add or upsert a scan (by `id`)         |
| PATCH  | `/api/users/:deviceId/history/:itemId`        | flip `consumed` (and stamp `consumedAt`) |
| DELETE | `/api/users/:deviceId/history`                | clear all history                      |

### Connecting from the mobile app

The Expo app reads its API base URL from `app.json -> expo.extra.apiBaseUrl`. Set it to a URL the device can reach:

| Target                     | URL                          |
| -------------------------- | ---------------------------- |
| Android emulator           | `http://10.0.2.2:3000`       |
| iOS simulator              | `http://localhost:3000`      |
| Physical device on same Wi-Fi | `http://<your-LAN-ip>:3000` |
