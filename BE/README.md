# WOWS CRM - Backend API

Backend Node.js + Express + MongoDB Atlas untuk WOWS CRM System

## Cấu Trúc Project

```
BE/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── models/                  # Mongoose schemas
│   ├── controllers/             # Business logic
│   ├── routes/                  # API routes
│   ├── middleware/              # Custom middleware
│   ├── utils/                   # Utility functions
│   └── server.js               # Express app entry point
├── .env                        # Environment variables
├── .gitignore
└── package.json
```

## Installation

1. **Install dependencies:**

   ```bash
   cd BE
   npm install
   ```

2. **Configure .env** (đã tạo sẵn):

   ```
   PORT=5000
   NODE_ENV=development
   DB_URI=mongodb+srv://tannguyen0916:nZ4Hchmi8q7U3OCd@ton.tjmgh.mongodb.net/wows-crm?retryWrites=true&w=majority
   DB_NAME=wows-crm
   ```

3. **Start server:**
   ```bash
   npm run dev    # Development with nodemon
   npm start      # Production
   ```

## API Endpoints

### Health Check

- `GET /api/health` - Check server status

### Authentication

- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Generic Table Operations (AppSheet Compatible)

#### POST /api/tables/{tableName}/Action

Replaces AppSheet API with same structure:

**Request Body:**

```json
{
  "Action": "Find|Add|Edit|Delete",
  "Properties": {
    "select": {},
    "Key": ["id"]
  },
  ...otherData
}
```

**Example - Find users:**

```bash
curl -X POST http://localhost:5000/api/tables/DSNV/Action \
  -H "Content-Type: application/json" \
  -d '{
    "Action": "Find",
    "Properties": {}
  }'
```

**Example - Add user:**

```bash
curl -X POST http://localhost:5000/api/tables/DSNV/Action \
  -H "Content-Type: application/json" \
  -d '{
    "Action": "Add",
    "username": "john",
    "password": "123456",
    "fullname": "John Doe"
  }'
```

### RESTful Endpoints

- `GET /api/tables/{tableName}` - Get all records
- `GET /api/tables/{tableName}/{id}` - Get single record
- `POST /api/tables/{tableName}` - Create record
- `PUT /api/tables/{tableName}/{id}` - Update record
- `DELETE /api/tables/{tableName}/{id}` - Delete record

## Supported Tables

| Table Name       | Model          | Description     |
| ---------------- | -------------- | --------------- |
| DSNV             | User           | Employees/Users |
| DSKH             | Customer       | Customers       |
| BAOGIA           | Quotation      | Quotations      |
| HOPDONG          | Contract       | Contracts       |
| HOADON_VAT       | Invoice        | Invoices        |
| LICHSU_THANHTOAN | PaymentHistory | Payment history |
| IMAGE            | Image          | Images/Files    |
| KEHOACH_CSKH     | CarePlan       | Care plans      |
| CD_PHONGBAN      | Department     | Departments     |
| CD_CHUCVU        | Position       | Positions/Roles |
| MENU_ICONS       | MenuItem       | Menu items      |

## Frontend Configuration

### Update config.js

```javascript
// src/config/config.js
const config = {
  // Switch to backend API
  get API_URL() {
    return "http://localhost:5000/api/tables";
  },
  // ... rest of config
};
```

### Update .env

```
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

## Switching from AppSheet to Backend

### Option 1: Direct replacement (Recommended)

The backend API is designed to be 100% compatible with AppSheet API structure.
Just update the API URL in config.js and it will work seamlessly.

### Option 2: Use new Backend API Client

Use the provided `backendApiClient.js` for more modern async/await syntax:

```javascript
import backendApiClient from "./utils/backendApiClient";

// Instead of:
await authUtils.apiRequest("DSNV", "Find", {});

// You can also use:
const users = await backendApiClient.getRecords("DSNV");
```

## Database Connection

- **Connection String:** MongoDB Atlas (provided in .env)
- **Database:** wows-crm
- **Collections:** Auto-created from Mongoose models

## Development Notes

1. **Password Hashing:** Currently using plain text. Implement bcrypt for production:

   ```bash
   npm install bcrypt
   ```

2. **Authentication:** Implement JWT tokens for production security:

   ```bash
   npm install jsonwebtoken
   ```

3. **Validation:** Add input validation using joi or express-validator:

   ```bash
   npm install express-validator
   ```

4. **File Upload:** For file uploads, integrate with Firebase Storage or AWS S3

## Production Deployment

1. Set `NODE_ENV=production`
2. Use environment variables for sensitive data
3. Implement proper error logging
4. Add request rate limiting
5. Set up HTTPS
6. Configure firewall/security groups

## Troubleshooting

- **MongoDB Connection Error:** Check DB_URI in .env
- **CORS Issues:** Update allowed origins in server.js
- **Port Already in Use:** Change PORT in .env or kill the process using port 5000

## Support

For issues or questions, check the MongoDB Atlas connection status and ensure all dependencies are installed.
