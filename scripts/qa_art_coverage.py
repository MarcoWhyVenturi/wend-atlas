from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
def expected_gallery_count():
 data=json.loads((ROOT/'src/atlas-public.json').read_text(encoding='utf-8'))
 mapping=json.loads((ROOT/'src/places-art.json').read_text(encoding='utf-8'))
 return len({mapping[e['id']] for e in data['labels']+data['points'] if e['id'] in mapping and e.get('spoiler')!='high'})
