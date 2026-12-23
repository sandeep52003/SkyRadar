import os, time
import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app=FastAPI(title='SkyRadar API',version='1.0.0')
origins=[x.strip() for x in os.getenv('FRONTEND_ORIGINS','http://localhost:3000').split(',') if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=['GET'],allow_headers=['*'])
_token={'value':None,'expires':0}
_demo=[{'icao24':'a1b2c3','callsign':'SKR101','origin_country':'India','longitude':77.59,'latitude':12.97,'baro_altitude':10668,'velocity':235,'true_track':92,'vertical_rate':0,'on_ground':False},{'icao24':'d4e5f6','callsign':'IND204','origin_country':'India','longitude':72.87,'latitude':19.07,'baro_altitude':9753,'velocity':220,'true_track':310,'vertical_rate':-1.2,'on_ground':False},{'icao24':'g7h8i9','callsign':'UAE512','origin_country':'UAE','longitude':55.27,'latitude':25.20,'baro_altitude':11277,'velocity':248,'true_track':45,'vertical_rate':0.5,'on_ground':False}]
async def token(client):
 cid=os.getenv('OPENSKY_CLIENT_ID'); secret=os.getenv('OPENSKY_CLIENT_SECRET')
 if not cid or not secret:return None
 if _token['value'] and time.time()<_token['expires']-30:return _token['value']
 r=await client.post('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token',data={'grant_type':'client_credentials','client_id':cid,'client_secret':secret},timeout=15);r.raise_for_status();d=r.json();_token.update(value=d['access_token'],expires=time.time()+int(d.get('expires_in',1800)));return _token['value']
@app.get('/health')
async def health():return {'status':'ok','service':'skyradar-api'}
@app.get('/api/aircraft')
async def aircraft():
 stage='oauth_token'
 try:
  async with httpx.AsyncClient() as c:
   t=await token(c)
   if not t:raise RuntimeError('OpenSky credentials not configured')
   stage='aircraft_states'
   r=await c.get('https://opensky-network.org/api/states/all',headers={'Authorization':'Bearer '+t},timeout=20);r.raise_for_status();states=r.json().get('states') or []
  flights=[]
  for s in states:
   if s[5] is None or s[6] is None:continue
   flights.append({'icao24':s[0],'callsign':(s[1] or '').strip() or 'UNKNOWN','origin_country':s[2],'longitude':s[5],'latitude':s[6],'baro_altitude':s[7],'on_ground':s[8],'velocity':s[9],'true_track':s[10],'vertical_rate':s[11]})
  return {'source':'opensky','is_demo':False,'count':len(flights),'flights':flights,'timestamp':int(time.time())}
 except httpx.HTTPStatusError as e:
  detail=(e.response.text or '')[:300]
  error=f'OpenSky HTTP {e.response.status_code}: {detail}'
  return {'source':'demo','is_demo':True,'notice':'Live feed unavailable; showing synthetic demo aircraft.','error':error,'error_type':'HTTPStatusError','stage':stage,'count':len(_demo),'flights':_demo,'timestamp':int(time.time())}
 except Exception as e:
  error=f'{type(e).__name__}: {str(e) or "No additional details"}'
  return {'source':'demo','is_demo':True,'notice':'Live feed unavailable; showing synthetic demo aircraft.','error':error,'error_type':type(e).__name__,'stage':stage,'credentials_present':bool(os.getenv('OPENSKY_CLIENT_ID') and os.getenv('OPENSKY_CLIENT_SECRET')),'count':len(_demo),'flights':_demo,'timestamp':int(time.time())}
