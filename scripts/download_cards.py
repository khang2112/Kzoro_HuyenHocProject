#!/usr/bin/env python3
"""Download high-resolution Rider–Waite–Smith scans for OFFLINE use.
Usage: python scripts/download_cards.py          # 56 Minor Arcana only
       python scripts/download_cards.py --all    # all 78 cards (preserves local .webp majors)

The project is already usable without downloading these assets when online. This script
is an optional one-time convenience on a user's Internet-connected computer.
"""
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError
import argparse
import time

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "assets" / "cards"
BASE = "https://raw.githubusercontent.com/mixvlad/TarotCards/main/tarot/rider-waite/full/"
MAJOR = ['00_Fool', '01_Magician', '02_High_Priestess', '03_Empress', '04_Emperor',
         '05_Hierophant', '06_Lovers', '07_Chariot', '08_Strength', '09_Hermit',
         '10_Wheel_of_Fortune', '11_Justice', '12_Hanged_Man', '13_Death',
         '14_Temperance', '15_Devil', '16_Tower', '17_Star', '18_Moon', '19_Sun',
         '20_Judgement', '21_World']
MINOR = [f'{suit}{n:02d}' for suit in ('Wands', 'Cups', 'Swords', 'Pents') for n in range(1, 15)]

def download(card):
    target = TARGET / f"{card}.jpg"
    if target.exists() and target.stat().st_size > 1000:
        return 'exists'
    request = Request(BASE + f'{card}.jpg', headers={'User-Agent': 'Kzoro-Tarot-Learning/1.0'})
    last_error = None
    for attempt in range(3):
        try:
            with urlopen(request, timeout=20) as response:
                data = response.read()
            if len(data) < 1500 or not data.startswith(b'\xff\xd8'):
                raise ValueError('File không phải JPEG hợp lệ')
            target.write_bytes(data)
            return 'downloaded'
        except (URLError, TimeoutError, ValueError) as err:
            last_error = err
            if attempt < 2:
                time.sleep(1)
    raise RuntimeError(f'{card}: {last_error}')

def main():
    parser = argparse.ArgumentParser(description='Download RWS 1909 card scans for Kzoro')
    parser.add_argument('--all', action='store_true', help='Fetch the complete 78 card high-resolution JPEG set')
    args = parser.parse_args()
    TARGET.mkdir(parents=True, exist_ok=True)
    cards = (MAJOR if args.all else []) + MINOR
    saved = 0
    failures = []
    for i, card in enumerate(cards, 1):
        try:
            result = download(card)
            if result == 'downloaded': saved += 1
            print(f'{i:02d}/{len(cards)} {card}: {result}')
        except Exception as e:
            failures.append(str(e))
            print(f'{i:02d}/{len(cards)} ERROR: {e}')
    print(f'Đã tải mới {saved}/{len(cards)} ảnh. Tổng lỗi: {len(failures)}')
    if failures:
        print('\n'.join(failures))
        raise SystemExit(1)

if __name__ == '__main__': main()
