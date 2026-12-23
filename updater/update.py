"""Adds new Stoneda5th and Day3 songs to public/catalog.json and refreshes view counts.

It only adds songs it is sure about. Anything doubtful goes to "skipped" in state.json
for a person to look at. If YouTube's answers look wrong, it stops and changes nothing.
"""
import collections
import concurrent.futures as cf
import datetime as dt
import difflib
import gzip
import json
import os
import pathlib
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import zoneinfo

HERE = pathlib.Path(__file__).resolve().parent
CATALOG = HERE.parent / 'public' / 'catalog.json'
STATE = HERE / 'state.json'
TODAY = dt.datetime.now(zoneinfo.ZoneInfo('America/Los_Angeles')).date()

# "upload" is the artist's channel; "music" is the artist's page on YouTube Music.
ARTISTS = {
    'stoneda5th': dict(name='Stoneda5th', upload='UCL77gwWgiUgsYX3PG7RNgyw', music='UCbaFUSZpD1Jql9h0VLMQNCA'),
    'day3': dict(name='Day3', upload='UCy1qUI8wZIZH9hwxHtNXYng', music='UCeRwgcI5YyzdbBH3y4y46jA'),
}
NAMES = {'stoneda5th': re.compile(r'stone\s*-?\s*da\s*-?\s*5\s*th', re.I), 'day3': re.compile(r'\bday3\b', re.I)}
S5 = re.compile(r'\bS5\b')
# YouTube mixes another act called "day3" into Day3's page, so his releases must be on one of his labels.
DAY3_LABELS = re.compile(r'℗\s*(\d{4}\s+)?(Duetti|Stinc Team)\b')
NEVER = re.compile(r'type\s*-?\s*beat|\breact|\binstrumental|\b8d\b|slowed|slowverb|reverb|sped up|nightcore|432\s?hz|bass boost|legendado|tradu'
                   r'|gameplay|fortnite|warzone|\b2k\d\d\b|\b(free|sold)\b.*\bbeat|\bBTS\b', re.I)  # ignored without a note
JUNK = re.compile(r'interview|\blyrics?\b|explain|snippet|preview|teaser|trailer|\bvlog|\bcover\b|day in the life|podcast|mixtape|full (album|tape|ep)'
                  r'|behind the scenes|compilation|playlist|#shorts?\b|out now|freestyle session|megamix', re.I)
MAYBE = re.compile(r'\blive\b|concert|perform|\bmix\b|no jumper|open mic', re.I)  # fine when the title also says "official video"
LIVE = re.compile(r'live performance|open mic|\(live|\blive (at|in|from|on|with)\b', re.I)
OFFICIAL_SONG = re.compile(r'official\s+(music\s+)?(video|audio|visuali[sz]er)', re.I)
OFFICIAL = re.compile(r'official|\bdir\b|directed by|shot\s?by|visuali[sz]er|music video', re.I)
SHORTEST, LONGEST = 45, 600
MANY = 150  # more new releases than this at once means something is wrong
LOOK_BACK = 45  # days before the last update in which a feature still counts as new

SEARCHES = [
    'stoneda5th', 'feat stoneda5th', 'ft stoneda5th official video', 'stoneda5th official audio', 'stoneda5th & ', 'x stoneda5th',
    'S5 R3 Da Chilliman', 'S5 stoneda5th YTB', 'stoneda5th HBK Jachi', 'stoneda5th Baby Dubb', 'stoneda5th GMoneyDT', 'stoneda5th Jdawgk',
    'Day3 official music video', 'feat Day3', 'ft Day3 official music video', 'Day3 JetBkeezy', 'Day3 PlayerrWays', 'Day3 UchieBoy',
    'Day3 OTM', 'Day3 Lxl BD', 'Day3 EB3', 'Day3 stincteam', 'Day3 K7TheFinesser', 'Day3 Tokeboy', 'Day3 GMoneyDT', 'Day3 stoneda5th',
]
SONGS, VIDEOS = 'EgWKAQIIAWoKEAoQAxAEEAkQBQ==', 'EgWKAQIQAWoKEAoQAxAEEAkQBQ=='  # YouTube Music search filters
NEWEST_THIS_MONTH = 'CAISBAgEEAE='
UPLOADS_TAB = 'EgZ2aWRlb3PyBgQKAjoA'

