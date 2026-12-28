"""여행 노트 시험 공용 도구.

- 저장소 폴더를 내 컴퓨터 안의 작은 웹 서버(127.0.0.1)로 띄워요.
- 브라우저는 Playwright(화면 없는 크롬)로 조작해요.
- 바깥 인터넷(Supabase, Google, CDN)에는 절대 나가지 않아요. 필요한 것만 가짜로 바꿔 주고 나머지는 막아요.
- 로그인·서버 저장이 필요한 시험은 fakes/의 가짜 Supabase를 써요. 비밀값은 필요 없어요.
"""
import functools
import http.server
import json
import pathlib
import re
import sys
import threading
import time
from urllib.parse import urlparse

import pytest
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from fakes.fake_db import DB  # noqa: E402
from helpers import wait_until  # noqa: E402

FAKE_SB = (HERE / 'fakes' / 'fake_supabase.js').read_text(encoding='utf-8')
# 세계 지도 모양(jsvectormap, MIT). CI에서는 npm으로 받아 두고, 없으면 지도 시험만 건너뛰어요.
WORLD_JS = HERE / '.cache' / 'node_modules' / 'jsvectormap' / 'dist' / 'maps' / 'world.js'

CONFIG_ONLINE = (
    "window.TN_CONFIG={supabaseUrl:'https://fake.supabase.co',"
    "supabaseKey:'sb_publishable_test',providers:['google']}"
)
CONFIG_LOCAL = 'window.TN_CONFIG={}'  # 로그인 없이 이 기기에서만 동작


def seed_text(name):
    return (HERE / 'data' / f'seed_{name}.json').read_text(encoding='utf-8')


def index_html():
    # 진짜 Supabase 라이브러리 대신 가짜를 넣을 거라, 무결성(SRI) 확인 속성을 빼요
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    return re.sub(r'\s+integrity="[^"]+"', '', html)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


@pytest.fixture(scope='session')
def base_url():
    srv = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 0), functools.partial(_Quiet, directory=str(ROOT))
    )
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    yield f'http://127.0.0.1:{srv.server_address[1]}'
    srv.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def errors():
    """페이지에서 난 자바스크립트 오류를 모아요. 시험 끝에 비어 있어야 해요."""
    return []


@pytest.fixture
def fake_db():
    return DB()


def _wire(ctx, base_url, errors, online, db):
    html = index_html()

    def handle(route):
        url = route.request.url
        if url.startswith(base_url):
            path = urlparse(url).path
            if path in ('/', '/index.html'):
                return route.fulfill(body=html, content_type='text/html')
            if path == '/js/config.js':
                return route.fulfill(
                    body=CONFIG_ONLINE if online else CONFIG_LOCAL,
                    content_type='text/javascript',
                )
            return route.continue_()
        if online and 'supabase-js' in url:
            return route.fulfill(body=FAKE_SB, content_type='text/javascript')
        if 'jsvectormap' in url and url.endswith('world.js') and WORLD_JS.exists():
            return route.fulfill(path=str(WORLD_JS), content_type='text/javascript')
        return route.abort()  # 바깥 인터넷은 전부 막아요

    ctx.route('**/*', handle)
    if db is not None:
        ctx.expose_function('dbcall', db.call)

    def on_page(pg):
        pg.on('pageerror', lambda e: errors.append(f'{pg.url}: {e}'))

    ctx.on('page', on_page)


@pytest.fixture
def local_app(browser, base_url, errors):
    """로그인 없이 이 기기에서만 쓰는 앱. seed: 'basic' 또는 'osaka'."""
    ctxs = []

    def make(seed='basic', width=1400, height=950, extra=None):
        ctx = browser.new_context(
            viewport={'width': width, 'height': height}, service_workers='block'
        )
        ctxs.append(ctx)
        _wire(ctx, base_url, errors, online=False, db=None)
        store = {'tripnote-v4': seed_text(seed), **(extra or {})}
        ctx.add_init_script(
            'if(/^http/.test(location.protocol)&&!sessionStorage.getItem("__seeded")){localStorage.clear();'
            + ''.join(
                f'localStorage.setItem({json.dumps(k)},{json.dumps(v)});'
                for k, v in store.items()
            )
            + 'sessionStorage.setItem("__seeded","1")}'
        )
        pg = ctx.new_page()
        pg.goto(base_url + '/')
        assert wait_until(pg, 'window.TN_APP && TN_APP.data().trips.length > 0')
        return pg

    yield make
    for c in ctxs:
        c.close()


@pytest.fixture
def device(browser, base_url, errors, fake_db):
    """가짜 서버에 붙는 기기 하나(브라우저 하나). 기기마다 저장소가 따로예요."""
    ctxs = []

    def make(uid='u1', width=1280, seed='basic'):
        ctx = browser.new_context(
            viewport={'width': width, 'height': 900}, service_workers='block'
        )
        ctxs.append(ctx)
        _wire(ctx, base_url, errors, online=True, db=fake_db)
        ctx.add_init_script(f'window.__uid={json.dumps(uid)}')
        ctx.add_init_script(
            "if(/^http/.test(location.protocol)&&!sessionStorage.getItem('__seeded')){sessionStorage.setItem('__seeded','1');if(!localStorage.getItem('tripnote-v4'))localStorage.setItem('tripnote-v4',"
            + json.dumps(seed_text(seed))
            + ')}'
        )
        pg = ctx.new_page()
        pg.goto(base_url + '/')
        assert wait_until(pg, 'window.TN_APP')
        return ctx, pg

    yield make
    for c in ctxs:
        try:
            c.close()
        except Exception:
            pass
