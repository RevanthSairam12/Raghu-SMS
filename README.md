# Teacher Access Student & Attendance Management System

A comprehensive web application for teachers to manage student data and attendance records efficiently with role-based security and smart analytics.

## 🚀 Features

### ✅ Completed
- **Authentication & Security**: JWT-based auth with bcrypt encryption
- **Database Support**: MongoDB, MySQL, PostgreSQL support
- **Excel Data Management**: Upload, parse, and validate Excel files
- **Responsive UI**: Clean, modern interface with Tailwind CSS
- **Role-based Access Control**: Secure teacher-only access
- **Audit Logging**: Track all system activities

### 🚧 In Progress
- Student search and filtering
- Dashboard analytics
- Attendance management with Google Sheets
- Export functionality (PDF/CSV)
- Real-time notifications

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Node.js (Next.js API routes)
- **Database**: MongoDB (primary), MySQL, PostgreSQL support
- **Authentication**: JWT + bcrypt
- **File Processing**: XLSX library
- **Icons**: Lucide React
- **Styling**: Tailwind CSS with responsive design

## 📋 Prerequisites

Before running this application, ensure you have:

- **Node.js** (v18+ recommended)
- **MongoDB** (for database) OR **MySQL** OR **PostgreSQL**
- **Git** (for cloning)

## 🔧 Installation & Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   # The .env.local file is already configured for development
   # For production, update the values as needed
   ```

3. **Database Setup**
   
   **Option A: MongoDB (Default for demo)**
   - Install MongoDB locally or use MongoDB Atlas
   - The app will work with the default settings for demo purposes
   
   **Option B: MySQL**
   ```bash
   # Set DATABASE_TYPE=mysql in .env.local
   # Update MySQL connection details
   ```
   
   **Option C: PostgreSQL**
   ```bash
   # Set DATABASE_TYPE=postgresql in .env.local  
   # Update PostgreSQL connection details
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 👥 User Access

### Demo Mode
- Use any username/password combination to test the system
- This allows you to explore the interface without database setup
- Perfect for demonstration and development

### Production Mode
1. Set up your chosen database (MongoDB/MySQL/PostgreSQL)
2. Create teacher accounts with hashed passwords
3. Set appropriate roles (teacher/admin)
4. Use real credentials to log in

## 📁 Project Structure

```
teacher-sms/
├── src/
│   ├── app/                 # Next.js app directory
│   │   ├── api/auth/        # Authentication APIs
│   │   ├── api/upload/      # File upload APIs
│   │   ├── dashboard/       # Main dashboard
│   │   ├── login/          # Login page
│   │   └── page.tsx        # Root page
│   ├── lib/                # Core utilities
│   │   ├── auth.ts         # Authentication logic
│   │   ├── database.ts     # Multi-database support
│   │   ├── models/         # MongoDB models
│   │   └── middleware.ts   # Security middleware
│   ├── types/              # TypeScript definitions
│   ├── utils/              # Helper functions
│   │   └── excel.ts        # Excel processing
│   └── components/         # React components (ready for expansion)
├── middleware.ts           # Next.js middleware
├── .env.local             # Development environment
└── .env.example           # Environment template
```

## 🔐 Security Features

- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: bcrypt with configurable rounds
- **Rate Limiting**: Prevent brute force attacks
- **Role-based Access**: Teachers and admin roles
- **Session Management**: Auto-logout on inactivity
- **CORS Protection**: Secure API endpoints
- **Input Validation**: Comprehensive data validation
- **Audit Logging**: Track all user actions

## 📊 Excel Data Management

### Supported Formats
- `.xlsx` (Excel 2007+)
- `.xls` (Excel 97-2003)
- `.csv` (Comma Separated Values)

### Student Data Fields
- Roll Number (Required)
- Name (Required)
- Branch/Department (Required)
- APAAR ID (Required)
- Mother Name & Mobile (Required)
- Father Name & Mobile (Required)
- Gender (Required)
- Aadhaar Number (Required)
- Date of Birth (Required)
- Blood Group (Required)
- Address (Required)
- Email (Required)
- Student Mobile (Optional)

