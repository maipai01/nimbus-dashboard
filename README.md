# nimbus-dashboard

SvelteKit 2 / Svelte 5 dashboard for **Nimbus Pro** (criterion 13: real-time + historical data).

- **Real-time:** polls `GET /api/gateways/{gw}/overview` every 3 s – live sensor cards, Rain Risk gauge with
  the score breakdown ("why"), Sky Watch (latest annotated photo, cloud %, Gemini advice), roof status
  (MPU6050 angle, reed, rain, gust) with Auto/Manual and open / Safe-Close buttons, laundry progress, timeline.
- **Historical:** `GET /history` (TimescaleDB `time_bucket`, avg/min/max) for any metric and
  `GET /risk-history` (risk score vs real rain) with 15m / 1h / 6h / 24h / 7d ranges.

```bash
npm install
npm run dev            # http://localhost:5173  (also on the LAN with --host)
npm run build          # static site in build/
```

The backend URL defaults to `http://<same host>:8000`; override with `VITE_API_URL=http://x.x.x.x:8000`.
API reference: [docs/CONTRACT.md](docs/CONTRACT.md)
