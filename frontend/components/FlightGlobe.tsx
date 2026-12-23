'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [size, setSize] = useState({ width: 760, height: 480 });

  useEffect(() => {
    const node = container.current;
    if (!node) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(280, Math.floor(entry.contentRect.width));
      setSize({
        width,
        height: Math.min(480, Math.max(280, Math.round(width * 0.66))),
      });
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const aircraft = flights.filter(
    (flight) =>
      Number.isFinite(flight.latitude) &&
      Number.isFinite(flight.longitude) &&
      flight.latitude >= -90 &&
      flight.latitude <= 90 &&
      flight.longitude >= -180 &&
      flight.longitude <= 180,
  );

  return (
    <div className="globe" ref={container}>
      <Globe
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        atmosphereColor="#43dfff"
        htmlElementsData={aircraft}
        htmlLat="latitude"
        htmlLng="longitude"
        htmlAltitude={0.035}
        htmlElement={(item: object) => {
          const flight = item as Flight;
          const marker = document.createElement('div');
          marker.textContent = '✈';
          marker.title = flight.callsign || flight.icao24;
          marker.style.color = '#62eaff';
          marker.style.fontSize = '19px';
          marker.style.lineHeight = '1';
          marker.style.cursor = 'pointer';
          marker.style.userSelect = 'none';
          marker.style.pointerEvents = 'auto';
          marker.style.filter = 'drop-shadow(0 0 5px #27dfff)';
          marker.style.transform = `rotate(${(flight.true_track ?? 45) - 45}deg)`;
          marker.addEventListener('click', (event) => {
            event.stopPropagation();
            onSelect(flight.icao24);
          });
          return marker;
        }}
        width={size.width}
        height={size.height}
      />
    </div>
  );
}
