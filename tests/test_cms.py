"""Automated security and content workflow tests for Kzoro Studio.
Run: python -m pytest -q tests/test_cms.py
"""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from fastapi.testclient import TestClient
import pytest


@pytest.fixture()
def client(tmp_path,monkeypatch):
    monkeypatch.setattr(server,'DB_PATH',tmp_path/'kzoro.sqlite3')
    server.LOGIN_ATTEMPTS.clear()
    server.CONTRIBUTION_ATTEMPTS.clear()
    server.init_db()
    salt='a1'*16
    with server.db_conn() as db:
        db.execute('INSERT INTO owner VALUES(?,?,?,?)',('owner',salt,server.hash_password('only-for-tests-password!',salt),server.utc_now()))
    with TestClient(server.app) as client:
        yield client


def login(client):
    res=client.post('/api/login',json={'username':'owner','password':'only-for-tests-password!'})
    assert res.status_code==200,res.text
    return {'x-kzoro-csrf':res.json()['csrf']}


def test_health_and_static_isolation(client):
    assert client.get('/').status_code==200
    assert client.get('/api/health').json()['backend'] is True
    assert client.get('/data/kzoro.sqlite3').status_code==404
    assert client.get('/server.py').status_code==404
    assert client.get('/api/session').json()['authenticated'] is False


def test_owner_create_publish_update_delete_and_csrf(client):
    payload={'title':'Hướng dẫn học Tử Vi','summary':'Một bài viết kiểm thử','category':'tuvi','body':'Đây là nội dung bài viết đủ dài để lưu lại.','status':'draft'}
    assert client.post('/api/admin/posts',json=payload).status_code==401
    assert client.post('/api/login',json={'username':'owner','password':'wrong'}).status_code==401
    csrf=login(client)
    assert client.post('/api/admin/posts',json=payload).status_code==403
    created=client.post('/api/admin/posts',json=payload,headers=csrf)
    assert created.status_code==200,created.text
    post_id=created.json()['id']
    assert client.get('/api/content').json()['posts']==[]
    payload['status']='published'
    updated=client.put(f'/api/admin/posts/{post_id}',json=payload,headers=csrf)
    assert updated.status_code==200
    assert len(client.get('/api/content').json()['posts'])==1
    assert client.get('/api/admin/data').json()['posts'][0]['id']==post_id
    assert client.delete(f'/api/admin/posts/{post_id}',headers=csrf).status_code==200
    assert client.get('/api/content').json()['posts']==[]
    assert client.post('/api/logout',headers=csrf).status_code==200
    assert client.get('/api/session').json()['authenticated'] is False


def test_edit_tarot_tuvi_and_moderate_contributions(client):
    csrf=login(client)
    interp={'target_type':'tarot','target_key':'M0','orientation':'upright','title':'The Fool góc nhìn Kzoro','body':'Đây là lời luận giải riêng do chủ website biên soạn.'}
    assert client.post('/api/admin/interpretations',json=interp,headers=csrf).status_code==200
    interp['body']='Luận giải đã được thay đổi và cập nhật theo ý chủ web.'
    assert client.post('/api/admin/interpretations',json=interp,headers=csrf).status_code==200
    assert client.get('/api/content').json()['interpretations'][0]['body']==interp['body']
    override={'target_type':'pair','target_key':'Mệnh|Tử Vi','orientation':'general','title':'Tổ hợp','body':'Luận giải của tổ hợp Mệnh và Tử Vi.'}
    assert client.post('/api/admin/interpretations',json=override,headers=csrf).status_code==200
    contribution={'name':'Bạn đọc A','target_type':'tarot','target_key':'M0','orientation':'upright','body':'Đây là góc nhìn được người dùng đóng góp, cần duyệt trước khi hiển thị.','website':''}
    res=client.post('/api/contributions',json=contribution)
    assert res.status_code==200
    assert res.json()['status']=='pending'
    assert client.get('/api/content').json()['contributions']==[]
    contribution_id=client.get('/api/admin/data').json()['contributions'][0]['id']
    assert client.post(f'/api/admin/contributions/{contribution_id}/review',json={'status':'approved'}).status_code==403
    assert client.post(f'/api/admin/contributions/{contribution_id}/review',json={'status':'approved'},headers=csrf).status_code==200
    assert len(client.get('/api/content').json()['contributions'])==1
    # Invalid orientation must not be allowed for a palace.
    assert client.post('/api/admin/interpretations',json={'target_type':'palace','target_key':'Mệnh','orientation':'upright','body':'Ý nghĩa cung Mệnh theo chủ web'},headers=csrf).status_code==422


def test_same_origin_check(client):
    csrf=login(client)
    payload={'title':'Bài thử nghiệm','summary':'','category':'tuvi','body':'Một nội dung đủ dài để ghi lại.','status':'published'}
    assert client.post('/api/admin/posts',json=payload,headers={**csrf,'Origin':'https://attacker.example'}).status_code==403