HEADERS = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
           'Accept-Language': 'en-US,en;q=0.9', 'Accept-Encoding': 'gzip'}
SITES = {'web': ('www.youtube.com', 'WEB', '2.20261201.01.00'), 'music': ('music.youtube.com', 'WEB_REMIX', '1.20261201.01.00')}


class Stop(Exception):
    """Something looks wrong, so leave the song list alone."""


# ---------- YouTube ----------

def ask(site, endpoint, **body):
    host, client, version = SITES[site]
    data = json.dumps({'context': {'client': {'clientName': client, 'clientVersion': version, 'hl': 'en', 'gl': 'US'}}, **body}).encode()
    req = urllib.request.Request(f'https://{host}/youtubei/v1/{endpoint}?prettyPrint=false', data,
                                 {**HEADERS, 'Content-Type': 'application/json', 'Origin': f'https://{host}'})
    for wait in (2, 6, 15, None):
        try:
            with urllib.request.urlopen(req, timeout=25) as res:
                raw = res.read()
                return json.loads(gzip.decompress(raw) if res.headers.get('Content-Encoding') == 'gzip' else raw)
        except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError):
            if wait is None:
                return None
            time.sleep(wait)


def every(fn, items):
    with cf.ThreadPoolExecutor(5) as pool:
        return list(pool.map(fn, items))


def walk(node, key):
    if isinstance(node, dict):
        for k, v in node.items():
            if k == key:
                yield v
            yield from walk(v, key)
    elif isinstance(node, list):
        for v in node:
            yield from walk(v, key)


def first(node, key, default=None):
    return next(walk(node, key), default)


def text(node):
    node = node or {}
    return node.get('simpleText') or node.get('content') or ''.join(r.get('text', '') for r in node.get('runs', []))


def seconds(clock):
    if not re.fullmatch(r'\d+(:\d\d)+', clock or ''):
        return 0
    total = 0
    for part in clock.split(':'):
        total = total * 60 + int(part)
    return total


def uploads(channel):
    """The channel's latest 30 videos, or None if YouTube did not answer."""
    page = ask('web', 'browse', browseId=channel, params=UPLOADS_TAB)
    if page is None:
        return None
    found = []
    for box in walk(page, 'lockupViewModel'):
        if box.get('contentType') == 'LOCKUP_CONTENT_TYPE_VIDEO':
            clocks = [seconds(b.get('text')) for b in walk(box.get('contentImage'), 'thumbnailBadgeViewModel')]
            found.append(dict(id=box['contentId'], title=text(first(box.get('metadata'), 'title')), seconds=max(clocks, default=0)))
    return found


def search_videos(query):
    page = ask('web', 'search', query=query, params=NEWEST_THIS_MONTH)
    return None if page is None else [
        dict(id=v['videoId'], title=text(v.get('title')), seconds=seconds(text(v.get('lengthText')))) for v in walk(page, 'videoRenderer')]


def music_rows(page):
    for row in walk(page, 'musicResponsiveListItemRenderer'):
        columns = [text_runs for c in row.get('flexColumns', [])
                   for text_runs in [(c['musicResponsiveListItemFlexColumnRenderer'].get('text') or {}).get('runs', [])]]
        video = (row.get('playlistItemData') or {}).get('videoId') or first(row, 'videoId')
        if not video or not columns or not columns[0]:
            continue
        people = [(r['text'], first(r, 'browseId')) for r in (columns[1] if len(columns) > 1 else [])
                  if (first(r, 'browseId') or '').startswith('UC')]
        fixed = [text(c['musicResponsiveListItemFixedColumnRenderer'].get('text')) for c in row.get('fixedColumns', [])]
        clocks = [seconds(r['text'].strip()) for c in columns[1:] for r in c] + [seconds(f) for f in fixed]
        yield dict(id=video, title=''.join(r['text'] for r in columns[0]), people=people, seconds=max(clocks, default=0),
                   type=first(row, 'musicVideoType', ''))


