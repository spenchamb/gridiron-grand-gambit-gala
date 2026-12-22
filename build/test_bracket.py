"""Self-check for build_bracket: python3 build/test_bracket.py"""
import importlib.util
import os

spec = importlib.util.spec_from_file_location(
    "su", os.path.join(os.path.dirname(os.path.abspath(__file__)), "sleeper-update.py"))
su = importlib.util.module_from_spec(spec)
spec.loader.exec_module(su)

RAW = [
    {"r": 1, "m": 1, "t1": 1, "t2": 2},
    {"r": 2, "m": 2, "t1": 3, "t2": None, "t2_from": {"w": 1}},
    {"r": 2, "m": 3, "p": 5, "t1": None, "t2": None, "t1_from": {"l": 1}, "t2_from": {"l": 9}},
]
NAMES = {1: "A", 2: "B", 3: "C"}
SD = {"season": "2026", "playoff_start": 15, "league": {"settings": {}},
      "matchups": {15: [{"roster_id": 1, "points": 90.0}, {"roster_id": 2, "points": 100.0}],
                   16: [{"roster_id": 3, "points": 0.0}, {"roster_id": 2, "points": 0.0}]}}

m1, m2, m3 = su.build_bracket(RAW, NAMES, SD)
assert (m1["winner"], m1["loser"], m1["official"]) == ("B", "A", False)
assert (m2["t1"], m2["t2"], m2["winner"], m2["pts1"]) == ("C", "B", None, None)
assert (m3["t1"], m3["t2"]) == ("A", None)
# toilet bowl: the low score goes through
assert su.build_bracket(RAW, NAMES, SD, low_advances=True)[1]["t2"] == "A"
# Sleeper's own result always wins over the scores
o = su.build_bracket([{**RAW[0], "w": 1, "l": 2}], NAMES, SD)[0]
assert (o["winner"], o["official"]) == ("A", True)
# a week still being played decides nothing
su.OPEN_WEEK = ("2026", 15)
assert su.build_bracket(RAW, NAMES, SD)[0]["winner"] is None
print("ok")
