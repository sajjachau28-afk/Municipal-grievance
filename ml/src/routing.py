
import re
import unicodedata

DEPARTMENT_MAP = {
    "Waste & Sanitation": "Waste Management Department",
    "Roads & Potholes": "Roads and Infrastructure Department",
    "Water Supply": "Water Supply Department",
    "Drainage & Sewage": "Drainage and Sewerage Department",
    "Streetlights": "Electrical / Streetlight Department",
    "Parks & Public Spaces": "Parks and Public Spaces Department",
    "Public Health & Hygiene": "Public Health Department",
    "Municipal Certificates": "Municipal Administration Department",
}

# English emergency and urgency expressions
ENGLISH_HIGH_PRIORITY = [
    "emergency",
    "urgent",
    "danger",
    "dangerous",
    "accident",
    "injury",
    "injured",
    "overflow",
    "overflowing",
    "flooding",
    "flood",
    "collapsed",
    "collapse",
    "fire",
    "exposed wire",
    "electric shock",
    "electrocution",
    "contamination",
    "contaminated",
    "severe leak",
    "water entering house",
]

# Hindi expressions
HINDI_HIGH_PRIORITY = [
    "आपातकाल",
    "आपात स्थिति",
    "तुरंत कार्रवाई",
    "तत्काल कार्रवाई",
    "जान का खतरा",
    "जीवन को खतरा",
    "खतरा है",
    "दुर्घटना",
    "चोट लगी",
    "घायल",
    "बाढ़",
    "पानी भर गया",
    "पानी घर में घुस गया",
    "नाली का पानी घर में आ रहा",
    "नाला ओवरफ्लो",
    "आग लग गई",
    "बिजली का झटका",
    "खुला बिजली का तार",
    "करंट लगने का खतरा",
    "पीने का पानी दूषित",
    "पानी दूषित",
    "दीवार गिर गई",
    "इमारत गिर गई",
]

# Hinglish expressions
HINGLISH_HIGH_PRIORITY = [
    "bahut urgent",
    "emergency hai",
    "jaan ka khatra",
    "jaan ko khatra",
    "accident ho gaya",
    "kisi ko chot lagi",
    "koi ghayal hai",
    "paani ghar mein ghus gaya",
    "ghar mein paani bhar gaya",
    "naali overflow ho rahi",
    "nala overflow ho raha",
    "aag lag gayi",
    "bijli ka jhatka",
    "current lagne ka khatra",
    "khula bijli ka taar",
    "paani contaminated hai",
    "paani peene layak nahi hai",
    "building gir gayi",
    "deewar gir gayi",
]

def _contains_english_phrase(text: str, phrase: str) -> bool:
    """Match English phrases without matching unrelated parts of words."""
    pattern = r"(?<![a-z0-9])" + re.escape(phrase) + r"(?![a-z0-9])"
    return re.search(pattern, text) is not None


def determine_priority(text: str) -> str:
    if not isinstance(text, str) or not text.strip():
        return "Normal"

    text = unicodedata.normalize("NFC", text).lower()
    text = re.sub(r"\s+", " ", text).strip()

    if any(_contains_english_phrase(text, phrase)
           for phrase in ENGLISH_HIGH_PRIORITY):
        return "High"

    if any(phrase in text for phrase in HINDI_HIGH_PRIORITY):
        return "High"

    if any(phrase in text for phrase in HINGLISH_HIGH_PRIORITY):
        return "High"

    return "Normal"


def allocate_department(category: str) -> str:
    return DEPARTMENT_MAP.get(category, "Manual Review Required")
