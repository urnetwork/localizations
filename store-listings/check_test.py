"""Checks the store listing drafts: locale sets, store length limits and the
owner's copy rules for store text.

Run: python3 -m pytest store-listings/check_test.py  (or python3 store-listings/check_test.py)
"""
import os
import re
import unicodedata
import unittest

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))

# play.yaml `listings`, in the two groups its marker comments open.
# New listings: Play has no listing in these languages yet; a release creates
# them from the draft.
PLAY_NEW = {"cs-CZ", "el-GR", "es-US", "fa", "iw-IL", "nl-NL", "ru-RU", "sv-SE",
            "sw", "uk", "zh-HK", "zh-TW"}
# Live text replacements: Play shows the old text in these languages.
PLAY_LIVE = {"fr-FR", "hi-IN", "id", "it-IT", "ja-JP", "ko-KR", "pl-PL", "pt-BR",
             "pt-PT", "th", "tr-TR", "vi"}
PLAY_NEW_MARKER = "  # -- new listings"
PLAY_LIVE_MARKER = "  # -- live text replacements"

ASC_LOCALES = {"ar-SA", "cs", "de-DE", "el", "es-ES", "es-MX", "fr-FR", "he", "hi",
               "id", "it", "ja", "ko", "nl-NL", "pl", "pt-BR", "pt-PT", "ru", "sv",
               "th", "uk", "vi", "zh-Hans", "zh-Hant"}

PLAY_FIELDS = {"title", "shortDescription", "fullDescription"}
PLAY_LIMITS = {"title": 30, "shortDescription": 80, "fullDescription": 4000}

# Kept untranslated: every one is in the source, so every listing has it.
PLAY_KEEP = ("URnetwork", "UR Pro", "SN25", "Bittensor", "Cure53", "VpnService",
             "WireGuard", "OpenVPN", "SOCKS", "GitHub",
             "https://ur.io/audit", "https://ur.io/terms", "https://ur.io/privacy")
# The wallet line is about Bittensor and SN25 stake, not a Solana wallet or
# USDC; VpnService is spelled as Android spells it.
PLAY_GONE = ("Solana", "USDC", "VPNService")

