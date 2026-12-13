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


def test_ai_status_and_offline_tuvi_interpret(client, monkeypatch):
    monkeypatch.delenv('GEMINI_API_KEY', raising=False)
    monkeypatch.delenv('OPENAI_API_KEY', raising=False)
    monkeypatch.delenv('AI_API_KEY', raising=False)
    assert client.get('/knowledge/tuvi_notebooklm.json').status_code == 404
    status = client.get('/api/ai/status').json()
    assert status['configured'] is False
    assert status['knowledge_count'] >= 10
    sample_chart = {
        'personName': 'Kiểm thử',
        'gender': 'female',
        'day': 12, 'month': 5, 'year': 1979, 'isLeap': False,
        'yearName': 'Kỷ Mùi', 'hourChi': 'Dần',
        'menhChi': 'Thìn', 'menhElement': 'Thổ',
        'thanChi': 'Ngọ', 'thanCu': 'Quan Lộc',
        'napAmElement': 'Hỏa', 'cucName': 'Mộc Tam Cục',
        'relation': 'Cục sinh Mệnh', 'viewYear': 2026, 'age': 48,
        'majorSummary': '43–52 tuổi tại cung Tài Bạch',
        'minorSummary': 'Cung Quan Lộc (Ngọ)',
        'palaces': [
            {'name': 'Mệnh', 'chi': 'Thìn', 'element': 'Thổ', 'isMenh': True, 'isThan': False, 'isMinor': False, 'decadeRange': '3–12', 'mainStars': ['Thiên Cơ (Miếu)'], 'hoaStars': ['Hóa Khoa'], 'voidStars': [], 'auxStars': ['Tả Phụ'], 'yearStars': []},
            {'name': 'Quan Lộc', 'chi': 'Ngọ', 'element': 'Hỏa', 'isMenh': False, 'isThan': True, 'isMinor': True, 'decadeRange': '23–32', 'mainStars': ['Thái Dương (Vượng)'], 'hoaStars': [], 'voidStars': [], 'auxStars': [], 'yearStars': ['Lưu Thái Tuế']}
        ]
    }
    res = client.post('/api/ai/tuvi-interpret', json={'chart': sample_chart, 'focus': 'tong_quan', 'palace_name': 'Mệnh', 'question': ''})
    assert res.status_code == 200, res.text
    body = res.json()
    assert body['ok'] is True
    assert body['configured'] is False
    assert len(body['sources']) >= 3
    assert 'Kỷ Mùi' in body['interpretation']


def test_admin_ai_config_and_knowledge_crud(client):
    assert client.get('/api/admin/ai-config').status_code == 401
    csrf = login(client)
    save_res = client.post('/api/admin/ai-config', json={
        'provider': 'gemini',
        'model': 'gemini-3.5-flash-lite',
        'base_url': 'https://api.openai.com/v1',
        'api_key': 'AIzaSyTestSecretKey123456',
        'clear_api_key': False,
        'notebooklm_name': 'Tử vi',
        'notebooklm_url': 'https://notebook.google.com/notebook/b096bb6b-315e-4638-9bed-f955ff76239e',
        'extra_instructions': 'Luận theo học phái Thiên Lương.'
    }, headers=csrf)
    assert save_res.status_code == 200, save_res.text
    cfg = client.get('/api/admin/ai-config').json()
    assert cfg['configured'] is True
    assert 'AIzaSyTestSecretKey123456' not in str(cfg)
    assert cfg['masked_key'].startswith('AIza')
    kb_res = client.post('/api/admin/knowledge', json={
        'title': 'Ghi chú Phá Quân thủ Mệnh',
        'source': 'NotebookLM Tử vi',
        'tags': 'phá quân, mệnh',
        'content': 'Phá Quân là sao tiên phong cải cách, hợp môi trường đổi mới nhưng cần cát tinh chế hóa.'
    }, headers=csrf)
    assert kb_res.status_code == 200, kb_res.text
    doc_id = kb_res.json()['id']
    assert len(client.get('/api/admin/ai-config').json()['knowledge_docs']) == 1
    assert client.delete(f'/api/admin/knowledge/{doc_id}', headers=csrf).status_code == 200
    assert len(client.get('/api/admin/ai-config').json()['knowledge_docs']) == 0


def test_bootstrap_admin_from_env(tmp_path, monkeypatch):
    monkeypatch.setattr(server, 'DB_PATH', tmp_path / 'render_boot.sqlite3')
    monkeypatch.setenv('KZORO_ADMIN_PASSWORD', 'render-super-secret-2026!')
    monkeypatch.setenv('KZORO_ADMIN_USER', 'owner')
    server.LOGIN_ATTEMPTS.clear()
    server.init_db()
    server.bootstrap_admin_from_env()
    with TestClient(server.app) as c:
        res = c.post('/api/login', json={'username': 'owner', 'password': 'render-super-secret-2026!'})
        assert res.status_code == 200, res.text
        assert res.json()['authenticated'] is True
