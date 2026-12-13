"""Kzoro Studio: FastAPI + SQLite/PostgreSQL backend for owner-authenticated content management,
AI-powered Tu Vi & Tarot interpretation, and NotebookLM knowledge base integration.
No account/password is included in this project. Set up owner with setup-admin command
or via KZORO_ADMIN_PASSWORD environment variable on cloud hosts.
"""
from __future__ import annotations

import argparse
import getpass
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv('KZORO_DB_PATH', str(ROOT / 'data' / 'kzoro.sqlite3')))
KNOWLEDGE_SEED_PATH = ROOT / 'knowledge' / 'tuvi_notebooklm.json'
COOKIE_NAME = 'kzoro_owner_session'
SESSION_SECONDS = 7 * 24 * 60 * 60
COOKIE_SECURE = os.getenv('KZORO_HTTPS', '').lower() in ('1', 'true', 'yes')
MAX_TITLE = 160
MAX_BODY = 15000

app = FastAPI(title='Kzoro Studio', docs_url=None, redoc_url=None, openapi_url=None)
LOGIN_ATTEMPTS = defaultdict(deque)
CONTRIBUTION_ATTEMPTS = defaultdict(deque)
AI_ATTEMPTS = defaultdict(deque)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def get_database_url() -> str:
    url = os.getenv('DATABASE_URL', '').strip()
    if url.startswith('postgres://'):
        url = 'postgresql://' + url[len('postgres://'):]
    return url


def is_postgres() -> bool:
    return get_database_url().startswith('postgresql://')


class DBWrapper:
    """Thin compatibility layer supporting both local SQLite and external PostgreSQL."""

    def __init__(self, conn, postgres: bool):
        self.conn = conn
        self.postgres = postgres

    def _sql(self, sql: str) -> str:
        return sql.replace('?', '%s') if self.postgres else sql

    def execute(self, sql: str, params=()):
        return self.conn.execute(self._sql(sql), params)

    def insert_id(self, sql: str, params=()) -> int:
        if self.postgres:
            row = self.conn.execute(self._sql(sql) + ' RETURNING id', params).fetchone()
            return int(row['id'])
        cur = self.conn.execute(sql, params)
        return int(cur.lastrowid)


@contextmanager
def db_conn():
    if is_postgres():
        import psycopg
        from psycopg.rows import dict_row
        conn = psycopg.connect(get_database_url(), row_factory=dict_row, connect_timeout=15)
        try:
            yield DBWrapper(conn, postgres=True)
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
    else:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(DB_PATH), timeout=20)
        conn.row_factory = sqlite3.Row
        conn.execute('PRAGMA foreign_keys=ON')
        conn.execute('PRAGMA journal_mode=WAL')
        try:
            yield DBWrapper(conn, postgres=False)
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


SQLITE_SCHEMA = '''
CREATE TABLE IF NOT EXISTS owner(
    username TEXT PRIMARY KEY,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
    token_hash TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    csrf TEXT NOT NULL,
    expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS posts(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('draft','published')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS interpretations(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    target_type TEXT NOT NULL,
    target_key TEXT NOT NULL,
    orientation TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(target_type,target_key,orientation)
);
CREATE TABLE IF NOT EXISTS contributions(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_key TEXT NOT NULL,
    orientation TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
    created_at TEXT NOT NULL,
    reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS settings(
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS knowledge_docs(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'NotebookLM Tử vi',
    tags TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
);
'''

POSTGRES_STATEMENTS = [
    '''CREATE TABLE IF NOT EXISTS owner(
        username TEXT PRIMARY KEY,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    )''',
    '''CREATE TABLE IF NOT EXISTS sessions(
        token_hash TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        csrf TEXT NOT NULL,
        expires BIGINT NOT NULL
    )''',
    '''CREATE TABLE IF NOT EXISTS posts(
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        body TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('draft','published')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )''',
    '''CREATE TABLE IF NOT EXISTS interpretations(
        id SERIAL PRIMARY KEY,
        target_type TEXT NOT NULL,
        target_key TEXT NOT NULL,
        orientation TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(target_type,target_key,orientation)
    )''',
    '''CREATE TABLE IF NOT EXISTS contributions(
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_key TEXT NOT NULL,
        orientation TEXT NOT NULL,
        body TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
        created_at TEXT NOT NULL,
        reviewed_at TEXT
    )''',
    '''CREATE TABLE IF NOT EXISTS settings(
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )''',
    '''CREATE TABLE IF NOT EXISTS knowledge_docs(
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'NotebookLM Tử vi',
        tags TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
    )''',
]


def init_db():
    with db_conn() as db:
        if db.postgres:
            for stmt in POSTGRES_STATEMENTS:
                db.execute(stmt)
        else:
            db.conn.executescript(SQLITE_SCHEMA)


def hash_password(password: str, salt_hex: str) -> str:
    return hashlib.scrypt(password.encode('utf-8'), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1).hex()


def bootstrap_admin_from_env() -> None:
    """Optional non-interactive owner setup for cloud hosts (e.g. Render)."""
    password = os.getenv('KZORO_ADMIN_PASSWORD', '').strip()
    if not password:
        return
    username = os.getenv('KZORO_ADMIN_USER', 'owner').strip() or 'owner'
    if not re.fullmatch(r'[a-zA-Z0-9_-]{3,32}', username) or len(password) < 12 or len(password) > 256:
        print('Cảnh báo: KZORO_ADMIN_PASSWORD phải dài từ 12–256 ký tự; bỏ qua tự động tạo admin.', file=sys.stderr)
        return
    with db_conn() as db:
        exists = db.execute('SELECT 1 FROM owner WHERE username=?', (username,)).fetchone()
        if exists and os.getenv('KZORO_ADMIN_SYNC', '').lower() not in ('1', 'true', 'yes'):
            return
        salt = secrets.token_hex(16)
        db.execute(
            'INSERT INTO owner(username,password_salt,password_hash,created_at) VALUES(?,?,?,?) '
            'ON CONFLICT(username) DO UPDATE SET password_salt=excluded.password_salt,password_hash=excluded.password_hash',
            (username, salt, hash_password(password, salt), utc_now()),
        )
    print(f'Đã tự động khởi tạo tài khoản chủ website từ biến môi trường: {username}')