# Owner copy rules for store text, as patterns matched against the
# NFC-normalized, case-folded text. Each list covers every language in
# play.yaml (and its source); add the words of any language added there.
BANNED = {
    # Never a word meaning anonymous or anonymity (anonymize included).
    "anonymous/anonymity": [
        r"anonym", r"anonim", r"anónim", r"anônim", r"anoniem", r"incognit", r"incógnit",
        r"naamloos", r"namnlös", r"bezejmenn", r"isimsiz", r"\badsız", r"kimliği gizli",
        r"tanpa nama", r"ẩn danh", r"nặc danh", r"giấu tên",
        r"bila jina", r"bila kujulikana", r"kutojulikana", r"kutokujulikana",
        r"fich\w* utambulisho",
        r"αν[ωώ]ν[υύ]μ", r"аноним", r"анонім", r"инкогнито", r"інкогніто",
        r"אנונימ", r"עילום שם", r"ناشناس", r"گمنام", r"بی‌?\s?نام", r"مجهول",
        r"匿名", r"隐名", r"隱名", r"アノニマス", r"익명",
        r"गुमनाम", r"अनाम", r"बेनाम", r"एनोनिम", r"एनॉनिम",
        r"ไม่ระบุตัวตน", r"ไม่เปิดเผยตัวตน", r"นิรนาม",
    ],
    # No "state of the art" (nor cutting edge, pushing the frontier, a new level).
    "state of the art": [
        r"state[ -]of[ -]the[ -]art", r"cutting[ -]edge", r"leading[ -]edge", r"bleeding[ -]edge",
        r"[ée]tat de l['’]art", r"\bde pointe\b", r"dernier cri",
        r"stato dell['’]arte", r"vanguard", r"estado del arte", r"estado da arte",
        r"última generación", r"última geração", r"\bde punta\b(?! a punta)",
        r"\bde ponta\b(?! a ponta)", r"lleva más lejos", r"leva mais longe",
        r"stand van de techniek", r"hoger niveau", r"geavanceerdst",
        r"spjutspets", r"toppmodern", r"flyttar fram gränserna",
        r"posouvá hranice", r"špičkov", r"nejmodernější",
        r"αιχμής", r"ένα βήμα παραπέρα", r"τελευταίας τεχνολογίας",
        r"передов", r"новый уровень", r"новий рівень", r"последнее слово", r"останнє слово",
        r"חזית", r"مرزهای", r"پیشرفته‌?\s?ترین",
        r"viwango vya juu", r"kisasa zaidi",
        r"最先端", r"最新鋭", r"最先進", r"最先进", r"尖端", r"前沿", r"最新發展", r"最新发展",
        r"최첨단", r"최신 기술", r"son teknoloji", r"\ben ileri\b",
        r"mutakhir", r"canggih", r"terdepan",
        r"tiên tiến nhất", r"hiện đại nhất", r"đỉnh cao",
        r"najnowocześniejsz", r"przełomow", r"stan techniki",
        r"अत्याधुनिक", r"सबसे उन्नत", r"अग्रणी",
        r"ล้ำสมัย", r"ล้ำหน้า", r"ล้ำยุค", r"ทันสมัยที่สุด",
    ],
    # No "100%" in any digit script or order (Turkish writes %100).
    "100%": [
        r"[1١۱१๑][0٠۰०๐]{2}\s*[%٪％]", r"[%٪％]\s*[1١۱१๑][0٠۰०๐]{2}",
        r"100\s*per\s?cent", r"hundred per\s?cent", r"cent pour cent", r"百分之百",
        r"100\s*パーセント", r"100\s*퍼센트", r"сто процент", r"сто відсотк",
    ],
    # factury's listingBanned: never "reproducible", never "Goodbye VPN".
    "reproducible / goodbye VPN": [
        r"reproduc", r"reproduz", r"riproducib", r"reprodukovateln", r"odtwarzaln",
        r"воспроизвод", r"відтворюван", r"αναπαραγώγιμ", r"بازتولید", r"可重現", r"可重现",
        r"再現可能", r"재현 가능", r"kuzalishwa upya", r"yeniden üretilebilir",
        r"goodbye", r"sbohem", r"αντίο", r"adiós", r"adeus", r"vaarwel", r"hejdå",
        r"kwaheri", r"прощай", r"прощавай", r"再見", r"再见", r"خداحافظ", r"להתראות",
        r"au revoir", r"addio", r"さようなら", r"안녕", r"elveda", r"selamat tinggal",
        r"tạm biệt", r"żegnaj", r"अलविदा", r"ลาก่อน",
    ],
    # Never "truly".
    "truly": [
        r"\btruly\b", r"\bvraiment\b", r"\brealmente\b", r"\bverdadera", r"\bverdadeira",
        r"\bdavvero\b", r"\bveramente\b", r"\bskutečně\b", r"\bopravdu\b",
        r"πραγματικά", r"αληθινά", r"واقعاً", r"\bواقعا\b", r"حقیقتاً", r"באמת",
        r"\becht\b", r"\bwerkelijk", r"по-настоящему", r"действительно", r"справді",
        r"по-справжньому", r"дійсно", r"\bverkligen\b", r"på riktigt", r"\bkweli\b",
        r"真正", r"本当に", r"真に", r"진정", r"\bgerçekten\b", r"benar-benar",
        r"\bsungguh", r"thực sự", r"thật sự", r"naprawdę", r"prawdziwie",
        r"सचमुच", r"वास्तव में", r"सच में", r"อย่างแท้จริง", r"แท้จริง", r"จริงๆ",
    ],
}
# The logs wording (mmm dop-plan/no-logs-switch-plan.md section 1): "No traffic
# logs", never "no logs". The source's two passages are urnetwork/build
# metadata/en-US/full_description.txt's, word for word.
LOGS_SOURCE = (
    "No traffic logs. We never record the sites you visit, what you send or your DNS "
    "queries; our service logs, kept 7 days to run the service and fix problems, drop IP "
    "addresses and replace account and device IDs with keyed hashes.")