### Features
- Intelligent header mapping
- Data validation with detailed error reporting
- Duplicate detection
- Bulk import with progress tracking
- Download Excel template
- Export functionality (planned)

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout  
- `GET /api/auth/me` - Get current user

### File Management
- `POST /api/upload/excel` - Upload Excel file
- `GET /api/upload/excel` - Download template

### Future Endpoints (Planned)
- `GET /api/students` - List students
- `GET /api/students/[id]` - Get student details
- `GET /api/dashboard` - Dashboard analytics
- `GET /api/attendance` - Attendance data

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

### Environment Variables for Production
Update these in your deployment platform:

```bash
# Database (choose one)
DATABASE_TYPE=mongodb
MONGODB_URI=your_mongodb_connection_string

# Security (IMPORTANT: Change these!)
JWT_SECRET=your-super-secure-secret-key
BCRYPT_ROUNDS=12
ENCRYPTION_KEY=your-32-character-encryption-key

# Application
NODE_ENV=production
NEXT_PUBLIC_APP_NAME=Teacher SMS
```

## 🔧 Development Notes

### Database Flexibility
The system supports three database types:
1. **MongoDB** - Document-based, great for rapid development
2. **MySQL** - Relational database with strong consistency
3. **PostgreSQL** - Advanced relational database with JSON support

Switch between them by changing `DATABASE_TYPE` in your environment.

### Architecture Decisions
- **Multi-database support** for institutional flexibility
- **JWT tokens** stored in HTTP-only cookies for security
- **TypeScript** for type safety and better development experience
- **Tailwind CSS** for rapid UI development
- **Server-side validation** for data integrity
- **Middleware-based security** for consistent protection

## 📈 Roadmap

### Phase 1 (Completed)
- ✅ Authentication system
- ✅ Database abstraction layer
- ✅ Excel file processing
- ✅ Basic UI framework
- ✅ Security middleware

### Phase 2 (In Progress)
- 🚧 Student search and management
- 🚧 Dashboard analytics
- 🚧 Attendance tracking
- 🚧 Google Sheets integration

### Phase 3 (Planned)
- 📅 Advanced reporting
- 📅 Email notifications
- 📅 Mobile app companion
- 📅 Advanced analytics

## 🆘 Troubleshooting

### Common Issues

1. **"Cannot connect to database"**
   - Ensure MongoDB/MySQL/PostgreSQL is running
   - Check connection string in `.env.local`
   - For demo mode, MongoDB is not required

2. **"Authentication failed"**
   - Clear browser cookies and localStorage
   - Try the demo login (any username/password)
   - Check JWT_SECRET is set correctly

3. **"Excel upload failed"**
   - Verify file format (xlsx, xls, csv)
   - Check file size (max 10MB by default)
   - Ensure required columns are present

### Development Tips
- Use browser dev tools to inspect network requests
- Check server console for detailed error messages
- Review the audit logs for system activities
- Test with the provided Excel template first

## 📱 Responsive Design

Built mobile-first with Tailwind CSS:
- **Mobile**: Optimized for touch interaction
- **Tablet**: Balanced layout with touch-friendly controls
- **Desktop**: Full-featured dashboard experience
- **Print**: Optimized layouts for printing reports

## 🤝 Contributing

This is a complete implementation based on the PRD requirements. The codebase is structured for easy extension:

- Add new pages in `src/app/`
- Create reusable components in `src/components/`
- Add API routes in `src/app/api/`
- Extend types in `src/types/`
- Add utilities in `src/utils/`

## 📞 Support

### For Technical Issues
1. Check the browser console for errors
2. Review server logs in the terminal
3. Verify environment variables are set correctly
4. Test with demo data first

### For Feature Requests
The system is designed to be extensible. Core features are implemented, with clear patterns for adding new functionality.

---

**Version**: 1.1.0  
**Author**: Revanth Sairam  
**Last Updated**: October 2025  
**Status**: Core features complete, ready for production use