def search_music(job):
    query, params = job
    page = ask('music', 'search', query=query, params=params)
    return None if page is None else list(music_rows(page))


def releases(channel):
    """{id: year} for every album, EP and single on a YouTube Music artist page."""
    pages = [ask('music', 'browse', browseId=channel), ask('music', 'browse', browseId='MPAD' + channel)]
    if None in pages:
        return None
    found = {}
    for card in (c for p in pages for c in walk(p, 'musicTwoRowItemRenderer')):
        year = re.search(r'\b(19|20)\d\d\b', text(card.get('subtitle')))
        for i in walk(card.get('navigationEndpoint'), 'browseId'):
            if i.startswith('MPREb'):
                found[i] = int(year.group()) if year else found.get(i, TODAY.year)
    return found


def release(browse_id):
    page = ask('music', 'browse', browseId=browse_id)
    head = first(page, 'musicResponsiveHeaderRenderer')
    if not head:
        return None
    art = first(head.get('thumbnail'), 'thumbnails') or [{}]
    kind, _, year = text(head.get('subtitle')).partition(' • ')
    rows = [row for shelf in walk(page, 'musicShelfRenderer') for row in music_rows(shelf)]
    return dict(id=browse_id, title=text(head.get('title')), type=kind, year=int(year[-4:]) if year[-4:].isdigit() else TODAY.year,
                by=[b for b in walk(head.get('straplineTextOne'), 'browseId')],
                cover=re.sub(r'=w\d+-h\d+.*$', '=w544-h544-l90-rj', art[-1].get('url', '')), rows=rows)


def day(label):
    """'Premiered Dec 21, 2026' -> date. Same-day videos say '3 hours ago'. Upcoming ones -> None."""
    if re.search(r'premieres|scheduled|waiting', label, re.I):
        return None
    m = re.search(r'([A-Z][a-z]{2}) (\d{1,2}), (\d{4})', label)
    if m:
        return dt.datetime.strptime(' '.join(m.groups()), '%b %d %Y').date()
    return TODAY if re.search(r'(second|minute|hour)s? ago|started', label, re.I) else None


def video(video_id):
    """Title, date, counts and credits. {} if the video is gone, None if YouTube did not answer."""
    page = ask('web', 'next', videoId=video_id)
    if page is None:
        return None
    main = first(page, 'videoPrimaryInfoRenderer')
    if not main:
        return {}
    owner = first(page, 'videoOwnerRenderer', {})
    if not owner.get('title'):  # a joint upload lists several channels; the first one posted it
        owner = {'title': first(first(owner, 'listItemViewModel'), 'title')}
    counted = text(first(main.get('viewCount'), 'viewCount'))
    number = lambda s: int(re.sub(r'\D', '', s) or 0)
    return dict(id=video_id, title=text(main.get('title')), day=day(text(main.get('dateText'))), views=number(counted) if counted else None,
                channel=text(owner.get('title')),
                channel_id=first(owner, 'browseId') or '',
                about=text(first(page, 'attributedDescription')))


def really_gone(video_id):
    url = 'https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(f'https://www.youtube.com/watch?v={video_id}')
    try:
        urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': HEADERS['User-Agent']}), timeout=20).close()
        return False
    except urllib.error.HTTPError as err:
        return err.code in (400, 401, 403, 404) and video(video_id) == {}
    except (urllib.error.URLError, TimeoutError):
        return False


# ---------- titles ----------

def clean(s):
    s = ''.join(c for c in s if unicodedata.category(c) not in ('Cf', 'Co') and c != '\ufffc')
    return re.sub(r'\s+', ' ', s).strip()