LOGS_SOURCE_BULLET = "- No ads. No traffic logs. App and server source on GitHub."
# "No traffic logs" as each listing says it: it opens the logs sentences and
# stands in the "No ads" bullet. LOGS_HASH is how it says "hash".
LOGS_SHORT = {
    "source": "No traffic logs.",
    "cs-CZ": "Žádné logy síťového provozu.",
    "el-GR": "Χωρίς αρχεία καταγραφής κίνησης.",
    "es-US": "Sin registros de tráfico.",
    "fa": "بدون لاگ ترافیک.",
    "iw-IL": "בלי לוגים של תעבורה.",
    "nl-NL": "Geen verkeerslogs.",
    "ru-RU": "Без логов трафика.",
    "sv-SE": "Inga trafikloggar.",
    "sw": "Hakuna kumbukumbu za trafiki.",
    "uk": "Без логів трафіку.",
    "zh-HK": "不保留流量日誌。",
    "zh-TW": "不保留流量日誌。",
    "fr-FR": "Pas de journaux de trafic.",
    "hi-IN": "कोई ट्रैफ़िक लॉग नहीं।",
    "id": "Tanpa log lalu lintas.",
    "it-IT": "Niente log del traffico.",
    "ja-JP": "トラフィックログなし。",
    "ko-KR": "트래픽 로그 없음.",
    "pl-PL": "Bez logów ruchu sieciowego.",
    "pt-BR": "Sem registros de tráfego.",
    "pt-PT": "Sem registos de tráfego.",
    "th": "ไม่มีล็อกทราฟฟิก",
    "tr-TR": "Trafik günlüğü yok.",
    "vi": "Không nhật ký lưu lượng.",
}
LOGS_HASH = re.compile(r"hash|hach|heshi|хеш|雜湊|ハッシュ|해시|हैश|แฮช|giá trị băm|هش")
# The wording it replaced: "no logs" without the traffic.
LOGS_OLD = {
    "source": ("We keep no logs.", "No logs."),
    "cs-CZ": ("Neuchováváme žádné logy.", "Žádné logy."),
    "el-GR": ("Δεν τηρούμε αρχεία καταγραφής.", "Χωρίς αρχεία καταγραφής."),
    "es-US": ("No guardamos registros.", "Sin registros."),
    "fa": ("ما لاگ نگه نمی‌داریم.", "بدون لاگ."),
    "iw-IL": ("אנחנו לא שומרים לוגים.", "בלי לוגים."),
    "nl-NL": ("We bewaren geen logs.", "Geen logs."),
    "ru-RU": ("Мы не храним логи.", "Без логов."),
    "sv-SE": ("Vi sparar inga loggar.", "Inga loggar."),
    "sw": ("Hatuhifadhi kumbukumbu.", "Hakuna kumbukumbu."),
    "uk": ("Ми не зберігаємо логи.", "Без логів."),
    "zh-HK": ("我們不保留日誌。", "無日誌。"),
    "zh-TW": ("我們不保留日誌。", "無日誌。"),
    "fr-FR": ("Nous ne conservons pas de journaux.", "Pas de journaux."),
    "hi-IN": ("हम लॉग नहीं रखते।", "कोई लॉग नहीं।"),
    "id": ("Kami tidak menyimpan log.", "Tanpa log."),
    "it-IT": ("Non conserviamo log.", "Niente log."),
    "ja-JP": ("ログは保存しません。", "。ログなし。"),
    "ko-KR": ("저희는 로그를 보관하지 않습니다.", "없음. 로그 없음."),
    "pl-PL": ("Nie przechowujemy logów.", "Bez logów."),
    "pt-BR": ("Não guardamos registros.", "Sem registros."),
    "pt-PT": ("Não guardamos registos.", "Sem registos."),
    "th": ("เราไม่เก็บล็อก", "ไม่มีล็อก "),
    "tr-TR": ("Kayıt tutmuyoruz.", "Kayıt yok."),
    "vi": ("Chúng tôi không lưu nhật ký.", "Không nhật ký."),
}
# Never of our logs or hashes (anonymous is in BANNED): salted or encrypted.
LOGS_NEVER = re.compile(
    r"\bsalt|\bsolen|\bgesalzen|\bgezouten|соль|солён|солен|сіллю|加鹽|加盐|ソルト|솔트|"
    r"encrypt|šifrov|κρυπτογραφ|cifrad|رمزنگاری|מוצפנ|versleuteld|шифр|krypter|"
    r"husimbwa|加密|chiffr|एन्क्रिप्ट|enkripsi|crittograf|暗号|암호|szyfr|criptograf|encript|"
    r"เข้ารหัส|şifre|mã hóa")

