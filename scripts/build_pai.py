"""Build assets/data/pai.json from the raw political data in assets/data/.

PAI (Kim, Pantzalis & Park 2012; BEM 114 report appendix):
  PAI = 0.25*Senators + 0.25*Representatives + 0.25*Governor
        + 0.25*(0.5*StateSenate + 0.5*StateHouse)
Senators / Representatives = share of the state's delegation from the president's party.
Governor / StateSenate / StateHouse = 1 if that office (or chamber majority) is the president's party.
Nebraska's nonpartisan unicameral is dropped and the remaining weights renormalised.

Federal delegations come from Voteview (HSall_members.csv). Election year Y maps to
Congress (Y-1788)/2+1; mid-term replacements are resolved by keeping the member(s) with
the most roll-call votes (2 per state in the Senate, 1 per district in the House).
State legislatures come from Klarner (composition in year Y+1, the first session after
the election). Governors come from the Wikipedia-scraped panel keyed by election cycle.
"""
import json, pandas as pd
from pathlib import Path

D = Path(__file__).resolve().parent.parent / 'assets' / 'data'
YEARS = list(range(1960, 2021, 2))
ABBR = {'Alabama':'AL','Alaska':'AK','Arizona':'AZ','Arkansas':'AR','California':'CA','Colorado':'CO','Connecticut':'CT','Delaware':'DE','Florida':'FL','Georgia':'GA','Hawaii':'HI','Idaho':'ID','Illinois':'IL','Indiana':'IN','Iowa':'IA','Kansas':'KS','Kentucky':'KY','Louisiana':'LA','Maine':'ME','Maryland':'MD','Massachusetts':'MA','Michigan':'MI','Minnesota':'MN','Mississippi':'MS','Missouri':'MO','Montana':'MT','Nebraska':'NE','Nevada':'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND','Ohio':'OH','Oklahoma':'OK','Oregon':'OR','Pennsylvania':'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD','Tennessee':'TN','Texas':'TX','Utah':'UT','Vermont':'VT','Virginia':'VA','Washington':'WA','West Virginia':'WV','Wisconsin':'WI','Wyoming':'WY'}
STATES = sorted(ABBR.values())
PRES = {1960:'John F. Kennedy',1962:'John F. Kennedy',1964:'Lyndon B. Johnson',1966:'Lyndon B. Johnson',1968:'Richard Nixon',1970:'Richard Nixon',1972:'Richard Nixon',1974:'Gerald Ford',1976:'Jimmy Carter',1978:'Jimmy Carter',1980:'Ronald Reagan',1982:'Ronald Reagan',1984:'Ronald Reagan',1986:'Ronald Reagan',1988:'George H. W. Bush',1990:'George H. W. Bush',1992:'Bill Clinton',1994:'Bill Clinton',1996:'Bill Clinton',1998:'Bill Clinton',2000:'George W. Bush',2002:'George W. Bush',2004:'George W. Bush',2006:'George W. Bush',2008:'Barack Obama',2010:'Barack Obama',2012:'Barack Obama',2014:'Barack Obama',2016:'Donald Trump',2018:'Donald Trump',2020:'Joe Biden'}
PRES_PARTY = {1960:'D',1962:'D',1964:'D',1966:'D',1968:'R',1970:'R',1972:'R',1974:'R',1976:'D',1978:'D',1980:'R',1982:'R',1984:'R',1986:'R',1988:'R',1990:'R',1992:'D',1994:'D',1996:'D',1998:'D',2000:'R',2002:'R',2004:'R',2006:'R',2008:'D',2010:'D',2012:'D',2014:'D',2016:'R',2018:'R',2020:'D'}

h = pd.read_csv(D / 'HSall_members.csv', low_memory=False)
h = h[h.chamber.isin(['House', 'Senate']) & h.state_abbrev.isin(STATES)].copy()
h['party'] = h.party_code.map({100: 'D', 200: 'R'}).fillna('I')
h['votes'] = h.nominate_number_of_votes.fillna(0)

sp = pd.read_csv(D / 'state_partisan_composition_1934_2021.csv')
sp['st'] = sp.state.map(ABBR)
sp = sp.dropna(subset=['st']).set_index(['st', 'year'])

gov = pd.read_csv(D / 'governors_wiki_panel.csv').set_index(['state', 'election_cycle']).gov_party

def delegation(congress, chamber, st):
    x = h[(h.congress == congress) & (h.chamber == chamber) & (h.state_abbrev == st)]
    if chamber == 'Senate':
        x = x.sort_values('votes', ascending=False).head(2)
    else:
        x = x.sort_values('votes', ascending=False).drop_duplicates('district_code')
    n = len(x)
    return {'n': n, 'D': int((x.party == 'D').sum()), 'R': int((x.party == 'R').sum())}

def majority(dem, rep, total):
    if pd.isna(total) or total == 0 or (dem == 0 and rep == 0): return None
    if dem > total / 2: return 'D'
    if rep > total / 2: return 'R'
    return 'T'

out = {'years': YEARS, 'presidents': {str(y): {'name': PRES[y], 'party': PRES_PARTY[y]} for y in YEARS}, 'states': {}}
for st in STATES:
    rows = []
    for y in YEARS:
        c = (y - 1788) // 2 + 1
        sen = delegation(c, 'Senate', st); hse = delegation(c, 'House', st)
        r = sp.loc[(st, y + 1)] if (st, y + 1) in sp.index else None
        ss = majority(r.senate_dem, r.senate_rep, r.senate_total) if r is not None else None
        sh = majority(r.house_dem, r.house_rep, r.house_total) if r is not None else None
        gp = gov.get((st, y))
        gp = gp if gp in ('D', 'R') else ('O' if gp is not None else None)
        rows.append({'sen': [sen['D'], sen['R'], sen['n']], 'hse': [hse['D'], hse['R'], hse['n']], 'gov': gp, 'ss': ss, 'sh': sh})
    out['states'][st] = rows

def pai(row, party):
    comps = []
    if row['sen'][2]: comps.append(row['sen'][0 if party == 'D' else 1] / row['sen'][2])
    if row['hse'][2]: comps.append(row['hse'][0 if party == 'D' else 1] / row['hse'][2])
    if row['gov'] is not None: comps.append(1.0 if row['gov'] == party else 0.0)
    leg = [1.0 if v == party else 0.0 for v in (row['ss'], row['sh']) if v is not None]
    if leg: comps.append(sum(leg) / len(leg))
    return sum(comps) / len(comps) if comps else None

# convenience: precomputed PAI against the sitting president, and R/D-aligned scores
out['pai'] = {st: [round(pai(r, PRES_PARTY[y]), 4) for r, y in zip(rows, YEARS)] for st, rows in out['states'].items()}
out['rep'] = {st: [round(pai(r, 'R'), 4) for r in rows] for st, rows in out['states'].items()}
out['dem'] = {st: [round(pai(r, 'D'), 4) for r in rows] for st, rows in out['states'].items()}
out['_note'] = __doc__.strip()
(D / 'pai.json').write_text(json.dumps(out, separators=(',', ':')))

# sanity
import statistics
for y in (1960, 1998, 2018, 2020):
    i = YEARS.index(y); vals = {st: out['pai'][st][i] for st in STATES}
    top = sorted(vals.items(), key=lambda kv: -kv[1])
    print(y, PRES[y], 'mean %.2f' % statistics.mean(vals.values()), 'top', top[:3], 'bottom', top[-3:])
print('CA', dict(zip(YEARS, out['pai']['CA'])))
print('NE 2018', out['states']['NE'][YEARS.index(2018)])
