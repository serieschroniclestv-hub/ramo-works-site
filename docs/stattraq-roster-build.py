import json,collections,sys,os
SB=sys.argv[1]; OUT=sys.argv[2]
SEASONS=[('37','4','FA WSL','2018–19'),('37','42','FA WSL','2019–20'),('37','90','FA WSL','2020–21'),('37','281','FA WSL','2023–24'),('49','107','NWSL','2023')]
P={}  # pid -> info
for comp,sid,lg,yr in SEASONS:
  matches=json.load(open(f'{SB}/data/matches/{comp}/{sid}.json'))
  tm=collections.Counter()
  for m in matches:
    tm[m['home_team']['home_team_name']]+=1; tm[m['away_team']['away_team_name']]+=1
  for m in matches:
    mid=m['match_id']
    for team in json.load(open(f'{SB}/data/lineups/{mid}.json')):
      for pl in team['lineup']:
        if not pl.get('positions'): continue
        pid=pl['player_id']
        d=P.setdefault(pid,{'name':pl.get('player_nickname') or pl['player_name'],'full':pl['player_name'],'seasons':{},'pos':collections.Counter()})
        s=d['seasons'].setdefault((lg,yr),{'gp':0,'teams':collections.Counter(),'g':0,'a':0,'sot':0,'tm':tm})
        s['gp']+=1; s['teams'][team['team_name']]+=1
        d['pos'][pl['positions'][0]['position']]+=1
    for e in json.load(open(f'{SB}/data/events/{mid}.json')):
      if e.get('period')==5 or 'player' not in e: continue
      pid=e['player']['id']; d=P.get(pid)
      if not d or (lg,yr) not in d['seasons']: continue
      s=d['seasons'][(lg,yr)]
      t=e['type']['name']
      if t=='Shot':
        o=e['shot']['outcome']['name']
        if o=='Goal': s['g']+=1
        if o in ('Goal','Saved','Saved To Post'): s['sot']+=1
      elif t=='Pass' and e['pass'].get('goal_assist'): s['a']+=1
def grp(pos):
  p=pos.lower()
  if 'goalkeeper' in p: return 'Goalkeeper'
  if 'back' in p: return 'Defender'
  if 'midfield' in p or 'wing' in p and 'back' not in p: return 'Midfielder' if 'midfield' in p else 'Winger'
  if 'forward' in p or 'striker' in p: return 'Forward'
  return pos
order={k:i for i,k in enumerate([(s[2],s[3]) for s in SEASONS])}
out=[]
for pid,d in P.items():
  rows=[];g=0;a=0;gp=0;clubs=collections.Counter()
  for key in sorted(d['seasons'],key=lambda k:order[k]):
    s=d['seasons'][key]; club=s['teams'].most_common(1)[0][0]
    ps=max(sum(s['tm'][t] for t in s['teams']) if len(s['teams'])>1 else s['tm'][club], s['gp'])
    rows.append([key[0],key[1],s['gp'],ps,s['g'],s['a'],s['sot'],False]); g+=s['g'];a+=s['a'];gp+=s['gp']
    for t,c in s['teams'].items(): clubs[t]+=c
  pos=grp(d['pos'].most_common(1)[0][0])
  if pos=='Goalkeeper': continue
  out.append({'pid':pid,'score':g*2+a,'gp':gp,'rec':{
    'id':'sb-%d'%pid,'name':d['name'],'g':'W','sport':'Soccer','level':'pro','tier':'sourced',
    'source':'StatsBomb Open Data (free, attribution)','sourceUrl':'https://github.com/statsbomb/open-data',
    'pulled':'December 10, 2026','injuryData':False,'meta':pos+' · '+' / '.join([c for c,_ in clubs.most_common(2)]),
    'cols':['Goals','Assists','Shots on target'],'prod':'Goals per season',
    'note':'League matches in StatsBomb Open Data only (FA WSL 2018–19 to 2020–21 and 2023–24, NWSL 2023). Possible games = matches her club played in that data. Injury flags are not in this source.',
    'seasons':rows}})
out.sort(key=lambda x:(-x['score'],-x['gp']))
sel=[o['rec'] for o in out if o['gp']>=15][:150]
json.dump({'generated':'2026-12-10','source':'StatsBomb Open Data, https://github.com/statsbomb/open-data','athletes':sel},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print(len(P),'players seen;',len(sel),'written')
for r in sel[:12]: print(r['name'],r['meta'],[x[:7] for x in r['seasons']])