BANNED_RE = {rule: [re.compile(p) for p in ps] for rule, ps in BANNED.items()}

# The only numbers store text states are the audit's year (and its month, where
# the language writes months as digits) and the 7 days service logs are kept,
# which test_logs_wording holds to the logs sentences. No counts, no earnings
# figures.
LOG_DAYS = 7
ALLOWED_NUMBERS = {2026, LOG_DAYS}
MONTH_DIGITS = re.compile(r"11\s*(?:月|월)|tháng\s*11")


def load(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        return yaml.safe_load(f)


def norm(text):
    return unicodedata.normalize("NFC", text).casefold()


def banned_in(text):
    t = norm(text)
    return [(rule, r.pattern) for rule, rs in BANNED_RE.items() for r in rs if r.search(t)]


def stray_numbers(text):
    t = re.sub(r"https?://\S+", " ", text)
    t = t.replace("Cure53", " ").replace("SN25", " ")
    t = MONTH_DIGITS.sub(" ", t)
    return [n for n in re.findall(r"\d+", t) if int(n) not in ALLOWED_NUMBERS]


def stray_digits(text):
    """Every number in the text but the names' and the audit month's."""
    t = text.replace("Cure53", " ").replace("SN25", " ")
    return [str(int(n)) for n in re.findall(r"\d+", MONTH_DIGITS.sub(" ", t))]


def shape(full):
    """Paragraphs, bullets and lines per paragraph: what a translation keeps."""
    blocks = full.split("\n\n")
    return (len(blocks), sum(b.startswith("- ") for b in blocks),
            [b.count("\n") for b in blocks])


def play_groups(path):
    """Listing keys under each marker comment of play.yaml's `listings`."""
    groups, cur, inside = {}, None, False
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.startswith("listings:"):
                inside = True
                continue
            if not inside:
                continue
            if line.startswith(PLAY_NEW_MARKER):
                cur = "new"
            elif line.startswith(PLAY_LIVE_MARKER):
                cur = "live"
            else:
                m = re.match(r"^  ([A-Za-z][A-Za-z-]*):\s*$", line)
                if m:
                    groups.setdefault(cur, set()).add(m.group(1))
    return groups


class PlayTest(unittest.TestCase):
    def setUp(self):
        self.d = load("play.yaml")
        self.entries = {"source": self.d["source"], **self.d["listings"]}

    def test_shape_factury_reads(self):
        # factury (release/storelistings.go) decodes this file strictly: these
        # keys only, or the release's Play step fails before any write.
        self.assertEqual(set(self.d), {"source", "listings"})
        self.assertEqual(set(self.d["source"]), {"language"} | PLAY_FIELDS)
        for loc, l in self.d["listings"].items():
            self.assertEqual(set(l), PLAY_FIELDS, loc)

    def test_groups(self):
        self.assertFalse(PLAY_NEW & PLAY_LIVE)
        self.assertEqual(set(self.d["listings"]), PLAY_NEW | PLAY_LIVE)
        self.assertEqual(play_groups(os.path.join(HERE, "play.yaml")),
                         {"new": PLAY_NEW, "live": PLAY_LIVE})

    def test_limits(self):
        for loc, l in self.entries.items():
            for k, n in PLAY_LIMITS.items():
                self.assertTrue(0 < len(l[k].strip()) and len(l[k]) <= n, (loc, k, len(l[k])))
            self.assertEqual(l["title"], "URnetwork", loc)

    def test_kept_terms(self):
        for loc, l in self.entries.items():
            full = l["fullDescription"]
            for term in PLAY_KEEP:
                self.assertIn(term, full, (loc, term))
            for term in PLAY_GONE:
                self.assertNotIn(term, full, (loc, term))

    def test_banned(self):
        for loc, l in self.entries.items():
            for k in PLAY_FIELDS:
                self.assertEqual(banned_in(l[k]), [], (loc, k))

    def test_banned_patterns_catch_the_old_text(self):
        # Phrases from the 2026-11-27 drafts, so a pattern list that stops
        # matching them is caught here.
        for old in ("Hard guarantees of anonymity", "advances the state of the art",
                    "100% open source and reproducible", "Built-in anonymity",
                    "Vestavěná anonymita", "Ενσωματωμένη ανωνυμία", "Anonimato integrado",
                    "ناشناس‌بودن داخلی", "אנונימיות מובנית", "Ingebouwde anonimiteit",
                    "Встроенная анонимность", "Inbyggd anonymitet", "Kutokujulikana kumejengwa ndani",
                    "Вбудована анонімність", "內置匿名性", "內建匿名性", "anonymat", "anonimato",
                    "匿名性", "익명성", "anonimlik", "ẩn danh", "anonimowość", "गुमनामी",
                    "ไม่ระบุตัวตน", "۱۰۰٪ متن‌باز", "%100 açık kaynak", "100 % öppen källkod",
                    "Goodbye VPN!", "Sbohem, VPN!", "trafiki hufichwa utambulisho"):
            self.assertTrue(banned_in(old), old)

    def test_no_counts_or_figures(self):
        for loc, l in self.entries.items():
            for k in PLAY_FIELDS:
                self.assertEqual(stray_numbers(l[k]), [], (loc, k))

    def test_logs_wording(self):
        src = self.d["source"]["fullDescription"].split("\n\n")
        self.assertTrue(src[2].endswith(" " + LOGS_SOURCE), src[2])
        self.assertIn(LOGS_SOURCE_BULLET, src)
        at = src.index(LOGS_SOURCE_BULLET)
        self.assertEqual(set(LOGS_SHORT), set(self.entries))
        self.assertEqual(set(LOGS_OLD), set(self.entries))
        for loc, l in self.entries.items():
            full, short = l["fullDescription"], LOGS_SHORT[loc]
            blocks = full.split("\n\n")
            self.assertEqual(full.count(short), 2, loc)
            self.assertIn(short, blocks[at], loc)
            # The logs sentences end the traffic paragraph.
            logs = blocks[2].partition(short)[2]
            for term in ("DNS", "IP"):
                self.assertIn(term, logs, (loc, term))
            self.assertRegex(norm(logs), LOGS_HASH, loc)
            self.assertNotRegex(norm(logs), LOGS_NEVER, loc)
            self.assertNotIn("Cure53", logs, loc)
            # The 7 days are there, and nowhere else in the listing.
            self.assertEqual([int(n) for n in re.findall(r"\d+", logs)], [LOG_DAYS], loc)
            self.assertNotIn(str(LOG_DAYS), stray_digits(full.replace(logs, "")), loc)

    def test_no_logs_without_traffic(self):
        for loc, l in self.entries.items():
            for old in LOGS_OLD[loc]:
                for k in PLAY_FIELDS:
                    self.assertNotIn(norm(old), norm(l[k]), (loc, k, old))

    def test_follows_the_source(self):
        src = shape(self.d["source"]["fullDescription"])
        for loc, l in self.d["listings"].items():
            full = l["fullDescription"]
            self.assertEqual(shape(full), src, loc)
            # "Privacy rebuilt": the heading opens the short description.
            heading = full.split("\n", 1)[0]
            self.assertTrue(l["shortDescription"].startswith(heading), loc)


class TestFlightTest(unittest.TestCase):
    def test_testflight(self):
        d = load("testflight.yaml")
        src = d["source"]
        self.assertEqual(set(d["localizations"]), ASC_LOCALES)
        for loc, l in d["localizations"].items():
            self.assertTrue(0 < len(l["description"]) <= 4000, loc)
            self.assertIn("URnetwork", l["description"], loc)
            for k in ("feedbackEmail", "marketingUrl", "privacyPolicyUrl"):
                self.assertEqual(l[k], src[k], (loc, k))


if __name__ == "__main__":
    unittest.main()
