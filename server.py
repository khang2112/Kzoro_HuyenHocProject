#!/usr/bin/env python3
"""Kzoro Studio: FastAPI + SQLite backend for owner-authenticated content management.
No account/password is included in this project. Set up owner with setup-admin command.
"""
from __future__ import annotations

import argparse
import getpass
import hashlib
import hmac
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

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv('KZORO_DB_PATH', str(ROOT / 'data' / 'kzoro.sqlite3')))
COOKIE_NAME = 'kzoro_owner_session'
SESSION_SECONDS = 7 * 24 * 60 * 60
COOKIE_SECURE = os.getenv('KZORO_HTTPS', '').lower() in ('1', 'true', 'yes')
MAX_TITLE = 160
MAX_BODY = 15000

app = FastAPI(title='Kzoro Studio', docs_url=None, redoc_url=None, openapi_url=None)
LOGIN_ATTEMPTS = defaultdict(deque)
CONTRIBUTION_ATTEMPTS = defaultdict(deque)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


@contextmanager
def db_conn():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=20)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys=ON')
    conn.execute('PRAGMA journal_mode=WAL')
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with db_conn() as db:
        db.executescript('''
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
        ''')


def hash_password(password: str, salt_hex: str) -> str:
    return hashlib.scrypt(password.encode('utf-8'), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1).hex()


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
        db.execute('INSERT INTO owner(username,password_salt,password_hash,created_at) VALUES(?,?,?,?) ON CONFLICT(username) DO UPDATE SET password_salt=excluded.password_salt,password_hash=excluded.password_hash', (username, salt, hash_password(password, salt), utc_now()))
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
    # Do not trust X-Forwarded-For by default; configure trusted proxy separately in production.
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
    website: str = ''  # Honeypot: keep hidden from humans.


class ReviewPayload(BaseModel):
    status: str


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
    return {'ok': True, 'application': 'Kzoro Studio', 'backend': True}


@app.get('/api/session')
def owner_session(request: Request):
    info = get_owner_session(request)
    return {'authenticated': bool(info), 'username': info['username'] if info else None, 'csrf': info['csrf'] if info else None}


@app.post('/api/login')
def login(data: LoginPayload, request: Request, response: Response):
    require_same_origin(request)
    key = client_identifier(request)
    if not rate_limit(LOGIN_ATTEMPTS, key, 8, 15*60):
        raise HTTPException(429, 'Quá nhiều lần đăng nhập; vui lòng thử lại sau.')
    with db_conn() as db:
        row = db.execute('SELECT * FROM owner WHERE username=?', (data.username,)).fetchone()
        if row:
            hashed = hash_password(data.password, row['password_salt'])
            verified = hmac.compare_digest(hashed, row['password_hash'])
        else:
            # Equal-cost fallback to reduce username enumeration signals.
            hash_password(data.password, '00'*16)
            verified = False
        if not verified:
            raise HTTPException(401, 'Sai tài khoản hoặc mật khẩu.')
        token = secrets.token_urlsafe(48)
        csrf = secrets.token_urlsafe(32)
        db.execute('DELETE FROM sessions WHERE expires<=?', (int(time.time()),))
        db.execute('INSERT INTO sessions(token_hash,username,csrf,expires) VALUES(?,?,?,?)', (hashlib.sha256(token.encode()).hexdigest(), data.username, csrf, int(time.time())+SESSION_SECONDS))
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
        posts = [dict(row) for row in db.execute('SELECT id,title,summary,category,body,created_at,updated_at FROM posts WHERE status="published" ORDER BY id DESC LIMIT 120')]
        interpretations = [dict(row) for row in db.execute('SELECT target_type,target_key,orientation,title,body,updated_at FROM interpretations ORDER BY id')]
        contributions = [dict(row) for row in db.execute('SELECT id,name,target_type,target_key,orientation,body,created_at FROM contributions WHERE status="approved" ORDER BY id DESC LIMIT 200')]
    return {'posts': posts, 'interpretations': interpretations, 'contributions': contributions}


@app.get('/api/admin/data')
def admin_data(info=Depends(require_owner)):
    with db_conn() as db:
        posts = [dict(row) for row in db.execute('SELECT * FROM posts ORDER BY id DESC')]
        interpretations = [dict(row) for row in db.execute('SELECT * FROM interpretations ORDER BY id DESC')]
        contributions = [dict(row) for row in db.execute('SELECT * FROM contributions ORDER BY id DESC')]
    return {'posts': posts, 'interpretations': interpretations, 'contributions': contributions}