@app.on_event('startup')
def on_startup():
    init_db()
    bootstrap_admin_from_env()


def setup_admin(username: str = 'owner'):
    username = username.strip()
    if not re.fullmatch(r'[a-zA-Z0-9_-]{3,32}', username):
        raise ValueError('Tên tài khoản chỉ gồm a-z, số, dấu gạch dưới hoặc gạch nối (3–32 ký tự).')
    init_db()
    password = getpass.getpass('Nhập mật khẩu chủ website (ít nhất 12 ký tự): ')
    confirm = getpass.getpass('Nhập lại mật khẩu: ')
    if password != confirm:
        raise ValueError('Hai mật khẩu không trùng nhau.')
    if len(password) < 12 or len(password) > 256:
        raise ValueError('Mật khẩu phải dài từ 12 đến 256 ký tự.')
    salt = secrets.token_hex(16)
    with db_conn() as db:
        db.execute(
            'INSERT INTO owner(username,password_salt,password_hash,created_at) VALUES(?,?,?,?) '
            'ON CONFLICT(username) DO UPDATE SET password_salt=excluded.password_salt,password_hash=excluded.password_hash',
            (username, salt, hash_password(password, salt), utc_now()),
        )
        db.execute('DELETE FROM sessions WHERE username=?', (username,))
    print(f'Đã thiết lập tài khoản chủ website: {username}. Mọi phiên đăng nhập cũ đã bị thu hồi.')


def rate_limit(store, key, cap, window=900) -> bool:
    now = time.time()
    queue = store[key]
    while queue and queue[0] < now - window:
        queue.popleft()
    if len(queue) >= cap:
        return False
    queue.append(now)
    return True


def client_identifier(request: Request) -> str:
    return request.client.host if request.client else 'unknown'


def require_same_origin(request: Request) -> None:
    origin = request.headers.get('origin')
    if origin:
        from urllib.parse import urlsplit
        try:
            parsed = urlsplit(origin)
            host = request.headers.get('host', '')
            if parsed.netloc.lower() != host.lower() or parsed.scheme not in ('http', 'https'):
                raise HTTPException(403, 'Yêu cầu khác nguồn bị từ chối.')
        except ValueError:
            raise HTTPException(403, 'Nguồn yêu cầu không hợp lệ.')


def get_owner_session(request: Request):
    token = request.cookies.get(COOKIE_NAME, '')
    if len(token) < 40:
        return None
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    with db_conn() as db:
        row = db.execute('SELECT * FROM sessions WHERE token_hash=? AND expires>?', (token_hash, int(time.time()))).fetchone()
    return dict(row) if row else None


def require_owner(request: Request):
    session = get_owner_session(request)
    if not session:
        raise HTTPException(status_code=401, detail='Vui lòng đăng nhập với tài khoản chủ website.')
    return session


def require_owner_write(request: Request):
    require_same_origin(request)
    session = require_owner(request)
    given = request.headers.get('x-kzoro-csrf', '')
    if not given or not hmac.compare_digest(given, session['csrf']):
        raise HTTPException(status_code=403, detail='Token xác thực phiên không hợp lệ.')
    return session


def normalized_field(value: str, field: str, min_length: int, max_length: int) -> str:
    clean = str(value).strip()
    if len(clean) < min_length or len(clean) > max_length:
        raise HTTPException(422, f'{field} phải dài {min_length}–{max_length} ký tự.')
    if '\x00' in clean:
        raise HTTPException(422, f'{field} chứa ký tự không hợp lệ.')
    return clean


def validated_target(target_type: str, target_key: str, orientation: str):
    if target_type not in ('tarot', 'palace', 'star', 'pair'):
        raise HTTPException(422, 'Nhóm luận giải không hợp lệ.')
    target_key = normalized_field(target_key, 'Đối tượng luận giải', 1, 100)
    if orientation not in ('general', 'upright', 'reversed'):
        raise HTTPException(422, 'Chiều luận giải không hợp lệ.')
    if target_type != 'tarot' and orientation != 'general':
        raise HTTPException(422, 'Tử Vi chỉ dùng chiều luận giải chung.')
    if target_type == 'tarot' and orientation == 'general':
        raise HTTPException(422, 'Tarot cần chọn xuôi hoặc ngược.')
    return target_type, target_key, orientation


def parse_post(data):
    title = normalized_field(data.title, 'Tiêu đề', 3, MAX_TITLE)
    body = normalized_field(data.body, 'Nội dung', 10, MAX_BODY)
    summary = normalized_field(data.summary, 'Tóm tắt', 0, 400)
    if data.category not in ('tuvi', 'tarot', 'general'):
        raise HTTPException(422, 'Chủ đề bài viết không hợp lệ.')
    if data.status not in ('draft', 'published'):
        raise HTTPException(422, 'Trạng thái bài viết không hợp lệ.')
    return title, summary, data.category, body, data.status


# ---------- AI Configuration & NotebookLM Knowledge Helpers ----------

def load_seed_knowledge() -> dict[str, Any]:
    if not KNOWLEDGE_SEED_PATH.exists():
        return {'notebook_name': 'Tử vi', 'notebook_url': '', 'sources': [], 'chunks': []}
    try:
        return json.loads(KNOWLEDGE_SEED_PATH.read_text(encoding='utf-8'))
    except Exception:
        return {'notebook_name': 'Tử vi', 'notebook_url': '', 'sources': [], 'chunks': []}


