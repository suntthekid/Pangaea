#!/usr/bin/env python3
"""ดึงประกาศเช่าคอนโดตาม areas.json แล้วรวมเข้ากับ site/listings.json

เก็บเฉพาะข้อเท็จจริงของห้อง (ราคา ขนาด ชั้น ห้องนอน สถานี วันที่) และลิงก์กลับต้นทาง
ไม่เก็บรูป ข้อความประกาศ หรือข้อมูลผู้ลงประกาศ ใช้เฉพาะ Python standard library
"""
import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = "https://www.livinginsider.com/"
BANGKOK = timezone(timedelta(hours=7))
STUDIO = 20  # LivingInsider ใช้ค่า 20 แทนห้องสตูดิโอ
RENT = 4
MAX_PRICE = 1_000_000  # เกินนี้ถือว่ากรอกราคาผิด (มักเป็นราคาขาย)


class SourceChanged(Exception):
    """หน้าเว็บไม่มีข้อมูลในรูปแบบที่คาดไว้"""


def fetch(url, tries=3):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; personal-condo-finder/1.0)", "Accept-Language": "th"})
    for n in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            # 4xx คือเว็บไม่ให้เข้า ให้หยุด ไม่ลองเลี่ยง (ยกเว้น 429 ที่ขอให้ช้าลง)
            if e.code < 500 and e.code != 429:
                raise
            err = e
        except OSError as e:
            err = e
        if n < tries - 1:
            time.sleep(10 * (n + 1))
    raise err


def parse_page(html):
    """คืนรายการประกาศดิบจากข้อมูล Next.js ที่ฝังในหน้า"""
    stream = []
    for m in re.finditer(r"self\.__next_f\.push\((\[.*?\])\)</script>", html, re.S):
        chunk = json.loads(m.group(1))
        if len(chunk) > 1 and isinstance(chunk[1], str):
            stream.append(chunk[1])
    text = "".join(stream)
    key = '"initialData":'
    at = text.find(key)
    if at < 0:
        raise SourceChanged("ไม่พบ initialData ในหน้า")
    data, _ = json.JSONDecoder().raw_decode(text, at + len(key))
    return data["items"]


def number(v):
    return v if isinstance(v, (int, float)) and v > 0 else None


def stations_of(item):
    """สถานีใกล้ห้องพร้อมระยะ (กม.) จากทั้งช่อง nearby และสถานีของหน้าที่ค้น"""
    found = {n["name"]: n["distance"] for n in item["property"].get("nearby") or [] if n["category"] == "transit"}
    extras = item.get("extras") or {}
    if extras.get("near_station_name") and extras.get("station_distance_km") is not None:
        found.setdefault(extras["near_station_name"], extras["station_distance_km"])
    return found


def set_commute(room, stations, config):
    """เลือกสถานีที่ไป ม.เกษตร เร็วสุดจากสถานีใกล้ห้อง ถ้าดีกว่าที่มีอยู่"""
    for name, km in stations.items():
        base = config["minutes_to_ku"].get(name)
        minutes = None if base is None else round(base + km * config["walk_minutes_per_km"])
        better = minutes is not None and (room["ku_min"] is None or minutes < room["ku_min"])
        if better or room["station"] is None:
            room.update(station=name, km=km, ku_min=minutes)


def normalize(item):
    """แปลงประกาศดิบเป็นข้อมูลที่หน้าเว็บใช้ คืน None ถ้าไม่ใช่ประกาศเช่าที่มีราคา"""
    p = item["property"]
    pricing = p["commerce"]["pricing"]
    # ประกาศ "ขายและเช่า" ราคา current เป็นราคาขาย ราคาเช่าอยู่ในช่อง rent
    is_rent = p["listing"]["post_type"] == RENT
    price = number(pricing["current"] if is_rent else pricing["rent"])
    if not price or price > MAX_PRICE:
        return None
    full = number(pricing["full"]) if is_rent else None
    specs = p["specs"]
    beds = (specs.get("room") or {}).get("value")
    times = p["activity"]["timeline"]
    return {
        "id": p["id"],
        "url": f"{BASE}detail/{p['content']['slug']}-{p['id']}",
        "project": (item.get("project") or {}).get("name") or "ไม่ระบุโครงการ",
        "price": price,
        "was": full if full and full > price else None,
        "sqm": number(specs.get("useful_space")),
        "beds": 0 if beds == STUDIO else beds,
        "baths": number(specs.get("bathroom")),
        "floor": str(specs.get("floor") or "") or None,
        "station": None,
        "km": None,
        "ku_min": None,
        "created": (times["created_date"] or "")[:10],
        "updated": (times["last_update_date"] or times["created_date"] or "")[:10],
        "areas": [],
    }


