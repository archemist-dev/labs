"""Map a location string (job board) or a post header (HN) or a country (survey) to regions.

Regions: us, canada, uk, europe (EU, EEA, Switzerland, the Balkans, Turkey, Ukraine, Georgia), cis (Russia,
Belarus, Kazakhstan, Uzbekistan, Kyrgyzstan, Tajikistan, Azerbaijan, Armenia), middle_east (Gulf states,
Israel, Jordan, Lebanon, Egypt), asia (South, East and Southeast Asia), oceania, latam, africa (the continent).
Egypt is in two lists since 2026-12-21: a job in Cairo counts for middle_east (as before) and for africa,
the same way a job open in two regions does. A survey respondent has one region, so there Egypt stays
middle_east: moving it would put that region under the survey floor (336 to 296 respondents in 2026).
A text can name several regions ("London or New York"); it counts once in each. A text that names
none ("Remote", "Hybrid") is "unknown".
"""

import re

US_STATES = (r"al|ak|az|ar|ca|co|ct|de|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh"
             r"|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy|dc")
US_STATE_NAMES = ("alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia"
                  "|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts"
                  "|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey"
                  "|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania"
                  "|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington"
                  "|west virginia|wisconsin|wyoming")
REGIONS = {
    "us": rf"\bu\.s\.|\b(united states( of america)?|usa|us|nyc|sf|bay area|silicon valley|{US_STATE_NAMES})\b"
          rf"|,\s*({US_STATES})\b|\b({US_STATES})\s*(\d{{5}}|$|[;|/)])"
          r"|\b(san francisco|new york|los angeles|seattle|boston|austin|chicago|denver|boulder|palo alto"
          r"|mountain view|menlo park|redwood city|san mateo|san jose|sunnyvale|santa clara|oakland|berkeley"
          r"|san diego|irvine|miami|atlanta|dallas|houston|philadelphia|pittsburgh|portland|salt lake"
          r"|minneapolis|detroit|nashville|raleigh|phoenix|las vegas|brooklyn|manhattan|cambridge, ma"
          r"|hawthorne|starbase|redmond|bellevue|costa mesa|foster city|el segundo|emeryville|alameda"
          r"|santa monica|bethesda|san leandro|torrance|long beach|playa vista)\b",
    "canada": r"\b(canada|toronto|vancouver|montreal|montréal|ottawa|calgary|waterloo|edmonton|ontario"
              r"|quebec|british columbia|alberta)\b|,\s*(on|bc|qc|ab)\b",
    "uk": r"\b(united kingdom|uk|u\.k\.|england|scotland|wales|london|manchester|edinburgh|bristol"
          r"|cambridge, uk|oxford|birmingham|leeds|glasgow|belfast)\b",
    "europe": r"\b(europe|eu|emea|germany|deutschland|france|netherlands|spain|italy|portugal|ireland"
              r"|poland|sweden|norway|denmark|finland|switzerland|austria|belgium|czech|czechia|romania"
              r"|greece|hungary|estonia|latvia|lithuania|croatia|serbia|bulgaria|slovakia|slovenia"
              r"|luxembourg|iceland|ukraine|turkey|türkiye|cyprus|malta|berlin|munich|münchen|hamburg"
              r"|frankfurt|cologne|stuttgart|paris|lyon|amsterdam|rotterdam|madrid|barcelona|lisbon|porto"
              r"|dublin|warsaw|krakow|kraków|stockholm|oslo|copenhagen|helsinki|espoo|zurich|zürich|geneva"
              r"|vienna|brussels|prague|bucharest|athens|budapest|tallinn|riga|vilnius|zagreb|belgrade"
              r"|sofia|milan|rome|kyiv|kiev|istanbul|ankara|european union|lausanne|toulouse|valencia|malmö"
              r"|malmo|wroclaw|wrocław|gothenburg|eindhoven|utrecht|georgia, tbilisi|tbilisi)\b",
    "cis": r"\b(cis|russia|russian federation|moscow|saint petersburg|st\. petersburg|novosibirsk|kazan"
           r"|belarus|minsk|kazakhstan|almaty|astana|uzbekistan|tashkent|kyrgyzstan|bishkek|tajikistan"
           r"|dushanbe|azerbaijan|baku|armenia|yerevan|yekaterinburg|nizhny novgorod|gomel|grodno|karaganda"
           r"|shymkent|samarkand|gyumri)\b",
    "middle_east": r"\b(middle east|mena|uae|united arab emirates|dubai|abu dhabi|saudi|ksa|riyadh|jeddah"
                   r"|qatar|doha|bahrain|kuwait|oman|muscat|israel|tel aviv|jerusalem|haifa|jordan|amman"
                   r"|egypt|cairo|giza|lebanon|beirut)\b",
    "asia": r"\bin - |\b(asia|apac|india|jaipur|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|gurgaon|gurugram|noida"
            r"|chennai|singapore|japan|tokyo|osaka|china|beijing|shanghai|shenzhen|hong kong|taiwan|taipei"
            r"|korea|seoul|vietnam|ho chi minh|hanoi|philippines|manila|indonesia|jakarta|malaysia"
            r"|kuala lumpur|thailand|bangkok|pakistan|karachi|lahore|bangladesh|dhaka|sri lanka)\b",
    "oceania": r"\b(australia|sydney|melbourne|brisbane|perth|new zealand|auckland|wellington)\b",
    "latam": r"\b(latam|latin america|brazil|brasil|são paulo|sao paulo|mexico|méxico|mexico city"
             r"|argentina|buenos aires|colombia|bogot[aá]|medell[ií]n|chile|santiago|peru|lima|uruguay"
             r"|montevideo|costa rica|guatemala|ecuador|quito|venezuela|caracas|el salvador|bolivia|paraguay"
             r"|honduras|panama|panamá|dominican republic|nicaragua|puerto rico)\b",
    "africa": r"\b(africa|nigeria|lagos|abuja|kenya|nairobi|mombasa|south africa|cape town|johannesburg|durban"
              r"|pretoria|stellenbosch|ghana|accra|morocco|casablanca|rabat|rwanda|kigali|egypt|cairo|giza"
              r"|tunisia|tunis|algeria|algiers|ethiopia|addis ababa|uganda|kampala|tanzania|dar es salaam"
              r"|senegal|dakar|ivory coast|c[oô]te d.ivoire|abidjan|cameroon|zambia|lusaka|zimbabwe|harare"
              r"|botswana|namibia|mozambique|mauritius)\b",
}
COMPILED = {k: re.compile(v) for k, v in REGIONS.items()}
ORDER = ["us", "canada", "uk", "europe", "cis", "middle_east", "asia", "oceania", "latam", "africa", "unknown"]

