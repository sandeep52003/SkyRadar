'use client';
import dynamic from 'next/dynamic';
const Globe=dynamic(()=>import('react-globe.gl'),{ssr:false});
type Flight={icao24:string;latitude:number;longitude:number};
export default function FlightGlobe({flights,onSelect}:{flights:Flight[];onSelect:(id:string)=>void}){const points=flights.map(f=>({...f,lat:f.latitude,lng:f.longitude,altitude:0.03}));return <div className='globe'><Globe backgroundColor='rgba(0,0,0,0)' globeImageUrl='//unpkg.com/three-globe/example/img/earth-night.jpg' atmosphereColor='#43dfff' pointsData={points} pointLat='lat' pointLng='lng' pointAltitude='altitude' pointColor={()=>'#62eaff'} pointRadius={0.22} onPointClick={(p:object)=>onSelect((p as Flight).icao24)} width={760} height={560}/></div>}
