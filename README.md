# College Leave Management System

A comprehensive leave management system built with Node.js, Express.js, and React.js that supports three roles: Student, Advisor (Faculty), and HOD (Head of Department). All data is stored using JSON files without any database dependency.

## Features

### Authentication System
- **Student Login**: Register Number/Email + Password
- **Advisor Login**: Faculty ID/Email + Password  
- **HOD Login**: Faculty ID/Email + Password
- JWT-based authentication with bcrypt password hashing
- Role-based access control

### Leave Workflow
- **Student** applies for leave
- **Advisor** reviews and approves/rejects
- **HOD** provides final approval/rejection
- Status flow: Pending -> Advisor Approved -> HOD Approved (Final) / Rejected

### Student Features
- Apply for leave (Sick, Casual, Emergency)
- Upload supporting documents (optional)
- View leave history
- Track leave status
- Cancel pending requests
- Download leave history report

### Advisor Features
- View department leave requests
- Approve/reject with remarks
- Filter by status and date
- Search functionality

### HOD Features
- View department leave requests
- Final approval/rejection with remarks
- Analytics dashboard
- Download department reports
- Override advisor decisions

### UI Features
- Dark/Light mode toggle
- Responsive design (mobile + desktop)
- Status color indicators
- Modern UI with Tailwind CSS
- Real-time notifications

## Project Structure

```
DT/
|
|-- backend/
|   |-- data/
|   |   |-- users.json
|   |   |-- leaves.json
|   |-- middleware/
|   |   |-- auth.js
|   |-- routes/
|   |   |-- auth.js
|   |   |-- leaves.js
|   |-- utils/
|   |   |-- dataUtils.js
|   |-- uploads/
|   |-- package.json
|   |-- server.js
|
|-- frontend/
|   |-- public/
|   |   |-- index.html
|   |-- src/
|   |   |-- components/
|   |   |   |-- Login.js
|   |   |   |-- Register.js
|   |   |   |-- StudentDashboard.js
|   |   |   |-- AdvisorDashboard.js
|   |   |   |-- HODDashboard.js
|   |   |   |-- LeaveApplication.js
|   |   |   |-- LeaveHistory.js
|   |   |   |-- Layout.js
|   |   |   |-- ProtectedRoute.js
|   |   |-- contexts/
|   |   |   |-- AuthContext.js
|   |   |   |-- ThemeContext.js
|   |   |-- App.js
|   |   |-- index.css
|   |   |-- index.js
|   |-- package.json
|   |-- tailwind.config.js
|
|-- README.md
```

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Setup Instructions

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create uploads directory (mkdir uploads)
mkdir uploads

# Start the server
npm start
# or for development with auto-restart
npm run dev
```

The backend server will run on `http://localhost:5000`

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the React development server
npm start
```

The frontend will run on `http://localhost:3000`

### 3. Environment Variables (Optional)

Create a `.env` file in the backend directory:

```
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
NODE_ENV=development
```

Create a `.env` file in the frontend directory:

```
REACT_APP_API_URL=http://localhost:5000/api
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user info

### Leave Management
- `POST /api/leaves/apply` - Apply for leave (Student)
- `GET /api/leaves/my-leaves` - Get student's leave history
- `GET /api/leaves/department` - Get department leaves (Advisor/HOD)
- `PUT /api/leaves/advisor-action/:leaveId` - Advisor approval/rejection
- `PUT /api/leaves/hod-action/:leaveId` - HOD final approval/rejection
- `PUT /api/leaves/cancel/:leaveId` - Cancel leave request (Student)
- `GET /api/leaves/analytics` - Get analytics (HOD)

## Data Storage

The system uses JSON files for data persistence:

- `backend/data/users.json` - Stores user information
- `backend/data/leaves.json` - Stores leave applications

## Default Status Colors

- **Yellow** - Pending
- **Blue** - Advisor Approved
- **Green** - HOD Approved (Final)
- **Red** - Rejected

## User Roles and Permissions

### Student
- Can apply for leave
- Can view own leave history
- Can cancel pending requests
- Can upload supporting documents

### Advisor (Faculty)
- Can view department leave requests
- Can approve/reject with remarks
- Can search and filter requests

### HOD (Head of Department)
- Can view all department leave requests
- Can provide final approval/rejection
- Can access analytics
- Can download reports

## Security Features

- JWT token-based authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- File upload restrictions
- Rate limiting

## File Upload Support

- Supported formats: PDF, DOC, DOCX, JPG, PNG
- Maximum file size: 5MB
- Files stored in `backend/uploads/` directory

## Development Notes

- The system uses JSON files for simplicity and demonstration purposes
- For production, consider migrating to a proper database
- JWT secret should be changed in production
- File uploads should be handled with cloud storage in production

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure backend is running and CORS is properly configured
2. **Authentication Issues**: Check JWT secret and token expiration
3. **File Upload Issues**: Verify uploads directory exists and has proper permissions
4. **Port Conflicts**: Change ports if 3000 or 5000 are already in use

### Reset Data

To reset all data, delete the contents of:
- `backend/data/users.json` (replace with `[]`)
- `backend/data/leaves.json` (replace with `[]`)

## Technologies Used

### Backend
- Node.js
- Express.js
- JWT (jsonwebtoken)
- bcryptjs
- Multer (file uploads)
- Helmet (security)
- Express Rate Limit

### Frontend
- React.js
- React Router
- Axios
- Tailwind CSS
- Lucide React (icons)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For any issues or questions, please create an issue in the repository.