# Survey country names -> region (Stack Overflow uses full English names).
COUNTRY = {
    "United States of America": "us", "Canada": "canada",
    "United Kingdom of Great Britain and Northern Ireland": "uk",
    "Israel": "middle_east", "United Arab Emirates": "middle_east", "Saudi Arabia": "middle_east",
    "Qatar": "middle_east", "Bahrain": "middle_east", "Kuwait": "middle_east", "Oman": "middle_east",
    "Jordan": "middle_east", "Egypt": "middle_east", "Lebanon": "middle_east",
    "Australia": "oceania", "New Zealand": "oceania",
    "Iran, Islamic Republic of...": "middle_east", "Iraq": "middle_east", "Yemen": "middle_east",
    "Syrian Arab Republic": "middle_east", "Palestine": "middle_east",
    "Viet Nam": "asia", "Nepal": "asia", "Cambodia": "asia", "Afghanistan": "asia",
    "Georgia": "europe",  # the country; without this entry it matched the US state
    "Russian Federation": "cis", "Belarus": "cis", "Kazakhstan": "cis", "Uzbekistan": "cis", "Kyrgyzstan": "cis",
    "Tajikistan": "cis", "Azerbaijan": "cis", "Armenia": "cis",
    "Bosnia and Herzegovina": "europe", "Republic of Moldova": "europe", "Moldova": "europe",
    "North Macedonia": "europe", "Albania": "europe", "Montenegro": "europe", "Kosovo": "europe",
    "Ethiopia": "africa", "Algeria": "africa", "Uganda": "africa", "Tunisia": "africa", "Cameroon": "africa",
    "Zimbabwe": "africa", "Tanzania": "africa", "United Republic of Tanzania": "africa", "Zambia": "africa",
    "Venezuela, Bolivarian Republic of...": "latam", "Ecuador": "latam", "Dominican Republic": "latam",
    "El Salvador": "latam", "Bolivia": "latam", "Paraguay": "latam", "Honduras": "latam", "Panama": "latam",
}
# CIS added 2026-12-17 (Javlon: "look hh for CIS countries (with Russia)"); before that it was left out.

