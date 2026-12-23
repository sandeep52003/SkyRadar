# SkyRadar

Dark 3D flight-tracking dashboard built with Next.js and FastAPI.

## Deploy
Deploy this repository twice on Vercel: frontend root directory `frontend` (Next.js), backend root directory `backend` (Python). Backend environment variables: `OPENSKY_CLIENT_ID`, `OPENSKY_CLIENT_SECRET`, `FRONTEND_ORIGINS`. Frontend variable: `NEXT_PUBLIC_API_BASE_URL` pointing to the backend URL.

Never commit credentials. Without OpenSky credentials the API returns clearly labelled synthetic demo aircraft.