def get_settings_map() -> dict[str, str]:
    with db_conn() as db:
        rows = db.execute('SELECT key, value FROM settings').fetchall()
    return {r['key']: r['value'] for r in rows}


def get_ai_runtime_config() -> dict[str, Any]:
    saved = get_settings_map()
    seed = load_seed_knowledge()
    provider = (saved.get('ai_provider') or os.getenv('AI_PROVIDER') or 'gemini').strip().lower()
    if provider not in ('gemini', 'openai'):
        provider = 'gemini'
    default_model = 'gemini-3.5-flash-lite' if provider == 'gemini' else 'gpt-4o-mini'
    model = (saved.get('ai_model') or os.getenv('AI_MODEL') or default_model).strip()
    base_url = (saved.get('ai_base_url') or os.getenv('AI_BASE_URL') or 'https://api.openai.com/v1').strip().rstrip('/')
    api_key = (
        saved.get('ai_api_key')
        or (os.getenv('GEMINI_API_KEY') if provider == 'gemini' else os.getenv('OPENAI_API_KEY'))
        or os.getenv('AI_API_KEY')
        or ''
    ).strip()
    notebooklm_url = (saved.get('notebooklm_url') or seed.get('notebook_url') or '').strip()
    notebooklm_name = (saved.get('notebooklm_name') or seed.get('notebook_name') or 'Tử vi').strip()
    extra_instructions = (saved.get('ai_system_extra') or '').strip()
    return {
        'provider': provider,
        'model': model,
        'base_url': base_url,
        'api_key': api_key,
        'configured': bool(api_key),
        'notebooklm_url': notebooklm_url,
        'notebooklm_name': notebooklm_name,
        'extra_instructions': extra_instructions,
        'seed_sources': seed.get('sources', []),
    }


def mask_key(key: str) -> str:
    if not key:
        return ''
    if len(key) <= 8:
        return '••••'
    return f'{key[:4]}••••{key[-4:]}'


def get_all_knowledge_chunks() -> list[dict[str, Any]]:
    seed = load_seed_knowledge()
    chunks: list[dict[str, Any]] = []
    for item in seed.get('chunks', []):
        chunks.append({
            'id': item.get('id', ''),
            'title': item.get('title', ''),
            'source': item.get('source', 'NotebookLM Tử vi'),
            'tags': item.get('tags', []),
            'content': item.get('content', ''),
            'builtin': True,
        })
    with db_conn() as db:
        rows = db.execute('SELECT id, title, source, tags, content, created_at FROM knowledge_docs ORDER BY id DESC').fetchall()
    for r in rows:
        tags = [t.strip().lower() for t in str(r['tags'] or '').split(',') if t.strip()]
        chunks.append({
            'id': f"custom_{r['id']}",
            'db_id': r['id'],
            'title': r['title'],
            'source': r['source'] or 'Ghi chú NotebookLM',
            'tags': tags,
            'content': r['content'],
            'builtin': False,
        })
    return chunks


def retrieve_tuvi_knowledge(query_text: str, focus: str = 'tong_quan', limit: int = 5) -> list[dict[str, Any]]:
    chunks = get_all_knowledge_chunks()
    text_lower = query_text.lower()
    focus_boosts = {
        'tong_quan': ['tổng quan', 'mệnh', 'thái tuế', 'chính tinh', 'tứ hóa', 'thân cư'],
        'su_nghiep': ['quan lộc', 'tài bạch', 'sự nghiệp', 'tiền bạc', 'tứ hóa', 'cách cục'],
        'tinh_duyen': ['phu thê', 'tình duyên', 'hôn nhân', 'phúc đức', 'thân cư'],
        'van_han': ['đại hạn', 'tiểu hạn', 'lưu niên', 'vận hạn', 'tứ hóa', 'tuần'],
        'cung': ['tam hợp', 'xung chiếu', 'vô chính diệu', 'chính tinh', 'tuần', 'tứ hóa'],
    }
    boost_terms = focus_boosts.get(focus, focus_boosts['tong_quan'])
    scored: list[tuple[float, dict[str, Any]]] = []
    for chunk in chunks:
        score = 0.0
        if chunk.get('id') == 'nb_framework_structure':
            score += 4.0
        if not chunk.get('builtin'):
            score += 2.5
        tags = [str(t).lower() for t in chunk.get('tags', [])]
        for tag in tags:
            if tag and tag in text_lower:
                score += 3.0
            if tag in boost_terms:
                score += 2.0
        haystack = f"{chunk.get('title', '')} {chunk.get('content', '')}".lower()
        for term in boost_terms:
            if term in haystack:
                score += 1.2
        scored.append((score, chunk))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [c for _, c in scored[:limit]]


