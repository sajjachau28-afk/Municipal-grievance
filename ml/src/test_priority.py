
from ml.src.routing import determine_priority

test_cases = [
    # English
    ("There is an emergency near our building", "High"),
    ("The road has potholes", "Normal"),
    ("An electric wire is exposed and dangerous", "High"),
    ("There is no water supply in our area", "Normal"),

    # Hindi
    ("आग लग गई है", "High"),
    ("सड़क पर गड्ढे हैं", "Normal"),
    ("खुला बिजली का तार है और जान का खतरा है", "High"),
    ("हमारे इलाके में पानी नहीं आ रहा है", "Normal"),

    # Hinglish
    ("Ghar mein paani bhar gaya hai", "High"),
    ("Road par potholes hain", "Normal"),
    ("Bijli ka khula taar hai, current lagne ka khatra hai", "High"),
    ("Hamare area mein paani nahi aa raha hai", "Normal"),
]

passed = 0

for complaint, expected in test_cases:
    actual = determine_priority(complaint)
    result = "PASS" if actual == expected else "FAIL"

    print(f"{result}: {complaint}")
    print(f"  Expected: {expected} | Actual: {actual}")

    if actual == expected:
        passed += 1

print(f"\nResults: {passed}/{len(test_cases)} tests passed")
