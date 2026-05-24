# Edu Connect - Authentication System

Complete JWT-based authentication system with clean MVC architecture.

## 🏗️ Backend Structure

```
backend/
├── config/
│   └── db.js                 # MongoDB connection
├── controllers/
│   └── authController.js     # Login, Signup, GetMe logic
├── middleware/
│   └── authMiddleware.js     # JWT verification
├── models/
│   └── User.js               # User schema with bcrypt
├── routes/
│   └── authRoutes.js         # Auth endpoints
├── .env                      # Environment variables
├── .env.example              # Example env file
├── package.json
└── server.js                 # Express app entry point
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB installed and running

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
- Edit `.env` file with your settings:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/educonnect
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-2024
NODE_ENV=development
```

4. Start MongoDB:
```bash
mongod
```

5. Start the backend server:
```bash
npm run dev
```

Server will run on http://localhost:5000

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

Frontend will run on http://localhost:5173

## 📡 API Endpoints

### Authentication Routes

#### Signup
- **POST** `/api/auth/signup`
- **Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123"
}
```
- **Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "user_id",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "token": "jwt_token_here"
  }
}
```

#### Login
- **POST** `/api/auth/login`
- **Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```
- **Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "id": "user_id",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "token": "jwt_token_here"
  }
}
```

#### Get Current User (Protected)
- **GET** `/api/auth/me`
- **Headers:** `Authorization: Bearer <token>`
- **Response:**
```json
{
  "success": true,
  "data": {
    "id": "user_id",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com"
  }
}
```

## 🔒 Security Features

- **Password Hashing**: bcryptjs with salt rounds
- **JWT Authentication**: 30-day token expiration
- **Protected Routes**: Middleware-based authentication
- **CORS Enabled**: Cross-origin requests supported
- **Input Validation**: Email format and required fields
- **Environment Variables**: Sensitive data in .env

## 🎨 Frontend Integration

The frontend uses axios for API calls with:
- Automatic token management
- Request interceptors for auth headers
- Error handling
- LocalStorage for token persistence

### Using the Auth Service

```javascript
import { authAPI } from './services/api';

// Signup
const userData = await authAPI.signup({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  password: 'password123'
});

// Login
const loginData = await authAPI.login({
  email: 'john@example.com',
  password: 'password123'
});

// Get current user
const user = await authAPI.getMe();

// Logout
authAPI.logout();

// Check if authenticated
const isAuth = authAPI.isAuthenticated();
```

## 📝 Notes

- Make sure MongoDB is running before starting the backend
- Update JWT_SECRET in .env for production
- Token is stored in localStorage on successful login/signup
- Password must be at least 6 characters
- Email must be unique and valid format

## 🛠️ Tech Stack

**Backend:**
- Express.js - Web framework
- MongoDB + Mongoose - Database
- JWT - Authentication
- bcryptjs - Password hashing
- CORS - Cross-origin support
- dotenv - Environment management

**Frontend:**
- React - UI framework
- Axios - HTTP client
- Vite - Build tool
- Lucide React - Icons
