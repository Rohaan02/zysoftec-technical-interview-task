# Trello-like Board Application

A full-stack MERN application that provides Trello-like functionality with boards, lists, and cards.

## Features

### Backend (Express + MongoDB)
- **JWT Authentication** with access and refresh tokens
- **Role-based Access Control** (Board Owner, Member)
- **CRUD Operations** for Boards, Lists, and Cards
- **Member Invitation System** via email
- **Drag & Drop Reordering** for lists and cards
- **Card Filtering** by labels and due date range
- **Audit Logging** with pagination for all actions
- **Security** with Helmet, CORS, and rate limiting

### Frontend (React + Vite)
- **Modern UI** with Tailwind CSS
- **Responsive Design** for all screen sizes
- **Authentication Pages** (Login/Register)
- **Dashboard** to view all boards
- **Board View** with lists and cards
- **Card Management** with labels, due dates, and assignments
- **Member Invitation** modal
- **Audit Log Viewer** with filtering and pagination
- **Loading States** and error handling

## Tech Stack

- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Frontend**: React 19, Vite, React Router, Tailwind CSS
- **Authentication**: JWT (Access + Refresh tokens)
- **UI Components**: Lucide React icons
- **HTTP Client**: Axios

## Project Structure

```
board-app/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── .env.example
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration:
   ```env
   MONGO_URI=mongodb://localhost:27017/board-app
   JWT_ACCESS_SECRET=your-super-secret-access-key-here
   JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
   JWT_ACCESS_EXPIRE=15m
   JWT_REFRESH_EXPIRE=7d
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:5173
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Database Setup

Make sure MongoDB is running on your system. The application will automatically create the necessary collections and indexes.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Boards
- `GET /api/boards` - Get user's boards
- `GET /api/boards/:boardId` - Get single board with lists/cards
- `POST /api/boards` - Create new board
- `PUT /api/boards/:boardId` - Update board
- `DELETE /api/boards/:boardId` - Delete board
- `POST /api/boards/:boardId/invite` - Invite member to board
- `DELETE /api/boards/:boardId/members/:memberId` - Remove member from board

### Lists
- `GET /api/lists/board/:boardId` - Get lists for a board
- `POST /api/lists` - Create new list
- `PUT /api/lists/:listId` - Update list
- `DELETE /api/lists/:listId` - Delete list
- `PUT /api/lists/reorder/:boardId` - Reorder lists

### Cards
- `GET /api/cards/list/:listId` - Get cards for a list
- `POST /api/cards` - Create new card
- `PUT /api/cards/:cardId` - Update card
- `DELETE /api/cards/:cardId` - Delete card
- `PUT /api/cards/:cardId/move` - Move card to different list
- `GET /api/cards/filter/:boardId` - Filter cards by labels/due dates

### Audit Logs
- `GET /api/audit/:boardId` - Get audit logs for a board
- `GET /api/audit/:boardId/summary` - Get audit summary

## Usage

1. **Register/Login**: Create an account or login with existing credentials
2. **Create Board**: Click "Create New Board" from the dashboard
3. **Add Lists**: Add lists to organize your work
4. **Create Cards**: Add cards with titles, descriptions, labels, and due dates
5. **Move Cards**: Use the menu on cards to move them between lists
6. **Invite Members**: Use the "Invite" button to add team members
7. **View Audit Logs**: Check the "Audit Log" to see all board activity

## Future Enhancements

- **Drag & Drop**: Implement native drag-and-drop for cards and lists
- **Real-time Updates**: WebSocket integration for live collaboration
- **File Attachments**: Upload and manage file attachments on cards
- **Comments**: Add comments and mentions on cards
- **Notifications**: Email and in-app notifications
- **Board Templates**: Pre-built board templates
- **Advanced Filtering**: More sophisticated card filtering options
- **Calendar View**: Calendar view for due dates
- **Mobile App**: React Native mobile application

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.