def song_name(title):
    t = re.sub(r'^\s*[“"]', '', clean(title))
    parts = re.split(r'\s[-–]\s+|\s+[-–](?=\S)|(?<=\w)-\s', t, maxsplit=1)
    if len(parts) > 1:  # "Artist - Song", or now and then "Song - Artist"
        lead = re.split(r'\b(?:ft|feat|featuring)\b', parts[1], flags=re.I)[0]
        t = parts[0] if names_artist(lead) and not names_artist(parts[0]) else parts[1]
    elif re.search(r'[“"][^”"]+[”"]', t):  # Artist "Song" (Live)
        t = re.search(r'[“"][^”"]+[”"]', t).group()
    quoted = re.match(r'^\s*[“"]\s*([^”"]+?)\s*[”"]', t)
    t = quoted.group(1) if quoted else t
    t = re.split(r'\s*\|\|?\s*|\s+Dir\b|\s+\(?Shot\s?by', t, flags=re.I)[0]
    t = re.sub(r'\[(?!Remix)[^\]]*\]', '', t)
    t = re.sub(r'\((?!\s*(remix|rmx|pt)\b)[^)]*\)?', ' ', t, flags=re.I)
    t = re.sub(r'\s+\(?(ft|feat|featuring)\b\.?.*$', '', t, flags=re.I)
    t = re.sub(r'\s*Official (Music )?(Video|Audio|Visualizer).*$', '', t, flags=re.I)
    t = clean(t).strip(' -"“”')
    return t if t and not names_artist(t) else re.split(r'\s*\|\|?\s*|\s*[\[(]?Official', clean(title), flags=re.I)[0].strip() or clean(title)


def names_artist(s):
    return any(rx.search(s) for rx in NAMES.values()) or bool(re.match(r'\s*S5\b', s))


def performers(title):
    """The names before the dash plus the featured guests: "A & B - Song (feat. C)" -> "A & B, C"."""
    title = re.sub(r'#\w+', '', clean(title))
    before = re.split(r'\s[-–]\s|["“]', title, maxsplit=1)
    return ', '.join([before[0] if len(before) > 1 else '', *guests(title)])


def key(s):
    s = s.lower().replace('$', 's').replace('&', 'and').replace('street', 'st').replace(' in the ', ' in tha ')
    return re.sub(r'[^a-z0-9]', '', re.sub(r'(?<=[a-z]) 2 (?=[a-z])', ' to ', s))


def same(a, b):
    """Song names that match, allowing a small spelling difference but never a different number."""
    return a == b or (min(len(a), len(b)) > 7 and re.findall(r'\d', a) == re.findall(r'\d', b) and difflib.SequenceMatcher(None, a, b).ratio() >= .9)


def guests(title):
    m = re.search(r'[\(\[]?\s*\b(?:ft|feat|featuring)\b\.?\s*([^\)\]\|]+)', title, re.I)
    if not m:
        return []
    names = re.split(r'\b(?:Official|Shot|Dir)\b|\[|\(', m.group(1), flags=re.I)[0]
    names = (clean(n).strip(' -"“”[]') for n in re.split(r',|\s&\s|\sx\s|\sand\s', names, flags=re.I))
    return [n for n in names if n and len(n) < 40]


def kind(title):
    if LIVE.search(title) and not OFFICIAL_SONG.search(title):
        return 'live'
    if re.search(r'official audio|official remix|\baudio\b', title, re.I):
        return 'audio'
    return 'visualizer' if re.search(r'visuali[sz]er', title, re.I) else 'video'


def without_guests(title):
    return clean(re.sub(r'\s*[\(\[](feat|ft)\.?[^)\]]*[\)\]]', '', title, flags=re.I))


# ---------- choosing ----------

def named(title, channel_artists=()):
    """Which of the two artists a video title names. "S5" only counts on channels Stoneda5th has been on."""
    found = [a for a, rx in NAMES.items() if rx.search(title)]
    if 'stoneda5th' not in found and 'stoneda5th' in channel_artists and S5.search(title):
        found.insert(0, 'stoneda5th')
    return found


def not_a_song(title, length, own=False):
    if NEVER.search(title) or JUNK.search(title) or (MAYBE.search(title) and not OFFICIAL_SONG.search(title) and not (own and LIVE.search(title))):
        return 'may not be a song'
    if not SHORTEST <= length <= LONGEST:
        return 'unusual length'
    return None


