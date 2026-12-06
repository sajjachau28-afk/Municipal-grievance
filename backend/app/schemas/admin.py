
from pydantic import BaseModel
from typing import Literal

class ManualClassificationRequest(BaseModel):
    category: Literal[
        "Waste & Sanitation",
        "Roads & Potholes",
        "Water Supply",
        "Drainage & Sewage",
        "Streetlights",
        "Parks & Public Spaces",
        "Public Health & Hygiene",
        "Municipal Certificates"
    ]