@app.post('/api/admin/posts')
def create_post(data: PostPayload, info=Depends(require_owner_write)):
    title, summary, cat, body, status = parse_post(data)
    now = utc_now()
    with db_conn() as db:
        cursor = db.execute('INSERT INTO posts(title,summary,category,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)', (title,summary,cat,body,status,now,now))
        post_id = cursor.lastrowid
    return {'ok': True, 'id': post_id}


@app.put('/api/admin/posts/{post_id}')
def update_post(post_id: int, data: PostPayload, info=Depends(require_owner_write)):
    title, summary, cat, body, status = parse_post(data)
    with db_conn() as db:
        cur = db.execute('UPDATE posts SET title=?, summary=?, category=?, body=?, status=?, updated_at=? WHERE id=?', (title,summary,cat,body,status,utc_now(),post_id))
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
    t,k,o=validated_target(data.target_type,data.target_key,data.orientation)
    title=normalized_field(data.title,'Tiêu đề luận giải',0,160)
    body=normalized_field(data.body,'Nội dung luận giải',10,10000)
    with db_conn() as db:
        db.execute('''INSERT INTO interpretations(target_type,target_key,orientation,title,body,updated_at) VALUES(?,?,?,?,?,?)
        ON CONFLICT(target_type,target_key,orientation) DO UPDATE SET title=excluded.title,body=excluded.body,updated_at=excluded.updated_at''',(t,k,o,title,body,utc_now()))
    return {'ok': True}


@app.delete('/api/admin/interpretations/{interpretation_id}')
def delete_interpretation(interpretation_id: int, info=Depends(require_owner_write)):
    with db_conn() as db:
        cur=db.execute('DELETE FROM interpretations WHERE id=?',(interpretation_id,))
        if cur.rowcount==0:
            raise HTTPException(404,'Không tìm thấy luận giải.')
    return {'ok':True}


@app.post('/api/contributions')
def contribute(data: ContributionPayload, request: Request):
    require_same_origin(request)
    if data.website:
        return {'ok':True,'status':'pending'}  # Avoid giving bot a useful signal.
    if not rate_limit(CONTRIBUTION_ATTEMPTS,client_identifier(request),5,60*60):
        raise HTTPException(429, 'Bạn đã gửi quá nhiều đóng góp trong thời gian ngắn.')
    t,k,o=validated_target(data.target_type,data.target_key,data.orientation)
    name=normalized_field(data.name,'Tên hiển thị',2,60)
    body=normalized_field(data.body,'Nội dung đóng góp',20,2400)
    with db_conn() as db:
        db.execute('INSERT INTO contributions(name,target_type,target_key,orientation,body,status,created_at) VALUES(?,?,?,?,?,?,?)',(name,t,k,o,body,'pending',utc_now()))
    return {'ok':True,'status':'pending','message':'Đóng góp đã được gửi và đang chờ chủ website duyệt.'}


@app.post('/api/admin/contributions/{contribution_id}/review')
def review_contribution(contribution_id: int,data: ReviewPayload,info=Depends(require_owner_write)):
    if data.status not in ('approved','rejected','pending'):
        raise HTTPException(422,'Trạng thái duyệt không hợp lệ.')
    with db_conn() as db:
        cur=db.execute('UPDATE contributions SET status=?,reviewed_at=? WHERE id=?',(data.status,utc_now(),contribution_id))
        if cur.rowcount==0:
            raise HTTPException(404,'Không tìm thấy đóng góp.')
    return {'ok':True}


# Only public static asset directories are exposed. Never serve database or admin scripts.
app.mount('/css', StaticFiles(directory=ROOT/'css'), name='css')
app.mount('/js', StaticFiles(directory=ROOT/'js'), name='js')
app.mount('/assets', StaticFiles(directory=ROOT/'assets'), name='assets')


@app.get('/')
@app.get('/index.html')
def index():
    return FileResponse(ROOT/'index.html')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description='Kzoro Studio server')
    sub=parser.add_subparsers(dest='cmd')
    setup=sub.add_parser('setup-admin',help='Create or reset an owner account')
    setup.add_argument('--username',default='owner')
    run=sub.add_parser('run',help='Start the local site and API server')
    run.add_argument('--host',default='127.0.0.1')
    run.add_argument('--port',type=int,default=8000)
    args=parser.parse_args()
    if args.cmd=='setup-admin':
        try:
            setup_admin(args.username)
        except ValueError as err:
            print(f'Lỗi: {err}',file=sys.stderr)
            sys.exit(1)
    elif args.cmd=='run':
        import uvicorn
        init_db()
        uvicorn.run(app,host=args.host,port=args.port,log_level='info')
    else:
        parser.print_help()