class Songs:
    """The song list plus quick lookups for duplicates."""

    def __init__(self, catalog):
        self.catalog = catalog
        self.by_id = {t['id']: t for t in catalog['tracks']}
        self.names = collections.defaultdict(set)
        self.uploads = set()
        self.channels = collections.defaultdict(set)
        self.videos = collections.defaultdict(set)
        self.friends = set()  # names that share songs with Day3, to tell him from other acts called Day3
        for t in catalog['tracks']:
            self.index(t)

    def index(self, t):
        for a in t['artists']:
            self.names[a].add(key(t['song']))
            if t['kind'] == 'video':
                self.videos[a].add(key(t['song']))
            if t['source'] == 'feature' and '/channel/' in t['channelUrl']:
                self.channels[t['channelUrl'].rsplit('/', 1)[1]].add(a)
        self.uploads.add((t['channel'], key(t['title'])))
        if 'day3' in t['artists']:
            self.friends |= {n.lower() for n in [t['channel'], *t['feat']] if len(n) > 2 and not names_artist(n)}

    def add(self, t):
        self.by_id[t['id']] = t
        self.index(t)

    def has(self, artists, name):
        name = key(without_guests(name))
        return any(same(name, other) for a in artists for other in self.names[a])

    def mentioned(self, artists, title):
        """An already listed song named somewhere inside a messy title."""
        return any(len(other) > 7 and other in key(title) for a in artists for other in self.names[a])

    def is_day3(self, words):
        """Another act could be called Day3 too, so look for someone he makes songs with."""
        return any(re.search(r'(?<!\w)' + re.escape(f) + r'(?!\w)', words.lower()) for f in self.friends)

    def credited(self, row, about=''):
        """Which of the two artists an official audio track credits: by link, in its title or in its description."""
        line = re.search(r'Provided to YouTube by [^\n]*\n+([^\n]+)', about)
        extra = [*guests(row['title']), *(line.group(1).split(' · ')[1:] if line else [])]
        ids = [i for _, i in row['people']]
        linked = [a for a, who in ARTISTS.items() if who['music'] in ids]
        others = ', '.join([*(n for n, _ in row['people']), *extra])
        return linked + [a for a in named(', '.join(extra)) if a not in linked and (a != 'day3' or self.is_day3(others))]

    def has_video(self, artists, name):
        return any(same(key(name), other) for a in artists for other in self.videos[a])


def track(info, **fields):
    channel = re.sub(r' - Topic$', '', info['channel']).strip()
    return {**dict(id=info['id'], title=clean(info['title']), song=song_name(info['title']), artists=[], feat=guests(clean(info['title'])),
                   channel=channel, channelUrl=f"https://www.youtube.com/channel/{info['channel_id']}" if info['channel_id'] else '',
                   kind=kind(info['title']), duration=info['seconds'], views=info['views'] or 0,
                   date=str(info['day']), source='feature'), **fields}


def audio_track(info, row, artist_ids, source):
    """An official audio release: YouTube shows only the song name, so build the title from the credits."""
    people = list(dict.fromkeys(name for name, _ in row['people'])) or [re.sub(r' - Topic$', '', info['channel'])]
    lead = ARTISTS[artist_ids[0]]['name'] if source == 'release' else people[0]
    name = without_guests(row['title'])
    feat = guests(row['title']) or [p for p in people if key(p) != key(lead)]
    title = f"{lead} - {name}" + (f" (feat. {', '.join(feat[:-1]) + ' & ' if feat[:-1] else ''}{feat[-1]})" if feat else '')
    out = re.search(r'Released on: (\d{4}-\d\d-\d\d)', info['about'])
    return track(info, title=title, song=name, artists=artist_ids, feat=feat, kind='audio', source=source, date=out.group(1) if out else str(info['day']))


def judge_upload(songs, artist, info):
    """A video on the artist's own channel. Returns a track, or the reason to skip it."""
    why = not_a_song(info['title'], info['seconds'], own=True)
    if why:
        return why
    if (info['channel'], key(info['title'])) in songs.uploads:
        return 'same title already on the channel'
    others = [a for a in named(info['title']) if a != artist]
    return track(info, artists=[artist, *others], source='channel')


