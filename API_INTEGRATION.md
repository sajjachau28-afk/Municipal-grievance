# Frontend–Backend API Integration Guide

### 1. Backend setup

Technology:
FastAPI, SQLAlchemy, SQLite, JWT authentication, Python ML integration.

Run the backend from the project root with the virtual environment activated:
python -m uvicorn app.main:app --app-dir backend --reload

Backend base URL:
http://127.0.0.1:8000

Interactive API documentation:
http://127.0.0.1:8000/docs

Use Swagger to inspect the exact request schemas, response formats and available query parameters.

### 2. Authentication

Authentication uses JWT bearer tokens.

For protected endpoints, send:
Authorization: Bearer <access_token>

The frontend should:
- Obtain a token after successful OTP verification.
- Include the token in protected API requests.
- Handle expired or invalid tokens.
- Restrict navigation according to the authenticated user's role.

Roles:
- `citizen`
- `department`
- `admin`

Public registration creates citizen accounts only. Department and admin accounts are provisioned through controlled backend processes.

### 3. Citizen APIs

Prefix: `/api/auth` and `/api/complaints`

| Method | Endpoint | Purpose |
| POST | `/api/auth/register` | Register a citizen |
| POST | `/api/auth/send-otp` | Request an OTP |
| POST | `/api/auth/verify-otp` | Verify OTP and obtain authentication |
| GET | `/api/auth/me` | Get authenticated user details |
| POST | `/api/complaints/` | Submit a complaint |
| GET | `/api/complaints/my` | List the citizen's complaints |
| GET | `/api/complaints/my/{complaint_id}` | View an individual complaint |

**Complaint submission fields:**

{
  "complaint_text": "Garbage has not been collected for several days.",
  "language": "English",
  "address": "Yelahanka New Town, Bengaluru",
  "latitude": 13.1007,
  "longitude": 77.5963
}

Supported languages:
- English
- Hindi
- Hinglish

The coordinates above are illustrative. The frontend must submit the citizen's actual selected map coordinates.

The citizen response includes the complaint ID, complaint text, language, address, coordinates, status and submission date.

**Privacy:** Citizens must only be able to access complaints belonging to their authenticated account. The backend enforces ownership.

Do not display ML category, model score, priority, department or manual-review information in the citizen interface.

### 4. Department APIs

Prefix: `/api/department`

| Method | Endpoint | Purpose |
| GET | `/api/department/stats` | Department dashboard statistics |
| GET | `/api/department/complaints` | List department complaints |
| GET | `/api/department/complaints/{complaint_id}` | View complaint details |
| PATCH | `/api/department/complaints/{complaint_id}/status` | Update complaint status |
| GET | `/api/department/complaints/{complaint_id}/history` | View status history |

Department dashboard statistics include:
- Total complaints
- Pending
- In Progress
- Resolved
- Rejected

**Status update example:**

{
  "status": "In Progress",
  "remarks": "Work has been assigned to the field team."
}

Supported status updates:
- Assigned
- In Progress
- Resolved
- Rejected

Rejection and resolution require remarks.

Department accounts can access complaints assigned to their own department only. They cannot manually change ML classification or department allocation.

### 5. Admin APIs

Prefix: `/api/admin`

| Method | Endpoint | Purpose |
| GET | `/api/admin/stats` | Dashboard statistics |
| GET | `/api/admin/complaints` | List and filter complaints |
| GET | `/api/admin/complaints/{complaint_id}` | View complaint details |
| GET | `/api/admin/manual-review` | List complaints requiring manual review |
| PATCH | `/api/admin/complaints/{complaint_id}/classify` | Manually classify a complaint |
| GET | `/api/admin/analytics` | Dashboard analytics |

**Complaint-list filters:**
- `search`
- `complaint_id`
- `category`
- `language`
- `priority`
- `status`
- `date_from`
- `date_to`

**Manual classification request:**

{
  "category": "Waste & Sanitation"
}

The backend automatically assigns the corresponding department and marks the complaint as no longer requiring manual review.

### 6. ML integration

The trained ML model is integrated into the backend complaint-submission workflow.

When a citizen submits a complaint, the backend:
1. Processes the complaint text.
2. Predicts its category.
3. Calculates priority.
4. Determines whether manual review is required.
5. Assigns the corresponding department when manual review is not required.
6. Saves the complaint and returns the citizen-safe response.

The frontend must not independently predict categories, priorities or departments.

### 7. Exact complaint categories

Use these category names in the frontend:

1. Waste & Sanitation
2. Roads & Potholes
3. Water Supply
4. Drainage & Sewage
5. Streetlights
6. Parks & Public Spaces
7. Public Health & Hygiene
8. Municipal Certificates

Priority values:
- High
- Normal

These internal classification details should only appear in the admin and department interfaces.

### 8. Frontend integration requirements

- Keep the backend URL in a frontend environment variable, such as `VITE_API_BASE_URL`.
- Use Axios or Fetch for API calls.
- Create a reusable API service.
- Attach the JWT token to protected requests.
- Implement separate citizen, department and admin layouts.
- Use backend responses rather than hardcoded complaint IDs, categories, priorities, departments or statistics.
- Keep mock data separate from actual API integration.
- Use Leaflet and OpenStreetMap for complaint location selection.
- Send the selected latitude, longitude and address with complaint submission.
- Show loading, success and error states.
- Never expose internal classification details to citizens.

### 9. Important integration limitations

- The local Swagger address is accessible only on the machine running the backend. Other team members must run the backend locally or use a shared development server.
- OTP delivery currently uses development behavior; a production email/SMS provider must be configured.
- Email/SMS status-change notifications are not yet confirmed as integrated.
- The frontend should not display a notification as sent unless the backend confirms it.
- The citizen-facing status-history endpoint should be confirmed before implementing a citizen timeline based on history records.

### 10. Coordination

Before finalizing frontend integration, coordinate with the backend developer about:
- Any missing API fields or endpoints.
- Authentication and role-based navigation.
- Map coordinate handling.
- OTP and notification provider configuration.
- Deployment and shared API base URL.

Use `/docs` as the authoritative reference for the current backend request and response schemas.