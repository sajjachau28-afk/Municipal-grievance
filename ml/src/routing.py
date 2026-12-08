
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


# General emergencies: these raise priority but do not determine a department.
GENERAL_HIGH_PRIORITY = {
    "english": [
        "emergency",
        "urgent",
        "immediate danger",
        "life threatening",
        "life at risk",
        "danger to life",
        "serious injury",
        "person injured",
        "people injured",
        "accident",
        "fire",
        "explosion",
        "electrocution",
        "electric shock",
    ],
    "hindi": [
        "आपातकाल",
        "आपात स्थिति",
        "तुरंत कार्रवाई",
        "जान का खतरा",
        "जीवन को खतरा",
        "जानलेवा",
        "गंभीर चोट",
        "व्यक्ति घायल",
        "लोग घायल",
        "दुर्घटना",
        "आग लग गई",
        "विस्फोट",
        "बिजली का झटका",
        "करंट लगने का खतरा",
    ],
    "hinglish": [
        "emergency hai",
        "bahut urgent hai",
        "turant action chahiye",
        "jaan ka khatra",
        "jaan ko khatra",
        "life risk mein hai",
        "kisi ko gambhir chot lagi",
        "koi ghayal hai",
        "accident ho gaya",
        "aag lag gayi",
        "blast ho gaya",
        "bijli ka jhatka",
        "current lagne ka khatra",
    ],
}


# Category-specific hazards.
# A match can trigger both High priority and department routing.
CATEGORY_HIGH_PRIORITY = {
    "Waste & Sanitation": {
        "english": [
            "garbage overflowing onto road",
            "garbage blocking the road",
            "hazardous waste exposed",
            "medical waste dumped",
            "toxic waste leaking",
            "dead animal causing health hazard",
            "chemical waste leaking",
        ],
        "hindi": [
            "कचरा सड़क पर फैल गया",
            "कचरे से सड़क बंद हो गई",
            "खतरनाक कचरा खुला पड़ा है",
            "मेडिकल कचरा फेंका गया",
            "जहरीला कचरा फैल रहा है",
            "मरा हुआ जानवर पड़ा है",
            "रासायनिक कचरा फैल रहा है",
        ],
        "hinglish": [
            "kachra road par fail gaya",
            "kachre se road block ho gaya",
            "hazardous waste khula pada hai",
            "medical waste phenka gaya",
            "zehreela kachra fail raha hai",
            "mara hua jaanwar pada hai",
            "chemical waste fail raha hai",
        ],
    },

    "Roads & Potholes": {
        "english": [
            "road collapsed",
            "road caved in",
            "large pothole causing accidents",
            "deep pothole on busy road",
            "road washed away",
            "bridge collapsed",
            "road collapse causing danger",
        ],
        "hindi": [
            "सड़क धंस गई",
            "सड़क टूटकर गिर गई",
            "गहरे गड्ढे से दुर्घटना का खतरा",
            "सड़क पर बड़ा गड्ढा है",
            "सड़क बह गई",
            "पुल गिर गया",
            "सड़क पर चलना खतरनाक है",
        ],
        "hinglish": [
            "road dhans gayi",
            "road toot kar gir gayi",
            "gehre gaddhe se accident ka khatra",
            "road par bada gaddha hai",
            "road beh gayi",
            "bridge gir gaya",
            "road par chalna dangerous hai",
        ],
    },

    "Water Supply": {
        "english": [
            "contaminated drinking water",
            "drinking water contaminated",
            "water causing illness",
            "severe water leakage",
            "water entering house",
            "water entering homes",
            "flood water entering house",
            "water supply mixed with sewage",
        ],
        "hindi": [
            "पीने का पानी दूषित है",
            "दूषित पानी से बीमारी",
            "पानी पीने से लोग बीमार हो रहे हैं",
            "पानी घर में घुस गया",
            "घर में पानी भर गया",
            "गंभीर पानी का रिसाव",
            "पानी में सीवेज मिला हुआ है",
        ],
        "hinglish": [
            "peene ka paani contaminated hai",
            "ganda paani peene se bimari",
            "paani peene se log bimar ho rahe hain",
            "paani ghar mein ghus gaya",
            "ghar mein paani bhar gaya",
            "bahut zyada water leakage",
            "paani mein sewage mix ho gaya",
        ],
    },

    "Drainage & Sewage": {
        "english": [
            "sewage overflowing into house",
            "sewage entering homes",
            "sewage flowing on road",
            "drain overflowing into street",
            "severe sewage overflow",
            "sewage contaminating drinking water",
        ],
        "hindi": [
            "सीवेज घर में घुस रहा है",
            "गंदा पानी घर में भर गया",
            "सड़क पर सीवेज बह रहा है",
            "नाली का पानी सड़क पर फैल गया",
            "नाला ओवरफ्लो हो रहा है",
            "सीवेज पीने के पानी में मिल गया",
        ],
        "hinglish": [
            "sewage ghar mein ghus raha hai",
            "ganda paani ghar mein bhar gaya",
            "road par sewage beh raha hai",
            "naali ka paani road par fail gaya",
            "nala overflow ho raha hai",
            "sewage drinking water mein mix ho gaya",
        ],
    },

    "Streetlights": {
        "english": [
            "live electrical wire",
            "live electrical wires",
            "live wire hanging",
            "live wires hanging",
            "hanging electrical wire",
            "hanging electrical wires",
            "exposed electrical wire",
            "exposed electrical wires",
            "fallen power line",
            "fallen power lines",
            "downed power line",
            "downed power lines",
            "sparking electrical wire",
            "sparking wires",
            "electric cable touching the ground",
            "electric cable hanging over road",
        ],
        "hindi": [
            "बिजली का तार लटक रहा है",
            "बिजली के तार लटक रहे हैं",
            "खुला बिजली का तार",
            "बिजली का तार जमीन पर गिरा है",
            "बिजली की लाइन टूट गई",
            "बिजली का तार सड़क पर गिरा है",
            "बिजली के तार से चिंगारी निकल रही है",
            "खंभे से बिजली का तार लटक रहा है",
        ],
        "hinglish": [
            "live bijli ka taar",
            "live wire latak raha hai",
            "bijli ke taar latak rahe hain",
            "khula bijli ka taar",
            "bijli ka taar zameen par gira hai",
            "bijli ki line toot gayi",
            "bijli ka taar road par gira hai",
            "wire se sparks nikal rahe hain",
            "pole se bijli ka taar latak raha hai",
        ],
    },

    "Parks & Public Spaces": {
        "english": [
            "tree fallen on road",
            "tree about to fall",
            "large tree blocking road",
            "dangerous broken playground equipment",
            "collapsed public structure",
            "unsafe structure likely to collapse",
            "fallen electric pole in park",
            "broken public railing causing danger",
        ],
        "hindi": [
            "पेड़ सड़क पर गिर गया",
            "पेड़ गिरने वाला है",
            "बड़ा पेड़ रास्ता रोक रहा है",
            "खेलने का उपकरण टूटकर खतरनाक हो गया है",
            "सार्वजनिक ढांचा गिर गया",
            "ढांचा गिरने का खतरा है",
            "बिजली का खंभा गिर गया",
            "सार्वजनिक रेलिंग टूट गई है",
        ],
        "hinglish": [
            "ped road par gir gaya",
            "ped girne wala hai",
            "bada ped rasta block kar raha hai",
            "playground equipment toot kar dangerous ho gaya",
            "public structure gir gaya",
            "structure girne ka khatra hai",
            "bijli ka pole gir gaya",
            "public railing toot gayi hai",
        ],
    },

    "Public Health & Hygiene": {
        "english": [
            "disease outbreak",
            "infectious disease spreading",
            "epidemic spreading",
            "toxic chemical exposure",
            "chemical contamination affecting people",
            "serious public health hazard",
            "mosquito outbreak causing illness",
            "mass food poisoning",
        ],
        "hindi": [
            "बीमारी फैल रही है",
            "संक्रामक बीमारी फैल रही है",
            "महामारी फैल रही है",
            "जहरीले रसायन का संपर्क",
            "रासायनिक प्रदूषण से लोग प्रभावित हैं",
            "गंभीर स्वास्थ्य खतरा",
            "मच्छरों से बीमारी फैल रही है",
            "खाने से कई लोग बीमार हो गए",
        ],
        "hinglish": [
            "disease outbreak ho gaya",
            "infectious disease fail rahi hai",
            "epidemic fail rahi hai",
            "toxic chemical ka exposure",
            "chemical contamination se log affected hain",
            "serious health hazard hai",
            "machhar se bimari fail rahi hai",
            "khana khane se kai log bimar ho gaye",
        ],
    },

    "Municipal Certificates": {
        "english": [
            "certificate needed for emergency medical treatment",
            "certificate urgently required for hospital admission",
            "document required for emergency evacuation",
        ],
        "hindi": [
            "आपातकालीन इलाज के लिए प्रमाण पत्र चाहिए",
            "अस्पताल में भर्ती के लिए प्रमाण पत्र तुरंत चाहिए",
            "आपातकालीन निकासी के लिए दस्तावेज चाहिए",
        ],
        "hinglish": [
            "emergency medical treatment ke liye certificate chahiye",
            "hospital admission ke liye certificate urgently chahiye",
            "emergency evacuation ke liye document chahiye",
        ],
    },
}