def judge_feature(songs, info, row):
    """A video on someone else's channel. Returns a track, or the reason to skip it."""
    title = info['title']
    familiar = songs.channels.get(info['channel_id'], set())
    artists = named(title, familiar)
    linked = {i for _, i in row.get('people', [])}
    if not familiar and 'day3' in artists and ARTISTS['day3']['music'] not in linked and not songs.is_day3(title):
        artists.remove('day3')
        if not artists and NAMES['day3'].search(performers(title)) and OFFICIAL.search(title) and not NEVER.search(title):
            return 'may be a different Day3'
    if not artists or NEVER.search(title):
        return None
    why = not_a_song(title, info['seconds'])
    if why:
        return why
    name = song_name(title)
    listed = songs.has(artists, name) or (' - ' not in title and songs.mentioned(artists, title))
    if listed and not (familiar and kind(title) == 'video' and not songs.has_video(artists, name) and ' - ' in title):
        return 'song already listed'
    if not familiar and not (row.get('type') == 'MUSIC_VIDEO_TYPE_OMV' or OFFICIAL.search(title)):
        return 'unknown channel'
    return track(info, artists=artists)


def judge_audio(songs, artists, info, row):
    """An official audio track. Returns a track, the reason to skip it, or None if the song is already listed."""
    if songs.has(artists, row['title']):
        return None
    own = info['channel_id'] in [ARTISTS[a][page] for a in artists for page in ('music', 'upload')]
    if own and 'day3' in artists and not DAY3_LABELS.search(info['about']):
        return 'may be a different Day3'
    if not SHORTEST - 15 <= info['seconds'] <= LONGEST:
        return 'unusual length'
    return audio_track(info, row, artists, 'release' if own else 'feature')


# ---------- the update ----------

def answered(results, share, what):
    good = [r for r in results if r is not None]
    if len(good) < share * len(results):
        raise Stop(f'YouTube only answered {len(good)} of {len(results)} {what}')
    return good


def look_up(ids):
    """Video details for each id. Retries once, slowly, for any that did not answer."""
    found = dict(zip(ids, every(video, ids)))
    for i in [i for i, v in found.items() if v is None][:40]:
        time.sleep(1)
        found[i] = video(i)
    return found


