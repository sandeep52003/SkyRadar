'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const Globe = dynamic(() => import('react-globe.gl'), { ssr: false });

type Flight = {
  icao24: string;
  callsign?: string;
  latitude: number;
  longitude: number;
  true_track?: number | null;
};

export default function FlightGlobe({
  flights,
  onSelect,
}: {
  flights: Flight[];
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [size, setSize] = useState({ width: 760, height: 480 });

  useEffect(() => {
    const node = container.current;
    if (!node) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(280, Math.floor(entry.contentRect.width));
      setSize({
        width,
        height: Math.min(440, Math.max(260, Math.round(width * 0.62))),
      });
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Keep the WebGL scene light: merged point geometry is much cheaper than
  // creating a separate HTML element and click listener for every aircraft.
  const aircraft = useMemo(
    () =>
      flights
        .filter(
          (flight) =>
            Number.isFinite(flight.latitude) &&
            Number.isFinite(flight.longitude) &&
            flight.latitude >= -90 &&
            flight.latitude <= 90 &&
            flight.longitude >= -180 &&
            flight.longitude <= 180,
        )
        .slice(0, 450),
    [flights],
  );

  return (
    <div className="globe" ref={container}>
      <Globe
        ref={globeRef}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        atmosphereColor="#43dfff"
        atmosphereAltitude={0.12}
        pointsData={aircraft}
        pointLat="latitude"
        pointLng="longitude"
        pointColor={() => '#62eaff'}
        pointRadius={0.16}
        pointResolution={6}
        pointsMerge
        pointLabel={(item: object) => {
          const flight = item as Flight;
          return flight.callsign || flight.icao24;
        }}
        onPointClick={(item: object) => onSelect((item as Flight).icao24)}
        onGlobeReady={() =>
          globeRef.current?.pointOfView({ lat: 22, lng: 78, altitude: 2.15 }, 0)
        }
        animateIn={false}
        enablePointerInteraction
        width={size.width}
        height={size.height}
      />
    </div>
  );
}
