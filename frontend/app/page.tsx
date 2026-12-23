'use client';
import {useEffect,useMemo,useState} from 'react';
import {Activity,Plane,Radio,Search,X} from 'lucide-react';
import FlightGlobe from '@/components/FlightGlobe';
type Flight={icao24:string;callsign:string;origin_country:string;longitude:number;latitude:number;baro_altitude:number|null;velocity:number|null;true_track:number|null;registration?:string|null;aircraft_type?:string|null};
type Data={source:string;is_demo:boolean;notice?:string;count:number;flights:Flight[];coverage?:string;attribution?:string};
const API=process.env.NEXT_PUBLIC_API_BASE_URL||'http://localhost:8000';
export default function Home(){
 const [data,setData]=useState<Data|null>(null);
 const [selected,setSelected]=useState('');
 const [search,setSearch]=useState('');
 const [error,setError]=useState('');
 useEffect(()=>{let live=true;const load=async()=>{try{const r=await fetch(API+'/api/aircraft',{cache:'no-store'});if(!r.ok)throw Error('API '+r.status);const d=await r.json();if(live){setData(d);setError('')}}catch(e){if(live)setError(String(e))}};load();const t=setInterval(load,15000);return()=>{live=false;clearInterval(t)}},[]);
 const flights=data?.flights||[];
 const list=useMemo(()=>{const q=search.trim().toLowerCase();if(!q)return flights;return flights.filter(f=>[f.callsign,f.icao24,f.origin_country,f.registration,f.aircraft_type].some(v=>String(v||'').toLowerCase().includes(q)))},[flights,search]);
 const active=list.find(f=>f.icao24===selected)||list[0];
 return <main className='shell'>
  <header><div className='brand'><Plane/> SKY<span>RADAR</span></div><div className='status'><i/> {data?.is_demo?'DEMO FEED':'SYSTEM ONLINE'}</div></header>
  <section className='intro'><div><small>INDIA & SURROUNDING AIRSPACE / LIVE INTELLIGENCE</small><h1>INDIA.<br/><em>IN FLIGHT.</em></h1><p>Explore aircraft detected by community ADS-B receivers across India and nearby regions. Track positions, inspect telemetry and navigate the skies in three dimensions.</p></div><div className='count'><small>TRACKED AIRCRAFT</small><strong>{data?.count??'—'}</strong><small><Activity size={13}/> CURRENT FEED</small></div></section>
  <section className='dashboard'><div className='map'><div className='heading'><div><small>01 / REGIONAL VIEW</small><h2>Airspace radar</h2></div><span><i/> {data?.is_demo?'DEMO MODE':'LIVE FEED'}</span></div>{data?<FlightGlobe flights={flights} onSelect={setSelected}/>:<div className='loading'>CONNECTING TO RADAR…</div>}{data?.notice&&<p className='notice'>{data.notice}</p>}{error&&<p className='notice'>{error}</p>}</div>
   <aside><div className='heading'><div><small>02 / TELEMETRY</small><h2>Flight monitor</h2></div><Radio/></div>
    <label className='search'><Search size={15}/><input aria-label='Search aircraft' placeholder='Flight number, ICAO code or country' value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type='button' aria-label='Clear search' onClick={()=>setSearch('')}><X size={14}/></button>}</label>
    <div className='results-count'>{search?(` ${list.length} matching aircraft`):(` ${flights.length} aircraft available`)}</div>
    <div className='list'>{list.length?list.map(f=><button className={active?.icao24===f.icao24?'chosen':''} key={f.icao24} onClick={()=>setSelected(f.icao24)}><Plane size={15}/><span><b>{f.callsign||'UNKNOWN'}</b><small>{f.origin_country} · {f.icao24.toUpperCase()}</small></span><small>{f.baro_altitude==null?'—':Math.round(f.baro_altitude/1000)+' KM'}</small></button>):<div className='empty-results'>{search?'No aircraft match that search. Try a callsign, ICAO code or country.':'No aircraft are currently available.'}</div>}</div>
    <div className='details'><small>SELECTED AIRCRAFT · {active?.icao24||'—'}</small><div><span>ALTITUDE<b>{active?.baro_altitude==null?'—':Math.round(active.baro_altitude)+' m'}</b></span><span>SPEED<b>{active?.velocity==null?'—':Math.round(active.velocity*3.6)+' km/h'}</b></span><span>HEADING<b>{active?.true_track==null?'—':Math.round(active.true_track)+'°'}</b></span><span>POSITION<b>{active?active.latitude.toFixed(2)+', '+active.longitude.toFixed(2):'—'}</b></span></div></div>
   </aside></section><footer>SKYRADAR © 2026 <span>AIRCRAFT DATA: <a href='https://adsb.lol/' target='_blank' rel='noreferrer'>ADSB.LOL</a> · OPEN DATABASE LICENSE (ODbL)</span></footer>
 </main>
}