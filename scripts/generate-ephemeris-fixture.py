"""Regenerate independent regression data using an external Swiss Ephemeris C library.

Usage: python3 scripts/generate-ephemeris-fixture.py /path/to/libswe.dylib
The library is validation-only and is never distributed in the application.
Uses Moshier mode explicitly: no proprietary ephemeris data or network required.
"""
import ctypes as c
import datetime as dt
import json
from pathlib import Path
import sys

lib = c.CDLL(sys.argv[1])
lib.swe_version.argtypes = [c.c_char_p]
lib.swe_version.restype = c.c_char_p
lib.swe_calc_ut.argtypes = [c.c_double,c.c_int,c.c_int,c.POINTER(c.c_double),c.c_char_p]
lib.swe_calc_ut.restype = c.c_int
lib.swe_houses_ex.argtypes = [c.c_double,c.c_int,c.c_double,c.c_double,c.c_int,c.POINTER(c.c_double),c.POINTER(c.c_double)]
lib.swe_houses_ex.restype = c.c_int
version = c.create_string_buffer(256)
lib.swe_version(version)
fixture = {
 'reference': 'Swiss Ephemeris C library by Astrodienst',
 'version': version.value.decode(),
 'source': 'https://github.com/aloistr/swisseph',
 'method': 'swe_calc_ut with SEFLG_MOSEPH (4); geocentric apparent tropical ecliptic longitude; swe_houses_ex tropical ascendant',
 'limits': 'Finite regression sample only. Moshier mode, not JPL file mode. Does not validate our approximate ayanamsha or establish global accuracy.',
 'samples': []
}
for date,lat,lon in [
 ('2000-01-01T12:00:00Z',0,0),
 ('2000-01-01T12:00:00Z',22.5726,88.3639),
 ('1992-07-14T05:02:00Z',22.5726,88.3639),
 ('2026-09-07T12:00:00Z',22.5726,88.3639),
 ('2024-04-08T18:00:00Z',51.5072,-0.1276),
 ('1980-06-21T03:15:00Z',-33.8688,151.2093),
 ('1950-01-01T00:00:00Z',40.7128,-74.0060),
 ('1900-07-01T06:00:00Z',-33.9249,18.4241)
]:
 julian = dt.datetime.fromisoformat(date.replace('Z','+00:00')).timestamp()/86400+2440587.5
 tropical = {}
 for planet,name in enumerate(['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn']):
  out=(c.c_double*6)();error=c.create_string_buffer(256)
  result=lib.swe_calc_ut(julian,planet,4,out,error)
  if result < 0: raise RuntimeError(error.value.decode())
  if not result & 4: raise RuntimeError('Expected explicit Moshier mode')
  tropical[name]=out[0]
 cusps=(c.c_double*37)();ascmc=(c.c_double*10)()
 result=lib.swe_houses_ex(julian,0,lat,lon,ord('W'),cusps,ascmc)
 if result < 0: raise RuntimeError('House calculation failed')
 fixture['samples'].append({'date':date,'latitude':lat,'longitude':lon,'tropical':tropical,'tropicalAscendant':ascmc[0]})
path=Path(__file__).resolve().parents[1]/'tests/fixtures/ephemeris.json'
path.write_text(json.dumps(fixture,indent=2)+'\n')
print(f'Wrote {len(fixture["samples"])} independent samples using Swiss Ephemeris {fixture["version"]}.')
