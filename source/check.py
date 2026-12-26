from pathlib import Path
from urllib.parse import urlsplit
from html.parser import HTMLParser

base=Path(__file__).resolve().parent.parent
class Scan(HTMLParser):
    def __init__(self,path):
        super().__init__()
        self.path=path
        self.links=[]
        self.ids=set()
        self.h1=0
        self.feed(path.read_text(encoding='utf-8'))
        self.close()
        assert self.h1==1, path
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='base':
            assert self.path.name=='404.html' and a.get('href')=='/'
            return
        if 'id' in a:
            assert a['id'] not in self.ids
            self.ids.add(a['id'])
        if tag=='h1': self.h1+=1
        if tag=='img': assert 'alt' in a
        for key in ['href','src']:
            if key in a: self.links.append(a[key])
docs={p.name:Scan(p) for p in base.glob('*.html')}
assert 'index.html' in docs
checked=0
for file,doc in docs.items():
    for url in doc.links:
        path=urlsplit(url)
        if path.scheme=='https': continue
        assert not path.scheme and not path.netloc
        name=path.path or file
        assert (base/name).is_file(), (file, url)
        if path.fragment:
            assert path.fragment in docs[name].ids, (file,url)
        checked+=1
for test in ('check-layout.html','检查移动端','127.0.0.1'):
    assert not any(test in p.read_text(encoding='utf-8') for p in base.glob('*.html'))
print('Validated',len(docs),'pages and',checked,'internal links, assets and fragments.')
