# EventSync

EventSync is a campus event volunteer coordination platform that helps organisers and volunteers manage event responsibilities in one place. Organisers can create event boards, assign duties, and monitor progress, while volunteers can join boards, manage their assigned responsibilities, and share progress updates. Real-time board chat keeps everyone connected and coordinated.

## Features

- **Google Authentication:** Secure sign-in using Google OAuth and JWT-based authentication.
- **Event Board Management:** Create boards and invite volunteers using unique invitation codes.
- **Role-Based Access:** Separate organiser and volunteer permissions at the board level.
- **Duty Management:** Organisers can create, assign, edit, and delete duties.
- **Progress Tracking:** Assigned volunteers can submit status updates with comments, creating a persistent progress history.
- **Real-Time Board Chat:** Board members can communicate through shared, real-time chat.
- **Persistent Storage:** PostgreSQL stores users, boards, memberships, duties, progress updates, and chat messages.

## Tech Stack

- **Frontend:** React 19, Vite, React Router
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Authentication:** Google OAuth, JWT
- **Real-Time Communication:** Socket.IO
- **Containerization:** Docker, Docker Compose

## Prerequisites

Make sure you have the following installed:

- Node.js and npm
- Docker Desktop
- Git

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/kalviumcommunity/2627SPR0I-EventTracker.git
cd 2627SPR0I-EventTracker
```

### 2. Configure Environment Variables

Create your backend environment file:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and configure the required values, including:

- PostgreSQL credentials and database name
- Database connection URL
- JWT secret
- Google OAuth client ID
- Frontend client URL

Do not commit your `.env` file or expose your credentials.

### 3. Start the Backend and Database

Run this command from the project root:

```bash
docker compose --env-file backend/.env up --build -d
```

This builds and starts both services:

- **app:** Runs the EventSync backend.
- **postgres:** Runs the PostgreSQL database.

The backend waits for PostgreSQL to become healthy before starting.

To apply the board chat migration to an existing database, if it has not already been applied:

```bash
docker exec -i 2627spr0i-eventtracker-postgres-1 psql -v ON_ERROR_STOP=1 -U eventtracker_user -d eventtracker < backend/migrations/003_create_board_messages.sql
```

### 4. Verify the Services

```bash
docker compose --env-file backend/.env ps
```

PostgreSQL should show a healthy status, and the backend should be running.

### 5. Test the Backend

Open the following endpoint:

http://localhost:5000/health

The health endpoint checks the backend and its PostgreSQL connection.

### 6. Start the Frontend

Open a separate terminal in the project root:

```bash
npm install
npm run dev
```

Open the application at:

http://localhost:5173

## Docker Compose Commands

Useful commands for managing the application:

```bash
# Start backend and database
docker compose --env-file backend/.env up --build -d

# Check service status
docker compose --env-file backend/.env ps

# View logs
docker compose --env-file backend/.env logs -f

# Stop services
docker compose --env-file backend/.env down
```

**Note:** PostgreSQL data is persisted using a named Docker volume. Use `docker compose --env-file backend/.env down -v` only when you intentionally want to delete the stored database data.

## Testing the Application

Verify the main application workflow:

1. Sign in using Google OAuth.
2. Create an event board as an organiser.
3. Copy the board's invitation code.
4. Join the board using another account.
5. Confirm that both users can access the shared board according to their roles.
6. Create a duty as the organiser and assign it to the volunteer.
7. Verify that the volunteer can view the assigned duty.
8. Submit a progress update with a status and comment as the assigned volunteer.
9. Confirm that the progress history is saved and visible to the organiser.
10. Verify that volunteers cannot edit restricted duty details or delete duties.
11. Test real-time messaging between board members.
12. Refresh and restart the application to verify that authentication and saved data persist.

## Project Structure

```text
EventSync/
├── backend/
│   ├── config/
│   ├── migrations/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── sockets/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   └── package.json
├── src/
├── docker-compose.yml
├── README.md
└── package.json
```

## Project Scope

EventSync focuses on simplifying campus event coordination through:

- Event board creation and volunteer onboarding.
- Role-based board membership and permissions.
- Duty assignment and management.
- Volunteer progress updates and progress history.
- Real-time communication between board members.
- Persistent PostgreSQL data storage.

Features such as AI-based volunteer assignment, automated notifications, attendance tracking, payment management, advanced analytics, and a dedicated mobile application are outside the current MVP scope.

## Demo Link

**Live Demo:** https://eventtracker-frontend-426m.onrender.com/

## Project Documentation

Refer to the `Docs/` directory for project-related documentation, workflow guidance, and team coordination resources.

## License

This project is developed as part of an academic project.