def format_chart_for_ai(chart: dict[str, Any], focus: str, palace_name: str, question: str) -> str:
    lines = []
    person = str(chart.get('personName') or 'Đương số').strip()
    lines.append(f"Đương số: {person}")
    lines.append(f"Giới tính: {'Nữ' if chart.get('gender') == 'female' else 'Nam'}")
    lines.append(
        f"Âm lịch: Ngày {chart.get('day')}/{chart.get('month')}/{chart.get('year')}"
        f"{' (tháng nhuận)' if chart.get('isLeap') else ''} — Năm {chart.get('yearName')} — Giờ {chart.get('hourChi')}"
    )
    lines.append(
        f"Mệnh tại cung {chart.get('menhChi')} (hành {chart.get('menhElement')}) | "
        f"Thân cư {chart.get('thanCu')} tại {chart.get('thanChi')} | "
        f"Nạp âm: {chart.get('napAmElement')} | Cục: {chart.get('cucName')} ({chart.get('relation')})"
    )
    lines.append(
        f"Năm xem hạn: {chart.get('viewYear')} (tuổi mụ {chart.get('age')}) | "
        f"Đại hạn hiện tại: {chart.get('majorSummary') or 'Chưa vào Đại hạn'} | "
        f"Tiểu hạn tại: {chart.get('minorSummary') or '—'}"
    )
    lines.append("\nCHI TIẾT 12 CUNG:")
    for p in chart.get('palaces', []):
        markers = []
        if p.get('isMenh'):
            markers.append('MỆNH')
        if p.get('isThan'):
            markers.append('THÂN')
        if p.get('isMinor'):
            markers.append(f"TIỂU HẠN {chart.get('viewYear')}")
        marker_str = f" [{' · '.join(markers)}]" if markers else ''
        decade = p.get('decadeRange') or ''
        main_stars = ', '.join(p.get('mainStars', [])) or 'Vô chính diệu'
        hoa_stars = ', '.join(p.get('hoaStars', []))
        aux_stars = ', '.join(p.get('auxStars', []))
        year_stars = ', '.join(p.get('yearStars', []))
        void_stars = ', '.join(p.get('voidStars', []))
        parts = [f"Chính tinh: {main_stars}"]
        if hoa_stars:
            parts.append(f"Tứ Hóa: {hoa_stars}")
        if void_stars:
            parts.append(f"Tuần/Triệt: {void_stars}")
        if aux_stars:
            parts.append(f"Phụ tinh/Vòng sao: {aux_stars}")
        if year_stars:
            parts.append(f"Lưu niên: {year_stars}")
        lines.append(f"- Cung {p.get('name')} ({p.get('chi')} · {p.get('element')}, Đại hạn {decade}){marker_str}: " + ' | '.join(parts))

    focus_labels = {
        'tong_quan': 'Luận giải tổng quan lá số (Âm Dương Ngũ Hành Mệnh–Cục, 4 cung trụ cột Mệnh–Thân–Tài–Quan, cách cục nổi bật và lời khuyên thực tế)',
        'su_nghiep': 'Luận giải chuyên sâu Sự nghiệp, Công danh & Tài chính (tam hợp Mệnh–Tài–Quan, Thiên Di, định hướng nghề nghiệp và quản trị tài chính)',
        'tinh_duyen': 'Luận giải chuyên sâu Tình duyên, Hôn nhân & Gia đạo (cung Phu Thê, Phúc Đức, Mệnh–Thân, cách dung hòa quan hệ)',
        'van_han': f"Luận giải Vận hạn Đại hạn hiện tại và Tiểu hạn / Lưu niên năm {chart.get('viewYear')}",
        'cung': f"Luận giải chuyên sâu cung {palace_name or 'Mệnh'} trong mối liên hệ với Tam hợp, Xung chiếu và toàn cục lá số",
    }
    lines.append(f"\nYÊU CẦU LUẬN GIẢI: {focus_labels.get(focus, focus_labels['tong_quan'])}")
    if question.strip():
        lines.append(f"CÂU HỎI CỤ THỂ CỦA NGƯỜI DÙNG: {question.strip()}")
    return '\n'.join(lines)


def build_offline_tuvi_summary(chart: dict[str, Any], focus: str, palace_name: str, chunks: list[dict[str, Any]]) -> str:
    palaces = chart.get('palaces', [])
    menh = next((p for p in palaces if p.get('isMenh')), palaces[0] if palaces else {})
    than = next((p for p in palaces if p.get('isThan')), {})
    tai = next((p for p in palaces if p.get('name') == 'Tài Bạch'), {})
    quan = next((p for p in palaces if p.get('name') == 'Quan Lộc'), {})
    target_palace = next((p for p in palaces if p.get('name') == palace_name), menh) if focus == 'cung' else menh

    def stars_text(p: dict[str, Any]) -> str:
        mains = ', '.join(p.get('mainStars', [])) or 'Vô chính diệu'
        hoas = ', '.join(p.get('hoaStars', []))
        return f"{mains}" + (f" (Tứ Hóa: {hoas})" if hoas else '')

    kb_titles = ', '.join(f"**{c['title']}**" for c in chunks[:3])
    return (
        f"## 1. Tổng quan Nền tảng Lá Số\n"
        f"- **Đương số**: {chart.get('personName') or 'Lá số cá nhân'} ({'Nữ' if chart.get('gender') == 'female' else 'Nam'}), "
        f"năm **{chart.get('yearName')}**, giờ **{chart.get('hourChi')}**.\n"
        f"- **Mệnh – Cục**: Mệnh đóng tại **{chart.get('menhChi')}** (hành {chart.get('menhElement')}), "
        f"Nạp âm **{chart.get('napAmElement')}**, **{chart.get('cucName')}** → **{chart.get('relation')}**.\n"
        f"- **Thân cư**: **{chart.get('thanCu')}** ({chart.get('thanChi')}).\n\n"
        f"## 2. Điểm nhấn các Cung trụ cột\n"
        f"- **Cung Mệnh ({menh.get('chi', '')})**: {stars_text(menh)}.\n"
        f"- **Cung Thân ({than.get('name', '')} · {than.get('chi', '')})**: {stars_text(than)}.\n"
        f"- **Cung Tài Bạch ({tai.get('chi', '')})**: {stars_text(tai)}.\n"
        f"- **Cung Quan Lộc ({quan.get('chi', '')})**: {stars_text(quan)}.\n"
        + (f"- **Cung đang chọn ({target_palace.get('name', '')})**: {stars_text(target_palace)}.\n" if focus == 'cung' else '')
        + f"\n## 3. Vận hạn năm {chart.get('viewYear')}\n"
        f"- **Đại hạn**: {chart.get('majorSummary') or 'Chưa vào Đại hạn'}.\n"
        f"- **Tiểu hạn**: {chart.get('minorSummary') or '—'}.\n\n"
        f"## 4. Kích hoạt Luận giải AI chuyên sâu (NotebookLM + Gemini API)\n"
        f"- Hệ thống đã đối chiếu sẵn các mục tri thức từ NotebookLM: {kb_titles}.\n"
        f"- Hiện máy chủ **chưa cấu hình AI API Key**. Hãy vào tab **Studio → Cấu hình AI & NotebookLM** (hoặc đặt biến môi trường `GEMINI_API_KEY`) để AI luận giải chi tiết từng tổ hợp sao, cách cục và trả lời câu hỏi tự do của bạn."
    )