def find_new(songs, state, cutoff, log):
    reviewed = {*state['reviewed'], *(s['id'] for s in state['skipped']), *state['gone']}
    fresh = lambda i: i not in songs.by_id and i not in reviewed
    added = []

    def settle(result, info):
        if isinstance(result, dict):
            songs.add(result)
            added.append(result)
            log(f"added    {result['id']}  {result['title']}  [{result['channel']}]")
        elif result:
            state['skipped'].append(dict(id=info['id'], title=clean(info['title']), channel=info['channel'], date=str(info['day']), why=result))
            log(f"skipped  {info['id']}  {info['title']}  [{info['channel']}]: {result}")

    def details(rows):
        rows = {r['id']: r for r in reversed(rows) if fresh(r['id'])}
        infos = look_up(list(rows))
        answered(list(infos.values()), .8, 'new videos')
        ready = [{**v, 'seconds': rows[i]['seconds'], 'row': rows[i]} for i, v in infos.items() if v and v['day']]
        return sorted(ready, key=lambda v: v['day'])

    # 1. The two artists' own channels
    for artist, who in ARTISTS.items():
        latest = uploads(who['upload'])
        if not latest or not any(v['id'] in songs.by_id for v in latest):
            raise Stop(f"{who['name']}'s channel came back empty or unrecognisable")
        for info in details(latest):
            if info['channel_id'] == who['upload']:
                settle(judge_upload(songs, artist, info), info)
            else:  # a joint upload that another channel posted
                settle(not_a_song(info['title'], info['seconds']) or track(info, artists=[artist]), info)

    # 2. Their new albums, EPs and singles
    new_albums = []
    for artist in ARTISTS:
        listed = releases(ARTISTS[artist]['music'])
        if not listed:
            raise Stop(f"{ARTISTS[artist]['name']}'s releases came back empty")
        for item in every(release, [r for r in listed if r not in state['releases']]):
            if not item or not item['rows']:
                continue  # try again next time
            if ARTISTS[artist]['music'] in item['by']:
                for info in details(item['rows']):
                    settle(judge_audio(songs, [artist], info, info['row']), info)
                if item['type'] in ('Album', 'EP'):
                    new_albums.append((artist, item))
            state['releases'].append(item['id'])

    # 3. Songs on other people's channels
    familiar = {*state['channels'], *songs.channels}
    pairs = sorted({f"{t['channel']} {ARTISTS[a]['name']}" for t in songs.by_id.values() if t['source'] == 'feature' for a in t['artists']})
    channel_rows = answered(every(uploads, sorted(familiar)), .8, 'collaborator channels')
    search_rows = answered(every(search_videos, SEARCHES), .8, 'searches')
    music = answered(every(search_music, [(q, p) for q in SEARCHES for p in (SONGS, VIDEOS)] + [(q, SONGS) for q in pairs]), .8, 'music searches')
    if not any(search_rows) or not any(music):
        raise Stop('every search came back empty')
    ours = {who['music'] for who in ARTISTS.values()}
    music_rows_found = [r for rows in music for r in rows]
    for row in music_rows_found:  # remember who they make songs with
        if row['type'] == 'MUSIC_VIDEO_TYPE_ATV' and songs.credited(row):
            state['people'].update({i: name for name, i in row['people'] if i not in ours})
    audio_pages = {t['channelUrl'].rsplit('/', 1)[1] for t in songs.by_id.values() if t['source'] == 'feature' and t['kind'] == 'audio' and '/channel/' in t['channelUrl']}
    friends = answered(every(releases, sorted({*state['people'], *audio_pages})), .8, 'collaborator pages')
    unseen = sorted({r for page in friends for r, year in page.items() if year >= cutoff.year} - set(state['releases']))
    if len(unseen) > MANY:
        raise Stop(f'{len(unseen)} new releases at once')
    for item in every(release, unseen):
        if item and item['rows']:
            music_rows_found += [{**r, 'new': True} for r in item['rows']]
            state['releases'].append(item['id'])

    credited, titled = {}, {}
    for row in music_rows_found:
        if row['type'] == 'MUSIC_VIDEO_TYPE_ATV':
            artists = songs.credited(row)
            if artists or row.get('new'):  # the credits of a new release may only be in its description
                credited.setdefault(row['id'], {**row, 'artists': artists})
        elif named(row['title'], ['stoneda5th']):
            titled.setdefault(row['id'], row)
    for row in (r for rows in [*channel_rows, *search_rows] for r in rows):
        if named(row['title'], ['stoneda5th']):
            titled.setdefault(row['id'], row)
    own = {who['upload'] for who in ARTISTS.values()}
    for info in details([r for r in titled.values() if not NEVER.search(r['title'])]):
        if info['day'] >= cutoff and info['channel_id'] not in own:
            settle(judge_feature(songs, info, info['row']), info)
    for info in details([r for r in credited.values() if not r['artists'] or not songs.has(r['artists'], r['title'])]):
        artists = info['row']['artists'] or songs.credited(info['row'], info['about'])
        if artists and info['day'] >= cutoff:
            settle(judge_audio(songs, artists, info, info['row']), info)

    # 4. Album pages for new albums, now that their songs are listed
    have = {key(a['title']) for a in songs.catalog['albums']}
    for artist, item in new_albums:
        tracks = []
        for row in item['rows']:
            match = row['id'] if row['id'] in songs.by_id else next(
                (t['id'] for t in sorted(songs.by_id.values(), key=lambda t: t['kind'] != 'audio')
                 if artist in t['artists'] and t['kind'] != 'live' and key(t['song']) == key(without_guests(row['title']))), None)
            if match and match not in tracks:
                tracks.append(match)
        if key(item['title']) not in have and len(tracks) >= max(2, .6 * len(item['rows'])):
            have.add(key(item['title']))
            songs.catalog['albums'].append(dict(id=key(item['title']), title=item['title'], artist=artist, type=item['type'],
                                                year=item['year'], cover=item['cover'], tracks=tracks))
            log(f"album    {item['title']} ({len(tracks)} songs)")
    return added


