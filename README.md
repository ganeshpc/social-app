# SocialSnap - Social Media Application

A full-stack social media application where users can create accounts, post pictures, follow other users, and view posts from people they follow.

## 🚀 Features

### Phase 1 (Current)
- **User Authentication**: Register and login with secure password hashing
- **Post Creation**: Upload images with captions
- **Follow System**: Send follow requests, accept/reject requests
- **Private Feed**: Only see posts from users you follow (+ your own)
- **User Profiles**: View user profiles with follower/following counts
- **Responsive Design**: Works on desktop and mobile devices

### Tech Stack

**Backend:**
- Node.js with Express.js
- SQLite database (easily switchable to PostgreSQL/MySQL)
- JWT authentication
- Multer for file uploads
- Express Validator for input validation
- Helmet for security headers
- Rate limiting

**Frontend:**
- React 18
- React Router v6 for navigation
- Axios for API calls
- Context API for state management
- CSS with modern styling

## 📁 Project Structure

```
social-media-app/
├── backend/
│   ├── src/
│   │   ├── config/        # Database and multer configuration
│   │   ├── controllers/   # Request handlers
│   │   ├── middleware/    # Auth and error handling middleware
│   │   ├── models/        # Data models (User, Post)
│   │   ├── routes/        # API route definitions
│   │   ├── utils/         # Helper functions and validators
│   │   └── server.js      # Express app entry point
│   ├── seeds/             # Database seeding scripts
│   ├── uploads/           # Uploaded images directory
│   ├── .env               # Environment variables
│   └── package.json
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/    # Reusable UI components
    │   ├── context/       # React context (Auth)
    │   ├── hooks/         # Custom React hooks
    │   ├── pages/         # Page components
    │   ├── services/      # API service layer
    │   ├── utils/         # Helper functions
    │   ├── App.js         # Main app component
    │   └── index.js       # React entry point
    ├── .env               # Environment variables
    └── package.json
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Quick Start (Single Command)

```bash
# Install all dependencies and seed the database
npm run setup

# Start both backend and frontend
npm start
```

This will:
- Install dependencies for root, backend, and frontend
- Seed the database with sample users, posts, and follow relationships
- Start the backend on `http://localhost:5000`
- Start the frontend on `http://localhost:3000`

### Manual Setup

**Backend:**
```bash
cd backend
npm install
npm run seed  # Create sample data
npm start     # Start server on port 5000
```

**Frontend:**
```bash
cd frontend
npm install
npm start     # Start dev server on port 3000
```

## 🧪 Sample Users

After running the seed script, you can log in with these test accounts:

| Email | Password | Username | Posts |
|-------|----------|----------|-------|
| john@example.com | Password123 | johndoe | 3 |
| jane@example.com | Password123 | janesmith | 3 |
| mike@example.com | Password123 | mikeross | 2 |
| emily@example.com | Password123 | emilyjones | 4 |
| david@example.com | Password123 | davidwilson | 3 |

### Pre-configured Follow Relationships

| User | Following | Followers | Pending Requests |
|------|-----------|-----------|------------------|
| johndoe | janesmith, mikeross | janesmith, mikeross | emilyjones, davidwilson |
| janesmith | johndoe, emilyjones | johndoe, emilyjones | mikeross, davidwilson |
| mikeross | johndoe | johndoe | - |
| emilyjones | janesmith | janesmith | - |
| davidwilson | - | - | - |

💡 **Testing the Follow Feature:**
- Login as `johndoe` to see pending follow requests from Emily and David
- Login as `davidwilson` to see an empty feed (not following anyone)
- Accept/reject follow requests to test access control

## 📚 API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user profile |
| PUT | `/api/auth/me` | Update current user profile |

### Posts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts` | Get feed (own + followed users' posts) |
| GET | `/api/posts/:id` | Get single post (must follow author) |
| GET | `/api/posts/user/:userId` | Get user's posts (must follow) |
| POST | `/api/posts` | Create new post (multipart/form-data) |
| PUT | `/api/posts/:id` | Update post caption (owner only) |
| DELETE | `/api/posts/:id` | Delete post (owner only) |

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | Get all users |
| GET | `/api/users/:username` | Get user by username (includes follow status) |
| GET | `/api/users/id/:id` | Get user by ID |

### Follows

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/follows/:userId` | Send follow request |
| PUT | `/api/follows/:userId/accept` | Accept follow request |
| PUT | `/api/follows/:userId/reject` | Reject follow request |
| DELETE | `/api/follows/:userId` | Unfollow user or cancel request |
| DELETE | `/api/follows/:userId/remove` | Remove a follower |
| GET | `/api/follows/requests` | Get pending follow requests |
| GET | `/api/follows/counts` | Get follow counts |
| GET | `/api/follows/:userId/status` | Get follow status with user |
| GET | `/api/follows/:userId/followers` | Get user's followers |
| GET | `/api/follows/:userId/following` | Get users that user follows |

### Request/Response Examples

**Register:**
```json
POST /api/auth/register
{
  "username": "newuser",
  "email": "newuser@example.com",
  "password": "Password123",
  "displayName": "New User"
}
```

**Login:**
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "Password123"
}
```

**Create Post:**
```
POST /api/posts
Content-Type: multipart/form-data

image: [file]
caption: "My awesome post!"
```

## 🔒 Security Features

- Password hashing with bcrypt (12 rounds)
- JWT token authentication
- Input validation and sanitization
- Rate limiting (100 requests/15 min, 10 for auth)
- Helmet security headers
- CORS configuration
- File type validation for uploads
- SQL injection prevention

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (< 768px)

## 🚀 Production Deployment

### Backend
1. Set `NODE_ENV=production` in environment
2. Update `JWT_SECRET` with a strong secret
3. Configure your production database
4. Set up file storage (S3, etc.) for uploads
5. Enable HTTPS

### Frontend
1. Run `npm run build` to create production build
2. Serve the `build` folder with a static file server
3. Update API URLs in environment variables

## 🔮 Future Enhancements (Phase 2+)

- [x] ~~Follow/Unfollow users~~ ✅ Implemented!
- [ ] Like and comment on posts
- [ ] Direct messaging
- [ ] Notifications
- [ ] Search functionality
- [ ] Image filters and editing
- [ ] Stories feature
- [ ] Email verification
- [ ] Password reset
- [ ] Profile picture upload
- [ ] Post location tags
- [ ] Hashtags
- [ ] Explore page (discover users)

## 📄 License

MIT License