async def call_ai_provider(system_prompt: str, user_prompt: str, cfg: dict[str, Any]) -> str:
    api_key = cfg['api_key']
    provider = cfg['provider']
    model = cfg['model']
    async with httpx.AsyncClient(timeout=65.0) as client:
        if provider == 'gemini':
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            payload = {
                'system_instruction': {'parts': [{'text': system_prompt}]},
                'contents': [{'role': 'user', 'parts': [{'text': user_prompt}]}],
                'generationConfig': {'temperature': 0.65, 'maxOutputTokens': 2800},
            }
            res = await client.post(url, params={'key': api_key}, json=payload)
            if res.status_code >= 400:
                detail = ''
                try:
                    detail = res.json().get('error', {}).get('message', '')
                except Exception:
                    detail = res.text[:200]
                raise HTTPException(502, f"Lỗi Gemini API ({res.status_code}): {detail or 'Kiểm tra lại API Key hoặc tên model.'}")
            data = res.json()
            candidates = data.get('candidates') or []
            parts = (candidates[0].get('content', {}).get('parts', []) if candidates else [])
            text = ''.join(p.get('text', '') for p in parts).strip()
            if not text:
                raise HTTPException(502, 'Gemini API không trả về nội dung luận giải.')
            return text
        else:
            url = f"{cfg['base_url']}/chat/completions"
            headers = {'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'}
            payload = {
                'model': model,
                'temperature': 0.65,
                'max_tokens': 2800,
                'messages': [
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': user_prompt},
                ],
            }
            res = await client.post(url, headers=headers, json=payload)
            if res.status_code >= 400:
                detail = ''
                try:
                    detail = res.json().get('error', {}).get('message', '')
                except Exception:
                    detail = res.text[:200]
                raise HTTPException(502, f"Lỗi AI API ({res.status_code}): {detail or 'Kiểm tra lại API Key, Base URL hoặc model.'}")
            data = res.json()
            choices = data.get('choices') or []
            text = (choices[0].get('message', {}).get('content', '') if choices else '').strip()
            if not text:
                raise HTTPException(502, 'AI API không trả về nội dung luận giải.')
            return text


# ---------- Request Models ----------

