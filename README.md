# 🏢 Employee Attendance Management System

> A modern, secure, and highly scalable Employee Attendance Tracking application built with the MERN stack. Designed to streamline workplace attendance, monitor logs, and provide visual analytics for both employees and administrators.

---

## ✨ Features

### 🔒 Security First
- **JWT Authentication:** Secure user sessions utilizing JSON Web Tokens.
- **Password Encryption:** Passwords securely hashed via `bcryptjs`.
- **API Rate Limiting:** Backend endpoints are shielded against brute-force and DDoS attacks utilizing a **Redis-backed Rate Limiter** via Upstash.

### 👥 User Roles & Attendance
- **Employee Portal:** Employees can log in, punch their daily attendance, and view their historical logs.
- **Admin Dashboards:** Administrators can manage users, oversee attendance data, and analyze workplace statistics.
- **Visual Analytics:** Interactive charts built heavily with `recharts` to map out attendance trends.

### ⚡ Blazing Fast Architecture
- **In-Memory Caching (Redis):** Integrates Upstash Redis to facilitate instantaneous API rate limit verifications.
- **NoSQL Database:** Employs MongoDB and Mongoose for flexible, high-performance data storage.
- **Tailwind CSS UI:** A responsive, gorgeous, and utility-first frontend UI.

---

## 🛠️ Technology Stack

**Frontend (Client)**
- **React 19:** The core presentation framework.
- **Tailwind CSS:** For sleek, responsive styling.
- **React Router DOM:** Client-side page routing.
- **Recharts:** Dynamic UI data visualization.
- **Axios:** Fast HTTP requests.
- **React Hot Toast:** Seamless micro-interactions and notifications.

**Backend (Server)**
- **Node.js & Express.js:** Scalable API routing.
- **MongoDB & Mongoose:** Document database schema mapping.
- **Redis (Upstash):** Cloud data structure store utilized by `express-rate-limit`.
- **JSON Web Tokens (JWT):** Secure, stateless authentication.

---

## 🚀 Local Installation & Getting Started

Follow these steps to deploy a local instance of the application.

### Prerequisites
- Node.js installed
- MongoDB (running locally or a MongoDB Atlas cluster URL)
- Redis Cloud URI (Free Serverless Redis via [Upstash](https://upstash.com/))

### 1. Clone the Repository
```bash
git clone https://github.com/satyamgarg1515-ops/Employee-Attendance-Management-System.git
cd Employee-Attendance-Management-System
```

### 2. Backend Environment Setup
Navigate to the server configuration directory:
```bash
cd server
npm install
```
**Environment Variables:** Create a `.env` file in the `/server` directory and paste the following config:
```env
PORT=5000
MONGO_URI="mongodb://127.0.0.1:27017/sdprojectDB"
JWT_SECRET=your_super_secret_key
JWT_EXPIRE=7d
NODE_ENV=development
REDIS_URI="rediss://default:YOUR_UPSTASH_URI_HERE@upstash.io:6379"
```

Boot the API server:
```bash
npm run dev
# Server will automatically bind to Port 5000
```

### 3. Frontend Initialization
Open a completely new terminal window and navigate to the frontend:
```bash
cd client
npm install
npm start
```
The React development server will start natively on [http://localhost:3000](http://localhost:3000).

---

## 👨‍💻 Author

**Satyam Gupta**
- Designed and built as part of an advanced Software Development project.

---

<p align="center">
  <i>Built with ☕ & ❤️. If you found this project helpful, please consider leaving a ⭐️ on the repository!</i>
</p>
