import re, json, pathlib

SRC = pathlib.Path(__file__).parent / 'src'
OUT = pathlib.Path(__file__).parent / 'index.html'

GROUPS = [
  ('밖에서', [('Main', '취향 온보딩'), ('Home', '홈'), ('Search', '전국 목욕탕 검색'), ('Detail', '목욕탕 상세'), ('Checklist', '바구니 체크리스트'), ('Verify', '방문 인증')]),
  ('기록 · 아카이브', [('RecordStart', '기록 시작'), ('Ticket', '입장권 발급'), ('Record', '목욕탕 기록'), ('HalfBath', '반신욕 · 집 목욕 기록'), ('Calendar', '아카이브 캘린더'), ('TicketBook', '아카이브 목록'), ('Coupon', '입장권 쿠폰')]),
  ('사람', [('Profile', '진심러 프로필'), ('Community', '목욕 매거진'), ('Article', '매거진 글'), ('YearEnd', '연말 결산')]),
  ('사장님', [('OwnerHome', '사장님 홈'), ('OwnerEdit', '가게 정보 수정'), ('OwnerCoupon', '쿠폰 설정')]),
]

templates, scripts, styles = [], [], []
for _, items in GROUPS:
    for name, _label in items:
        s = (SRC / f'{name}.dc.html').read_text()
        body = re.search(r'<x-dc>(.*)</x-dc>', s, re.S).group(1)
        helmet = re.search(r'<helmet>(.*?)</helmet>', body, re.S)
        body = re.sub(r'<helmet>.*?</helmet>', '', body, flags=re.S).strip()
        if helmet:
            for st in re.findall(r'<style>(.*?)</style>', helmet.group(1), re.S):
                for sel, rule in re.findall(r'([^{}]+)\{([^}]*)\}', st):
                    sel = sel.strip()
                    if sel == 'body':
                        continue
                    pref = ','.join(f'.s-{name} {x.strip()}' for x in sel.split(','))
                    styles.append(f'{pref}{{{rule}}}')
        body = re.sub(r'href="([A-Za-z]+)\.dc\.html"', r'href="#\1"', body)
        assert '</template>' not in body
        templates.append(f'<template id="t-{name}">{body}</template>')
        code = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', s, re.S).group(1)
        code = code.replace('class Component extends DCLogic', f'SCREENS["{name}"] = class extends DCLogic', 1)
        assert '</script' not in code
        scripts.append(code.strip())

menu = []
for g, items in GROUPS:
    menu.append(f'<div class="mg">{g}</div>')
    for name, label in items:
        menu.append(f'<a class="mi" href="#{name}">{label}</a>')

html = ((pathlib.Path(__file__).parent / 'shell.html').read_text()
        .replace('/*SCREEN_STYLES*/', '\n'.join(sorted(set(styles))))
        .replace('<!--TEMPLATES-->', '\n'.join(templates))
        .replace('<!--MENU-->', '\n'.join(menu))
        .replace('/*SCREEN_CODE*/', '\n'.join(scripts)))
OUT.write_text(html)
print(len(html), 'bytes')
