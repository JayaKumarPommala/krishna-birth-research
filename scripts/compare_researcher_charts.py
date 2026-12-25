#!/usr/bin/env python3
"""Reproduce published-vs-native charts from archived, unmodified native outputs.
Null denotes unpublished. No model fitting or epoch adjustment."""
from pathlib import Path
import json,csv,math
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'engine/derived'
def read(p):
    with p.open(encoding='utf-8-sig') as f:return list(csv.DictReader(f))
def arc(a,b):return (a-b+180)%360-180
bodies=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu','Lagna']
signs=['Meṣa','Vṛṣabha','Mithuna','Karkaṭa','Siṃha','Kanyā','Tulā','Vṛścika','Dhanus','Makara','Kumbha','Mīna']
naks=read(D/'nakshatra_sectors.csv')
audit=json.loads((ROOT/'audit/residual_audit.json').read_text())
reference={x['body']:float(x['longitude_deg']) for x in read(D/'reference_birth_chart_alignments.csv') if x['subject']=='Krishna'}
gates=read(D/'researcher_gate_diagnostics.csv')
dated=read(D/'dated_candidate_alignments.csv')
def exact(v):return {'lon':v,'sign':int(v//30),'status':'degree'}
def sign(v,status='sign'):return {'lon':None,'sign':v,'status':status}
raman={k:exact(v) for k,v in audit['published_raman'].items()};raman['Lagna']=exact(50)
rao={k:sign(v) for k,v in audit['reported_rao_signs'].items()};rao.update({'Ketu':sign(0,'inferred antipode'),'Lagna':sign(1)})
fagan={k:sign(v) for k,v in audit['reported_fagan_signs'].items()};fagan.update({'Ketu':sign(0,'inferred antipode'),'Lagna':sign(1,'reported Rao configuration')})
authors=[
('Raman','B.V. Raman','19/20 July 3228 BCE','3102 BCE',raman,'Published degree chart, transcribed from Notable Horoscopes pp. 1–5.','https://archive.org/download/NotableHoroscopesBVR/Notable%20Horoscopes.pdf'),
('Rao','B. Suryanarain Rao','Śrīmukha (cyclic year)','Traditional Kali context',rao,'Sign-only positions reported by Raman, not independently recovered from Royal Horoscopes. No absolute date or precise time.', 'https://archive.org/download/NotableHoroscopesBVR/Notable%20Horoscopes.pdf'),
('Fagan','Cyril Fagan','4 July 3251 BCE','February 3125 BCE',fagan,'Sign-only configuration reported in Raman pp. 4–5; Lagna follows Rao configuration, not independently documented.','https://archive.org/download/NotableHoroscopesBVR/Notable%20Horoscopes.pdf'),
('Bansal','Arun K. Bansal','21 July 3228 BCE','18 February 3102 BCE',{ 'Moon':sign(1,'Rohiṇī implies Taurus; not an observed degree')},'Press report specifies Rohiṇī, dark Aṣṭamī, Bhādrapada and midnight. No complete planetary chart, tilt or zodiac zero.','https://www.outlookindia.com/society/krishna-b-july-21-3228-bc-news-225095'),
('Gyananand','Swami Gyananand Saraswati','21 July 3227 BCE','18 February 3102 BCE',{},'Conference news report gives chronology but no numerical natal chart. Unpublished positions remain blank.','https://timesofindia.indiatimes.com/articleshow/844211.cms'),
('Rajaram','N.S. Rajaram','3200–3000 BCE (period, not a birth date)','Not fixed',{},'Historical period estimate, not a natal horoscope. Neither a specific birth date nor graha observations.','https://hinduperspective.com/2013/12/01/a-search-for-the-historical-krishna-n-s-rajaram/')]
def native_rows(g):
    return {b:float(g['Vṛṣabha lagna_mid_deg' if b=='Lagna' else b+'_mid_deg']) for b in bodies}
def cmp(src,native):
    rows=[]
    for b in bodies:
        s=src.get(b,{})
        v=native[b]; p=s.get('lon'); si=s.get('sign')
        rows.append({'body':b,'source_lon':p,'source_sign':si,'source_status':s.get('status','not published'),
            'native_lon':v,'native_sign':int(v//30),'signed_residual':arc(v,p) if p is not None else None,
            'sign_match':int(v//30)==si if si is not None else None,
            'common_lon':reference[b],'common_sign':int(reference[b]//30),
            'common_residual':arc(reference[b],p) if p is not None else None,
            'common_sign_match':int(reference[b]//30)==si if si is not None else None})
    return rows
records=[];flat=[];summary=[]
for key,name,birth,departure,src,note,url in authors:
    branches=[]
    for g in gates:
        if g['author']!=key:continue
        n=native_rows(g)
        rows=cmp(src,n)
        classical=[r['signed_residual'] for r in rows[:7] if r['signed_residual'] is not None]
        indep=[r for r in rows[:8] if r['sign_match'] is not None]
        branches.append({'label':g['calendar']+' · local apparent midnight','calendar':g['calendar'],'native':n,'rows':rows,'gate':g,
            'rms':math.sqrt(sum(x*x for x in classical)/len(classical)) if len(classical)==7 else None,
            'matches':sum(r['sign_match'] for r in indep),'total':len(indep)})
        flat.extend({'author':key,'mode':g['calendar'],**r} for r in rows)
    common=cmp(src,reference)
    if not branches:flat.extend({'author':key,'mode':'Undated reference; not same-date',**r} for r in common)
    record={'key':key,'name':name,'birth':birth,'departure':departure,'source':src,'note':note,'url':url,'branches':branches,'common':common}
    records.append(record)
    desc='; '.join(f"{b['calendar']}: "+(f"{b['rms']:.3f}° RMS, " if b['rms'] is not None else '')+(f"{b['matches']}/{b['total']} signs, " if b['total'] else '')+f"{b['gate']['joint_angular_hits_97']}/97 joint angular passes" for b in branches) or 'No dated native calculation'
    cr=[r for r in common[:8] if r['common_sign_match'] is not None]
    summary.append({'author':name,'birth':birth,'departure':departure,'source_coverage':f"{len(src)} of 10 positions (including any inferred points)",
                    'date_comparison':desc,'common_sign_agreement':f"{sum(r['common_sign_match'] for r in cr)}/{len(cr)} known independent signs (different/undated time)" if cr else 'Not scorable'})
out={'authors':records,'signs':signs,'common_native':reference,'summary':summary,
     'dated_references':{y:{r['body']:float(r['longitude_deg']) for r in dated if r['seed']==y} for y in ('3227','4533')}}
(D/'researcher_chart_comparison.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
with (D/'researcher_chart_comparison.csv').open('w',encoding='utf-8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(flat[0]));w.writeheader();w.writerows(flat)
with (D/'researcher_comparison_summary.csv').open('w',encoding='utf-8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(summary[0]));w.writeheader();w.writerows(summary)
print('Authors',len(records),'comparisons',len(flat),'dated branches',sum(len(x['branches']) for x in records))