def normalize_text(text: str) -> str:
    """Normalize Unicode and whitespace without removing Devanagari."""
    text = unicodedata.normalize("NFC", text)
    text = text.lower()
    text = re.sub(r"\s+", " ", text).strip()
    return text


def contains_phrase(text: str, phrase: str) -> bool:
    """Match English phrases at word boundaries and Hindi phrases literally."""
    phrase = normalize_text(phrase)

    if re.search(r"[a-z0-9]", phrase):
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(phrase)
            + r"(?![a-z0-9])"
        )
        return re.search(pattern, text) is not None

    return phrase in text


def determine_priority(text: str) -> str:
    """Return High for recognised emergencies or category-specific hazards."""
    if not isinstance(text, str) or not text.strip():
        return "Normal"

    text = normalize_text(text)

    for phrases in GENERAL_HIGH_PRIORITY.values():
        if any(contains_phrase(text, phrase) for phrase in phrases):
            return "High"

    for category_phrases in CATEGORY_HIGH_PRIORITY.values():
        for phrases in category_phrases.values():
            if any(contains_phrase(text, phrase) for phrase in phrases):
                return "High"

    return "Normal"


def determine_safety_department(text: str):
    """
    Return the department for a recognised category-specific hazard.
    Return None if no category-specific hazard phrase matches.
    """
    if not isinstance(text, str) or not text.strip():
        return None

    text = normalize_text(text)

    for category, language_groups in CATEGORY_HIGH_PRIORITY.items():
        for phrases in language_groups.values():
            if any(contains_phrase(text, phrase) for phrase in phrases):
                return DEPARTMENT_MAP[category]

    return None


def allocate_department(category: str) -> str:
    """Allocate a department using the predicted category."""
    return DEPARTMENT_MAP.get(category, "Manual Review Required")
