# Pet Adoption Management System — Backend

Node.js + Express + MySQL (raw `mysql2`, no ORM) backend. JWT দিয়ে authentication, bcrypt দিয়ে password hash — কোনো `localStorage` নেই, সব state database + JWT token-এ।

## 1. Setup

```bash
cd pet-backend
npm install
cp .env.example .env
```

`.env` ফাইলে তোমার নিজের MySQL credentials আর একটা random `JWT_SECRET` বসাও।

## 2. Database তৈরি

```bash
mysql -u root -p < db/schema.sql
```

এটা `pet_adoption` database, সব table, আর কিছু sample pet বানিয়ে দেবে।

**Staff/Manager seed account নিয়ে সাবধানতা:** `schema.sql`-এর ভিতরে যে bcrypt hash আছে সেটা placeholder। আসল hash বানাতে:

```bash
node db/hashPassword.js password123
```

যে hash আসবে সেটা `schema.sql`-এর `INSERT INTO users` স্টেটমেন্টে বসিয়ে আবার run করো — অথবা সহজ পথ: সার্ভার চালিয়ে `POST /api/auth/register` দিয়ে সরাসরি staff/manager account বানিয়ে ফেলো।

## 3. Server চালানো

```bash
npm run dev     # nodemon দিয়ে (auto-restart)
# অথবা
npm start
```

`http://localhost:5000` এ চলবে।

## 4. API Endpoints

### Auth (`/api/auth`)
| Method | Route | Access | Body |
|---|---|---|---|
| POST | `/register` | Public | `{ username, password, role, name, email, phone, address }` |
| POST | `/login` | Public | `{ username, password }` → `{ token, user }` |
| GET | `/me` | Logged in | — |

`role` হতে পারে `staff`, `manager`, বা `adopter` (default `adopter`)।

### Pets (`/api/pets`)
| Method | Route | Access |
|---|---|---|
| GET | `/?search=&type=&breed=&status=` | Public |
| GET | `/:id` | Public (vaccination সহ) |
| POST | `/` | Staff/Manager |
| PUT | `/:id` | Staff/Manager |
| DELETE | `/:id` | Staff/Manager |

### Adopters (`/api/adopters`)
| Method | Route | Access |
|---|---|---|
| POST | `/` | Public (adopt flow-এ ব্যবহার হয়) |
| GET | `/?search=` | Staff/Manager |
| PUT | `/:id` | Staff/Manager |
| DELETE | `/:id` | Staff/Manager |

### Adoptions (`/api/adoptions`)
| Method | Route | Access |
|---|---|---|
| POST | `/` | Public — `{ petId, adopterId, adoptionDate }`, pet স্বয়ংক্রিয়ভাবে "Adopted" হয়ে যায় |
| GET | `/mine` | Logged in adopter — নিজের adoption history |
| GET | `/` | Staff/Manager — সব record |
| DELETE | `/:id` | Staff/Manager — adoption বাতিল করলে pet আবার "Available" হয় |

### Vaccinations (`/api/vaccinations`)
| Method | Route | Access |
|---|---|---|
| GET | `/?petId=` | Public |
| POST | `/` | Staff/Manager |
| PUT | `/:id` | Staff/Manager |
| DELETE | `/:id` | Staff/Manager |

### Reports (`/api/reports`)
| Method | Route | Access |
|---|---|---|
| GET | `/dashboard` | Staff/Manager — stats + recent adoptions |
| GET | `/available-pets` | Staff/Manager |
| GET | `/adopted-pets` | Staff/Manager |

## 5. Frontend থেকে কল করার নিয়ম

Login/Register এর পর `token` পাবা, সেটা `localStorage`-এ না রেখে (তুমি চাওনি বলে) memory-তে বা একটা JS variable-এ রাখতে পারো, অথবা **httpOnly cookie**-তে সার্ভার থেকে সেট করাতে পারো (এইটা সবচেয়ে নিরাপদ, চাইলে বলো আমি login route-টা cookie-based করে দেব)।

Protected route কল করার সময় header-এ পাঠাবে:

```js
fetch('http://localhost:5000/api/pets', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({ name, type, breed, age, gender, status }),
});
```

## 6. Folder Structure

```
pet-backend/
├── config/db.js              # MySQL connection pool
├── middleware/auth.js        # JWT verify + role check
├── controllers/              # business logic
│   ├── auth.controller.js
│   ├── pets.controller.js
│   ├── adopters.controller.js
│   ├── adoptions.controller.js
│   ├── vaccinations.controller.js
│   └── reports.controller.js
├── routes/                   # route → controller wiring
├── db/
│   ├── schema.sql
│   └── hashPassword.js
├── server.js
├── package.json
└── .env.example
```