class LoginPayload(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    password: str = Field(min_length=1, max_length=256)


class PostPayload(BaseModel):
    title: str
    summary: str = ''
    category: str
    body: str
    status: str = 'draft'


class InterpretationPayload(BaseModel):
    target_type: str
    target_key: str
    orientation: str = 'general'
    title: str = ''
    body: str


class ContributionPayload(BaseModel):
    name: str
    target_type: str
    target_key: str
    orientation: str = 'general'
    body: str
    website: str = ''


class ReviewPayload(BaseModel):
    status: str


class AIConfigPayload(BaseModel):
    provider: str = 'gemini'
    model: str = 'gemini-3.5-flash-lite'
    base_url: str = 'https://api.openai.com/v1'
    api_key: str = ''
    clear_api_key: bool = False
    notebooklm_url: str = ''
    notebooklm_name: str = 'Tử vi'
    extra_instructions: str = ''


class KnowledgeDocPayload(BaseModel):
    title: str
    source: str = 'NotebookLM Tử vi'
    tags: str = ''
    content: str


class TuViAIPayload(BaseModel):
    chart: dict[str, Any]
    focus: str = 'tong_quan'
    palace_name: str = ''
    question: str = ''


class TarotFeedbackPayload(BaseModel):
    scenario: str
    cards: list[dict[str, Any]]
    user_interpretation: str
    reference_hint: str = ''


# ---------- Middleware & Public Endpoints ----------

@app.middleware('http')
async def default_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['Referrer-Policy'] = 'same-origin'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['Cache-Control'] = 'no-store' if request.url.path.startswith('/api/') else 'public, max-age=3600'
    return response


@app.get('/api/health')
def health():
    return {
        'ok': True,
        'application': 'Kzoro Studio',
        'backend': True,
        'database': 'postgresql' if is_postgres() else 'sqlite',
    }


@app.get('/api/session')
def owner_session(request: Request):
    info = get_owner_session(request)
    return {'authenticated': bool(info), 'username': info['username'] if info else None, 'csrf': info['csrf'] if info else None}


@app.post('/api/login')
def login(data: LoginPayload, request: Request, response: Response):
    require_same_origin(request)
    key = client_identifier(request)
    if not rate_limit(LOGIN_ATTEMPTS, key, 8, 15 * 60):
        raise HTTPException(429, 'Quá nhiều lần đăng nhập; vui lòng thử lại sau.')
    with db_conn() as db:
        row = db.execute('SELECT * FROM owner WHERE username=?', (data.username,)).fetchone()
        if row:
            hashed = hash_password(data.password, row['password_salt'])
            verified = hmac.compare_digest(hashed, row['password_hash'])
        else:
            hash_password(data.password, '00' * 16)
            verified = False
        if not verified:
            raise HTTPException(401, 'Sai tài khoản hoặc mật khẩu.')
        token = secrets.token_urlsafe(48)
        csrf = secrets.token_urlsafe(32)
        db.execute('DELETE FROM sessions WHERE expires<=?', (int(time.time()),))
        db.execute(
            'INSERT INTO sessions(token_hash,username,csrf,expires) VALUES(?,?,?,?)',
            (hashlib.sha256(token.encode()).hexdigest(), data.username, csrf, int(time.time()) + SESSION_SECONDS),
        )
    response.set_cookie(COOKIE_NAME, token, httponly=True, secure=COOKIE_SECURE, samesite='lax', max_age=SESSION_SECONDS, path='/')
    return {'authenticated': True, 'username': data.username, 'csrf': csrf}


@app.post('/api/logout')
def logout(request: Request, response: Response, info=Depends(require_owner_write)):
    token = request.cookies.get(COOKIE_NAME, '')
    with db_conn() as db:
        db.execute('DELETE FROM sessions WHERE token_hash=?', (hashlib.sha256(token.encode()).hexdigest(),))
    response.delete_cookie(COOKIE_NAME, path='/')
    return {'ok': True}


@app.get('/api/content')
def public_content():
    with db_conn() as db:
        posts = [dict(row) for row in db.execute("SELECT id,title,summary,category,body,created_at,updated_at FROM posts WHERE status='published' ORDER BY id DESC LIMIT 120").fetchall()]
        interpretations = [dict(row) for row in db.execute('SELECT target_type,target_key,orientation,title,body,updated_at FROM interpretations ORDER BY id').fetchall()]
        contributions = [dict(row) for row in db.execute("SELECT id,name,target_type,target_key,orientation,body,created_at FROM contributions WHERE status='approved' ORDER BY id DESC LIMIT 200").fetchall()]
    return {'posts': posts, 'interpretations': interpretations, 'contributions': contributions}


@app.get('/api/ai/status')
def ai_status():
    cfg = get_ai_runtime_config()
    chunks = get_all_knowledge_chunks()
    return {
        'configured': cfg['configured'],
        'provider': cfg['provider'],
        'model': cfg['model'],
        'notebooklm_name': cfg['notebooklm_name'],
        'notebooklm_url': cfg['notebooklm_url'],
        'knowledge_count': len(chunks),
        'seed_sources': cfg['seed_sources'],
    }


@app.post('/api/ai/tuvi-interpret')
async def ai_tuvi_interpret(data: TuViAIPayload, request: Request):
    require_same_origin(request)
    if not rate_limit(AI_ATTEMPTS, client_identifier(request), 20, 15 * 60):
        raise HTTPException(429, 'Bạn đã gửi quá nhiều yêu cầu luận giải AI trong 15 phút. Vui lòng thử lại sau.')
    focus = data.focus if data.focus in ('tong_quan', 'su_nghiep', 'tinh_duyen', 'van_han', 'cung') else 'tong_quan'
    question = str(data.question or '').strip()[:500]
    palace_name = str(data.palace_name or '').strip()[:40]
    chart_text = format_chart_for_ai(data.chart, focus, palace_name, question)
    chunks = retrieve_tuvi_knowledge(chart_text, focus=focus, limit=5)
    cfg = get_ai_runtime_config()
    sources = [{'title': c['title'], 'source': c['source']} for c in chunks]

    if not cfg['configured']:
        return {
            'ok': True,
            'configured': False,
            'provider': cfg['provider'],
            'model': cfg['model'],
            'notebook_name': cfg['notebooklm_name'],
            'notebook_url': cfg['notebooklm_url'],
            'sources': sources,
            'interpretation': build_offline_tuvi_summary(data.chart, focus, palace_name, chunks),
        }

    kb_context = '\n\n'.join(f"[{c['title']} — {c['source']}]\n{c['content']}" for c in chunks)
    system_prompt = (
        "Bạn là chuyên gia luận giải Tử Vi Đẩu Số của Kzoro Studio, viết tiếng Việt mạch lạc, sâu sắc, khách quan và gần gũi.\n"
        "QUY TẮC BẮT BUỘC:\n"
        "1. Chỉ luận dựa trên đúng dữ liệu lá số được cung cấp (không bịa thêm sao không có trong cung).\n"
        "2. Vận dụng trực tiếp phương pháp và nguyên lý từ kho tri thức NotebookLM 'Tử vi' bên dưới (Tam hợp, Xung chiếu, Mệnh-Cục, Vòng Thái Tuế/Tràng Sinh, Tứ Hóa, cách cục).\n"
        "3. Trình bày rõ ràng bằng Markdown đơn giản với các mục `##`, gạch đầu dòng `-`, và `**in đậm**` tên sao/cung nổi bật.\n"
        "4. Luôn cân bằng giữa điểm sáng và điểm cần lưu ý, đưa lời khuyên thực tế mang tính chiêm nghiệm, tuyệt đối không phán định cực đoan hay mê tín về tai họa/bệnh tật.\n"
        + (f"\nCHỈ DẪN BỔ SUNG TỪ CHỦ WEBSITE:\n{cfg['extra_instructions']}\n" if cfg['extra_instructions'] else '')
        + f"\n--- KHO TRI THỨC TỬ VI TỪ NOTEBOOKLM ({cfg['notebooklm_name']}) ---\n{kb_context}"
    )
    text = await call_ai_provider(system_prompt, chart_text, cfg)
    return {
        'ok': True,
        'configured': True,
        'provider': cfg['provider'],
        'model': cfg['model'],
        'notebook_name': cfg['notebooklm_name'],
        'notebook_url': cfg['notebooklm_url'],
        'sources': sources,
        'interpretation': text,
    }


@app.post('/api/ai/tarot-feedback')
async def ai_tarot_feedback(data: TarotFeedbackPayload, request: Request):
    require_same_origin(request)
    if not rate_limit(AI_ATTEMPTS, client_identifier(request), 20, 15 * 60):
        raise HTTPException(429, 'Bạn đã gửi quá nhiều yêu cầu AI. Vui lòng thử lại sau.')
    user_interp = normalized_field(data.user_interpretation, 'Bài luận giải của bạn', 15, 2500)
    cfg = get_ai_runtime_config()
    if not cfg['configured']:
        raise HTTPException(400, 'Chưa cấu hình AI API Key trong Studio → AI & NotebookLM.')
    cards_desc = '\n'.join(
        f"- Vị trí {c.get('position', '')}: {c.get('name', '')} ({'Reversed / Ngược' if c.get('reversed') else 'Upright / Xuôi'})"
        for c in data.cards[:5]
    )
    system_prompt = (
        "Bạn là giảng viên Tarot Rider-Waite-Smith của Kzoro Academy. "
        "Hãy nhận xét bài tập luận trải bài của học viên bằng tiếng Việt ấm áp, xây dựng và ngắn gọn theo 3 mục:\n"
        "## 1. Điểm bạn làm tốt\n## 2. Góc nhìn & biểu tượng có thể khai thác thêm\n## 3. Gợi ý cách xâu chuỗi mạch chuyện 3 lá\n"
        "Không dùng ngôn ngữ mê tín, luôn nhấn mạnh tư duy chiêm nghiệm."
    )
    user_prompt = (
        f"Tình huống thực hành: {data.scenario}\n"
        f"Các lá bài:\n{cards_desc}\n\n"
        f"Gợi ý tham khảo của giáo trình: {data.reference_hint}\n\n"
        f"Bài luận giải của học viên:\n{user_interp}"
    )
    text = await call_ai_provider(system_prompt, user_prompt, cfg)
    return {'ok': True, 'feedback': text, 'model': cfg['model']}


# ---------- Owner Admin Endpoints ----------

@app.get('/api/admin/data')
def admin_data(info=Depends(require_owner)):
    with db_conn() as db:
        posts = [dict(row) for row in db.execute('SELECT * FROM posts ORDER BY id DESC').fetchall()]
        interpretations = [dict(row) for row in db.execute('SELECT * FROM interpretations ORDER BY id DESC').fetchall()]
        contributions = [dict(row) for row in db.execute('SELECT * FROM contributions ORDER BY id DESC').fetchall()]
    return {'posts': posts, 'interpretations': interpretations, 'contributions': contributions}


@app.get('/api/admin/ai-config')
def get_admin_ai_config(info=Depends(require_owner)):
    cfg = get_ai_runtime_config()
    with db_conn() as db:
        docs = [dict(r) for r in db.execute('SELECT id, title, source, tags, content, created_at FROM knowledge_docs ORDER BY id DESC').fetchall()]
    seed = load_seed_knowledge()
    return {
        'provider': cfg['provider'],
        'model': cfg['model'],
        'base_url': cfg['base_url'],
        'configured': cfg['configured'],
        'masked_key': mask_key(cfg['api_key']),
        'notebooklm_url': cfg['notebooklm_url'],
        'notebooklm_name': cfg['notebooklm_name'],
        'extra_instructions': cfg['extra_instructions'],
        'builtin_count': len(seed.get('chunks', [])),
        'seed_sources': seed.get('sources', []),
        'knowledge_docs': docs,
    }


@app.post('/api/admin/ai-config')
def save_admin_ai_config(data: AIConfigPayload, info=Depends(require_owner_write)):
    provider = data.provider.strip().lower()
    if provider not in ('gemini', 'openai'):
        raise HTTPException(422, 'Nhà cung cấp AI chỉ hỗ trợ gemini hoặc openai.')
    model = normalized_field(data.model, 'Tên model AI', 2, 100)
    base_url = normalized_field(data.base_url or 'https://api.openai.com/v1', 'Base URL', 8, 250)
    notebooklm_url = normalized_field(data.notebooklm_url, 'Liên kết NotebookLM', 0, 300)
    notebooklm_name = normalized_field(data.notebooklm_name or 'Tử vi', 'Tên NotebookLM', 1, 120)
    extra = normalized_field(data.extra_instructions, 'Chỉ dẫn bổ sung', 0, 2000)
    now = utc_now()
    updates = {
        'ai_provider': provider,
        'ai_model': model,
        'ai_base_url': base_url,
        'notebooklm_url': notebooklm_url,
        'notebooklm_name': notebooklm_name,
        'ai_system_extra': extra,
    }
    with db_conn() as db:
        for k, v in updates.items():
            db.execute(
                'INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at',
                (k, v, now),
            )
        if data.clear_api_key:
            db.execute("DELETE FROM settings WHERE key='ai_api_key'")
        elif data.api_key.strip():
            db.execute(
                'INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at',
                ('ai_api_key', data.api_key.strip(), now),
            )
    return {'ok': True}


@app.post('/api/admin/knowledge')
def add_knowledge_doc(data: KnowledgeDocPayload, info=Depends(require_owner_write)):
    title = normalized_field(data.title, 'Tiêu đề tri thức', 3, 160)
    source = normalized_field(data.source or 'NotebookLM Tử vi', 'Nguồn', 2, 120)
    tags = normalized_field(data.tags, 'Từ khóa', 0, 240)
    content = normalized_field(data.content, 'Nội dung tri thức', 20, 12000)
    with db_conn() as db:
        doc_id = db.insert_id(
            'INSERT INTO knowledge_docs(title,source,tags,content,created_at) VALUES(?,?,?,?,?)',
            (title, source, tags, content, utc_now()),
        )
    return {'ok': True, 'id': doc_id}


@app.delete('/api/admin/knowledge/{doc_id}')
def delete_knowledge_doc(doc_id: int, info=Depends(require_owner_write)):
    with db_conn() as db:
        cur = db.execute('DELETE FROM knowledge_docs WHERE id=?', (doc_id,))
        if cur.rowcount == 0:
            raise HTTPException(404, 'Không tìm thấy mục tri thức.')
    return {'ok': True}


@app.post('/api/admin/posts')
def create_post(data: PostPayload, info=Depends(require_owner_write)):
    title, summary, cat, body, status = parse_post(data)
    now = utc_now()
    with db_conn() as db:
        post_id = db.insert_id(
            'INSERT INTO posts(title,summary,category,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',
            (title, summary, cat, body, status, now, now),
        )
    return {'ok': True, 'id': post_id}


@app.put('/api/admin/posts/{post_id}')
def update_post(post_id: int, data: PostPayload, info=Depends(require_owner_write)):
    title, summary, cat, body, status = parse_post(data)
    with db_conn() as db:
        cur = db.execute(
            'UPDATE posts SET title=?, summary=?, category=?, body=?, status=?, updated_at=? WHERE id=?',
            (title, summary, cat, body, status, utc_now(), post_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(404, 'Không tìm thấy bài viết.')
    return {'ok': True}


@app.delete('/api/admin/posts/{post_id}')
def delete_post(post_id: int, info=Depends(require_owner_write)):
    with db_conn() as db:
        cur = db.execute('DELETE FROM posts WHERE id=?', (post_id,))
        if cur.rowcount == 0:
            raise HTTPException(404, 'Không tìm thấy bài viết.')
    return {'ok': True}


@app.post('/api/admin/interpretations')
def save_interpretation(data: InterpretationPayload, info=Depends(require_owner_write)):
    t, k, o = validated_target(data.target_type, data.target_key, data.orientation)
    title = normalized_field(data.title, 'Tiêu đề luận giải', 0, 160)
    body = normalized_field(data.body, 'Nội dung luận giải', 10, 10000)
    with db_conn() as db:
        db.execute(
            '''INSERT INTO interpretations(target_type,target_key,orientation,title,body,updated_at) VALUES(?,?,?,?,?,?)
            ON CONFLICT(target_type,target_key,orientation) DO UPDATE SET title=excluded.title,body=excluded.body,updated_at=excluded.updated_at''',
            (t, k, o, title, body, utc_now()),
        )
    return {'ok': True}


@app.delete('/api/admin/interpretations/{interpretation_id}')
def delete_interpretation(interpretation_id: int, info=Depends(require_owner_write)):
    with db_conn() as db:
        cur = db.execute('DELETE FROM interpretations WHERE id=?', (interpretation_id,))
        if cur.rowcount == 0:
            raise HTTPException(404, 'Không tìm thấy luận giải.')
    return {'ok': True}


@app.post('/api/contributions')
def contribute(data: ContributionPayload, request: Request):
    require_same_origin(request)
    if data.website:
        return {'ok': True, 'status': 'pending'}
    if not rate_limit(CONTRIBUTION_ATTEMPTS, client_identifier(request), 5, 60 * 60):
        raise HTTPException(429, 'Bạn đã gửi quá nhiều đóng góp trong thời gian ngắn.')
    t, k, o = validated_target(data.target_type, data.target_key, data.orientation)
    name = normalized_field(data.name, 'Tên hiển thị', 2, 60)
    body = normalized_field(data.body, 'Nội dung đóng góp', 20, 2400)
    with db_conn() as db:
        db.execute(
            'INSERT INTO contributions(name,target_type,target_key,orientation,body,status,created_at) VALUES(?,?,?,?,?,?,?)',
            (name, t, k, o, body, 'pending', utc_now()),
        )
    return {'ok': True, 'status': 'pending', 'message': 'Đóng góp đã được gửi và đang chờ chủ website duyệt.'}


@app.post('/api/admin/contributions/{contribution_id}/review')
def review_contribution(contribution_id: int, data: ReviewPayload, info=Depends(require_owner_write)):
    if data.status not in ('approved', 'rejected', 'pending'):
        raise HTTPException(422, 'Trạng thái duyệt không hợp lệ.')
    with db_conn() as db:
        cur = db.execute('UPDATE contributions SET status=?,reviewed_at=? WHERE id=?', (data.status, utc_now(), contribution_id))
        if cur.rowcount == 0:
            raise HTTPException(404, 'Không tìm thấy đóng góp.')
    return {'ok': True}


# Only public static asset directories are exposed. Never serve database, knowledge, or admin scripts.
app.mount('/css', StaticFiles(directory=ROOT / 'css'), name='css')
app.mount('/js', StaticFiles(directory=ROOT / 'js'), name='js')
app.mount('/assets', StaticFiles(directory=ROOT / 'assets'), name='assets')


@app.get('/')
@app.get('/index.html')
def index():
    return FileResponse(ROOT / 'index.html')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Kzoro Studio server')
    sub = parser.add_subparsers(dest='cmd')
    setup = sub.add_parser('setup-admin', help='Create or reset an owner account')
    setup.add_argument('--username', default='owner')
    run = sub.add_parser('run', help='Start the local site and API server')
    run.add_argument('--host', default='127.0.0.1')
    run.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    if args.cmd == 'setup-admin':
        try:
            setup_admin(args.username)
        except ValueError as err:
            print(f'Lỗi: {err}', file=sys.stderr)
            sys.exit(1)
    elif args.cmd == 'run':
        import uvicorn
        init_db()
        bootstrap_admin_from_env()
        uvicorn.run(app, host=args.host, port=args.port, log_level='info')
    else:
        parser.print_help()
