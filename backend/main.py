import asyncio
import os
import time

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="SkyRadar API", version="1.1.0")

origins = [
    x.strip()
    for x in os.getenv("FRONTEND_ORIGINS", "http://localhost:3000").split(",")
    if x.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

# Community ADS-B coverage points. Each request searches up to 250 nautical miles.
# The circles overlap to reduce duplicate aircraft and improve coverage across India.
COVERAGE_POINTS = [
    (28.5562, 77.1000),  # Delhi
    (19.0896, 72.8656),  # Mumbai
    (13.1986, 77.7066),  # Bengaluru
    (12.9941, 80.1709),  # Chennai
    (17.2403, 78.4294),  # Hyderabad
    (22.6547, 88.4467),  # Kolkata
    (23.0772, 72.6347),  # Ahmedabad
]

_demo = [
    {"icao24": "a1b2c3", "callsign": "SKR101", "origin_country": "India", "longitude": 77.59, "latitude": 12.97, "baro_altitude": 10668, "velocity": 235, "true_track": 92, "vertical_rate": 0, "on_ground": False},
    {"icao24": "d4e5f6", "callsign": "IND204", "origin_country": "India", "longitude": 72.87, "latitude": 19.07, "baro_altitude": 9753, "velocity": 220, "true_track": 310, "vertical_rate": -1.2, "on_ground": False},
    {"icao24": "g7h8i9", "callsign": "UAE512", "origin_country": "UAE", "longitude": 55.27, "latitude": 25.20, "baro_altitude": 11277, "velocity": 248, "true_track": 45, "vertical_rate": 0.5, "on_ground": False},
]


async def fetch_area(client: httpx.AsyncClient, lat: float, lon: float):
    url = f"https://api.adsb.lol/v2/point/{lat}/{lon}/250"
    response = await client.get(url)
    response.raise_for_status()
    payload = response.json()
    return payload.get("ac") or []


def normalize_aircraft(item):
    lat = item.get("lat")
    lon = item.get("lon")
    if lat is None or lon is None:
        return None

    altitude = item.get("alt_baro")
    on_ground = isinstance(altitude, str) and altitude.lower() == "ground"
    if isinstance(altitude, (int, float)):
        altitude_m = altitude * 0.3048  # feet to metres
    else:
        altitude_m = None

    speed = item.get("gs")
    speed_ms = speed * 0.514444 if isinstance(speed, (int, float)) else None

    vertical_rate = item.get("baro_rate")
    vertical_rate_ms = (
        vertical_rate * 0.00508
        if isinstance(vertical_rate, (int, float))
        else None
    )

    return {
        "icao24": item.get("hex", ""),
        "callsign": (item.get("flight") or "").strip() or item.get("r") or "UNKNOWN",
        "origin_country": "Unknown",
        "longitude": lon,
        "latitude": lat,
        "baro_altitude": altitude_m,
        "velocity": speed_ms,
        "true_track": item.get("track"),
        "vertical_rate": vertical_rate_ms,
        "on_ground": on_ground,
        "registration": item.get("r"),
        "aircraft_type": item.get("t"),
    }


@app.get("/health")
async def health():
    return {"status": "ok", "service": "skyradar-api"}


@app.get("/api/aircraft")
async def aircraft():
    try:
        timeout = httpx.Timeout(12.0, connect=8.0)
        async with httpx.AsyncClient(timeout=timeout, headers={"Accept": "application/json", "User-Agent": "SkyRadar/1.1"}) as client:
            results = await asyncio.gather(
                *(fetch_area(client, lat, lon) for lat, lon in COVERAGE_POINTS),
                return_exceptions=True,
            )

        flights_by_hex = {}
        area_errors = []
        successful_areas = 0

        for result in results:
            if isinstance(result, Exception):
                area_errors.append(type(result).__name__)
                continue
            successful_areas += 1
            for item in result:
                normalized = normalize_aircraft(item)
                if normalized and normalized["icao24"]:
                    flights_by_hex[normalized["icao24"]] = normalized

        flights = list(flights_by_hex.values())
        if not flights and successful_areas == 0:
            raise RuntimeError(
                "All ADS-B coverage requests failed: "
                + ", ".join(area_errors[:3])
            )

        return {
            "source": "adsb.lol",
            "is_demo": False,
            "attribution": "Aircraft data provided by ADSB.lol under ODbL.",
            "coverage": "India and surrounding regions; community ADS-B receiver coverage varies.",
            "coverage_areas_ok": successful_areas,
            "coverage_areas_total": len(COVERAGE_POINTS),
            "count": len(flights),
            "flights": flights,
            "timestamp": int(time.time()),
        }

    except Exception as exc:
        return {
            "source": "demo",
            "is_demo": True,
            "notice": "Live feed unavailable; showing synthetic demo aircraft.",
            "error": f"{type(exc).__name__}: {str(exc) or 'No additional details'}",
            "error_type": type(exc).__name__,
            "stage": "adsb_lol",
            "count": len(_demo),
            "flights": _demo,
            "timestamp": int(time.time()),
        }