# ISO 3166 two-letter codes (SmartRecruiters, Landing.jobs) -> a country name regions() knows.
CODES = dict(pair.split(":") for pair in (
    "us:united states,ca:canada,gb:united kingdom,uk:united kingdom,ie:ireland,de:germany,fr:france,"
    "nl:netherlands,es:spain,it:italy,pt:portugal,pl:poland,se:sweden,no:norway,dk:denmark,fi:finland,"
    "ch:switzerland,at:austria,be:belgium,cz:czechia,ro:romania,gr:greece,hu:hungary,ee:estonia,lv:latvia,"
    "lt:lithuania,hr:croatia,rs:serbia,bg:bulgaria,sk:slovakia,si:slovenia,lu:luxembourg,is:iceland,"
    "ua:ukraine,tr:turkey,cy:cyprus,mt:malta,am:armenia,ru:russia,by:belarus,kz:kazakhstan,uz:uzbekistan,"
    "kg:kyrgyzstan,tj:tajikistan,az:azerbaijan,ge:georgia,ae:uae,sa:saudi,qa:qatar,bh:bahrain,kw:kuwait,"
    "om:oman,il:israel,jo:jordan,eg:egypt,lb:lebanon,in:india,sg:singapore,jp:japan,cn:china,hk:hong kong,"
    "tw:taiwan,kr:korea,vn:vietnam,ph:philippines,id:indonesia,my:malaysia,th:thailand,pk:pakistan,"
    "bd:bangladesh,lk:sri lanka,au:australia,nz:new zealand,br:brazil,mx:mexico,ar:argentina,co:colombia,"
    "cl:chile,pe:peru,uy:uruguay,cr:costa rica,gt:guatemala,za:south africa,ng:nigeria,ke:kenya,gh:ghana,"
    "ma:morocco,rw:rwanda,tn:tunisia,dz:algeria,et:ethiopia,ug:uganda,tz:tanzania,sn:senegal,ci:ivory coast,"
    "cm:cameroon,zm:zambia,zw:zimbabwe,bw:botswana,mz:mozambique,mu:mauritius").split(","))


def code_name(code):
    """Country name for a two-letter code, '' if unknown (the job then counts as region unknown)."""
    return CODES.get((code or "").lower(), "")


def regions(text):
    """Regions a location string or post header names; {"unknown"} if none."""
    t = text.lower()
    if re.search(r"\b(tbilisi|batumi)\b", t):  # Georgia the country, not the US state
        t = t.replace("georgia", "")
    found = {k for k, rx in COMPILED.items() if rx.search(t)}
    return found or {"unknown"}


def country_region(name):
    """Region of a survey country name, or None if it fits no region above."""
    if name in COUNTRY:
        return COUNTRY[name]
    r = regions(name)
    return None if r == {"unknown"} else sorted(r)[0]
