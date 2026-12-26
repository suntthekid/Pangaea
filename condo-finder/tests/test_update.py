import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import update


def raw(id=1, current=15000, full=0, rent=None, post_type=4, beds=1, title="ห้องสวย"):
    return {
        "property": {
            "id": id,
            "listing": {"post_type": post_type},
            "content": {"title": title, "slug": "condo-x"},
            "commerce": {"pricing": {"full": full, "rent": rent, "current": current}},
            "specs": {"room": {"value": beds}, "bathroom": 1, "floor": "11-20", "useful_space": 30.5},
            "nearby": [{"name": "ห้าง", "category": "mall", "distance": 0.1}, {"name": "BTS รัชโยธิน", "category": "transit", "distance": 0.4}],
            "activity": {"timeline": {"created_date": "2026-12-01T00:00:00Z", "last_update_date": "2026-12-20T00:00:00Z"}},
        },
        "project": {"name": "โครงการ ก"},
        "extras": {},
    }


def page(items):
    text = 'aa:["$",{"initialData":' + json.dumps({"items": items, "meta": {}}, ensure_ascii=False) + ',"x":1}]'
    # แบ่งเป็นสองก้อนเหมือนที่ Next.js สตรีมจริง
    return "".join(f"<script>self.__next_f.push({json.dumps([1, t])})</script>" for t in (text[:40], text[40:]))


def config(*areas):
    return {"min_price": 12000, "walk_minutes_per_km": 15, "minutes_to_ku": {"BTS รัชโยธิน": 20, "BTS เสนานิคม": 18}, "areas": list(areas)}


class Normalize(unittest.TestCase):
    def test_fields(self):
        r = update.normalize(raw(id=9, current=18000, full=20000))
        self.assertEqual((r["price"], r["was"], r["sqm"], r["updated"]), (18000, 20000, 30.5, "2026-12-20"))
        self.assertEqual(r["url"], "https://www.livinginsider.com/detail/condo-x-9")

    def test_studio_and_missing_price(self):
        self.assertEqual(update.normalize(raw(beds=20))["beds"], 0)
        self.assertIsNone(update.normalize(raw(current=0)))

    def test_sale_and_rent_uses_rent_price(self):
        self.assertEqual(update.normalize(raw(post_type=7, current=4_500_000, rent=16000))["price"], 16000)
        self.assertIsNone(update.normalize(raw(post_type=7, current=4_500_000)))


class Collect(unittest.TestCase):
    def test_price_floor_dedupe_and_keywords(self):
        a = {"id": "a", "name": "ก", "sources": ["s1"]}
        b = {"id": "b", "name": "ข", "sources": ["s2"], "keywords": ["งามวงศ์วาน"]}
        pages = {"s1": page([raw(1, 12000), raw(2, 11999), raw(3, title="ใกล้งามวงศ์วาน")]), "s2": page([raw(1, 12000)])}
        rooms, failures = update.collect(config(a, b), lambda u: pages[u.split("/")[-1]], log=lambda *_: None)
        self.assertEqual({r["id"]: r["areas"] for r in rooms}, {1: ["a", "b"], 3: ["a", "b"]})
        self.assertEqual(failures, [])

    def test_failure_is_reported_and_others_continue(self):
        pages = {"bad": "", "ok": page([raw(1)])}
        rooms, failures = update.collect(config({"id": "a", "name": "ก", "sources": ["bad", "ok"]}), lambda u: pages[u.split("/")[-1]], log=lambda *_: None)
        self.assertEqual((len(rooms), failures), (1, ["bad"]))

    def test_commute_uses_fastest_station_across_sources(self):
        far, near = raw(1), raw(1)
        near["extras"] = {"near_station_name": "BTS เสนานิคม", "station_distance_km": 0.2}
        pages = {"s1": page([far]), "s2": page([near])}
        rooms, _ = update.collect(config({"id": "a", "name": "ก", "sources": ["s1", "s2"]}), lambda u: pages[u.split("/")[-1]], log=lambda *_: None)
        self.assertEqual((rooms[0]["station"], rooms[0]["ku_min"]), ("BTS เสนานิคม", 21))

    def test_unknown_station_has_no_commute(self):
        room = update.normalize(raw())
        update.set_commute(room, {"MRT ไกล": 0.3}, config())
        self.assertEqual((room["station"], room["ku_min"]), ("MRT ไกล", None))


class Merge(unittest.TestCase):
    def test_keeps_recent_drops_expired_and_refreshes_price(self):
        def room(id, price, seen=None):
            return {"id": id, "price": price, "updated": "2026-12-01", **({"seen": seen} if seen else {})}
        old = [room(1, 15000, "2026-12-20"), room(2, 15000, "2026-12-18"), room(3, 15000, "2026-12-25")]
        got = {r["id"]: (r["price"], r["seen"]) for r in update.merge(old, [room(3, 14000)], "2026-12-26", 7)}
        self.assertEqual(got, {1: (15000, "2026-12-20"), 3: (14000, "2026-12-26")})


if __name__ == "__main__":
    unittest.main()