def refresh(songs, state, log):
    """New view counts. Songs taken off YouTube are hidden, and come back if YouTube brings them back."""
    old = [i for i in songs.by_id]
    infos = look_up(old + list(state['gone']))
    answered([infos[i] for i in old], .95, 'songs')
    albums = {a['id']: a['tracks'] for a in songs.catalog['albums']}
    for i, was in list(state['gone'].items()):
        if infos[i]:
            del state['gone'][i]
            songs.by_id[i] = was['track']
            for album, spot in was['albums'].items():
                albums.get(album, []).insert(spot, i)
            log(f"back     {i}  {was['track']['title']}")
    missing = [i for i in old if infos[i] == {}]
    if len(missing) > 12:
        raise Stop(f'{len(missing)} songs look deleted at once')
    for i in missing:
        if really_gone(i):
            t = songs.by_id.pop(i)
            state['gone'][i] = dict(track=t, albums={a: tracks.index(i) for a, tracks in albums.items() if i in tracks})
            log(f"gone     {i}  {t['title']}")
    for i, t in songs.by_id.items():
        if infos.get(i) and infos[i]['views']:
            t['views'] = infos[i]['views']


def check(catalog, before):
    tracks = catalog['tracks']
    ids = {t['id'] for t in tracks}
    fields = {'id', 'title', 'song', 'artists', 'feat', 'channel', 'channelUrl', 'kind', 'duration', 'views', 'date', 'source'}
    problems = [t['id'] for t in tracks if set(t) != fields or not re.fullmatch(r'[\w-]{11}', t['id']) or not t['title'] or not t['song']
                or not t['artists'] or not set(t['artists']) <= set(ARTISTS) or not re.fullmatch(r'\d{4}-\d\d-\d\d', t['date'] or '')
                or t['source'] not in ('channel', 'release', 'feature') or t['duration'] <= 0]
    if problems or len(ids) != len(tracks):
        raise Stop(f'badly formed songs: {problems}')
    if any(not a['tracks'] or not set(a['tracks']) <= ids for a in catalog['albums']):
        raise Stop('an album lists a missing song')
    if len({a['id'] for a in catalog['albums']}) != len(catalog['albums']):
        raise Stop('two albums share an id')
    if len(tracks) < before - 12 or len(tracks) > before + 40:
        raise Stop(f'the list went from {before} to {len(tracks)} songs, which looks wrong')


def update(log=print):
    catalog = json.loads(CATALOG.read_text())
    state = json.loads(STATE.read_text())
    before = len(catalog['tracks'])
    songs = Songs(catalog)
    refresh(songs, state, log)
    cutoff = dt.date.fromisoformat(catalog['asOf']) - dt.timedelta(days=LOOK_BACK)
    added = find_new(songs, state, cutoff, log)
    catalog['tracks'] = sorted(songs.by_id.values(), key=lambda t: (t['date'], t['id']), reverse=True)
    for album in catalog['albums']:
        album['tracks'] = [i for i in album['tracks'] if i in songs.by_id]
    catalog['albums'] = sorted((a for a in catalog['albums'] if a['tracks']), key=lambda a: (a['artist'], -a['year']))
    catalog['asOf'] = str(TODAY)
    state['skipped'] = state['skipped'][-200:]
    check(catalog, before)
    for path, data in ((CATALOG, catalog), (STATE, state)):
        path.with_suffix('.new').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
    for path in (CATALOG, STATE):
        os.replace(path.with_suffix('.new'), path)
    names = ', '.join(t['song'] for t in added[:3]) + (f' and {len(added) - 3} more' if len(added) > 3 else '')
    return f"Add {len(added)} new song{'s' if len(added) != 1 else ''}: {names}" if added else 'Refresh view counts', len(catalog['tracks'])


if __name__ == '__main__':
    lines = []

    def log(line):
        lines.append(line)
        print(line, flush=True)

    try:
        message, total = update(log)
    except Stop as why:
        print(f'::error::Song list left as it was: {why}')
        sys.exit(1)
    print(f'{message}. {total} songs listed.')
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write(f'message={message}\n')
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write(f'**{message}.** {total} songs listed.\n\n```\n' + '\n'.join(lines or ['nothing new']) + '\n```\n')