def areas_from_text(item, areas):
    text = " ".join([item["property"]["content"]["title"], (item.get("project") or {}).get("name") or ""]).lower()
    return [a["id"] for a in areas if any(k in text for k in a.get("keywords", []))]


def collect(config, get, pause=0.0, log=print):
    """อ่านหน้าแรกของแต่ละแหล่ง (48 ประกาศล่าสุด) หน้าถัดไปเว็บกันบอตไว้ จึงไม่ดึง"""
    listings, failures = {}, []
    for area in config["areas"]:
        for source in area["sources"]:
            try:
                items = parse_page(get(BASE + source))
            except (OSError, SourceChanged, ValueError, KeyError) as e:
                failures.append(source)
                log(f"ข้าม {source}: {type(e).__name__} {e}")
                continue
            for raw in items:
                room = normalize(raw)
                if not room or room["price"] < config["min_price"]:
                    continue
                room = listings.setdefault(room["id"], room)
                set_commute(room, stations_of(raw), config)
                for a in [area["id"], *areas_from_text(raw, config["areas"])]:
                    if a not in room["areas"]:
                        room["areas"].append(a)
            log(f"{source}: {len(items)} ประกาศ")
            time.sleep(pause)
    return list(listings.values()), failures


def merge(old, new, today, keep_days):
    """รวมกับรอบก่อน เก็บห้องที่ไม่เจอซ้ำไว้ไม่เกิน keep_days วันนับจากวันที่เจอล่าสุด"""
    cutoff = (date.fromisoformat(today) - timedelta(days=keep_days)).isoformat()
    rooms = {r["id"]: r for r in old if r["seen"] >= cutoff}
    for r in new:
        rooms[r["id"]] = {**r, "seen": today}
    return sorted(rooms.values(), key=lambda r: (r["updated"], r["id"]), reverse=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=HERE / "site" / "listings.json")
    ap.add_argument("--pause", type=float, default=2.0, help="วินาทีที่พักระหว่างหน้า")
    args = ap.parse_args()

    config = json.loads((HERE / "areas.json").read_text("utf-8"))
    now = datetime.now(BANGKOK)
    fresh, failures = collect(config, fetch, args.pause)
    sources = sum(len(a["sources"]) for a in config["areas"])
    if len(failures) > sources / 2:
        sys.exit(f"ไม่เขียนไฟล์: ดึงไม่สำเร็จ {len(failures)} จาก {sources} แหล่ง")
    old = json.loads(args.out.read_text("utf-8"))["rooms"] if args.out.exists() else []
    rooms = merge(old, fresh, now.date().isoformat(), config["keep_days"])

    out = {
        "fetched_at": now.isoformat(timespec="minutes"),
        "min_price": config["min_price"],
        "minutes_to_ku": config["minutes_to_ku"],
        "failed_sources": failures,
        "areas": [{"id": a["id"], "name": a["name"]} for a in config["areas"]],
        "rooms": rooms,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rooms)
    head = json.dumps({k: v for k, v in out.items() if k != "rooms"}, ensure_ascii=False)
    args.out.write_text(f'{head[:-1]}, "rooms": [\n{body}\n]}}\n', "utf-8")
    print(f"เขียน {args.out}: {len(rooms)} ประกาศ (รอบนี้เจอ {len(fresh)})")
    for a in config["areas"]:
        print(f"  {a['name']}: {sum(a['id'] in r['areas'] for r in rooms)}")
    if failures:
        print(f"แหล่งที่ดึงไม่ครบ: {', '.join(failures)}")


if __name__ == "__main__":
    main()
