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

To restart the services after changes:

```bash
docker compose --env-file backend/.env up --build -d
```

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

[http://localhost:5000/health](http://localhost:5000/health)

The health endpoint checks the backend and its PostgreSQL connection.

### 6. Start the Frontend

Open a separate terminal in the project root:

```bash
npm install
npm run dev
```

Open the application at:

[http://localhost:5173](http://localhost:5173)

## Docker Compose Commands

| Command | Description |
|---|---|
| `docker compose --env-file backend/.env up --build -d` | Build and start services |
| `docker compose --env-file backend/.env ps` | Check service status |
| `docker compose --env-file backend/.env logs -f` | View service logs |
| `docker compose --env-file backend/.env logs -f app` | View backend logs |
| `docker compose --env-file backend/.env down` | Stop and remove containers |
| `docker compose --env-file backend/.env down -v` | Stop containers and delete the database volume |

**Note:** PostgreSQL data is stored in the named Docker volume `postgres_data`. This preserves data when containers are stopped or removed. The `down -v` command permanently removes that volume and its stored database data.

The database initialization script runs automatically when PostgreSQL initializes a new, empty data directory.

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

## Backend Image Optimization

The optimized backend Docker image measured **272 MB**, compared with **294 MB** for the previous Dockerfile on the same Docker Engine version.

The optimization uses a Node.js Alpine runtime, installs only production dependencies, and excludes unnecessary files from the build context and final image.

These are local Docker image sizes, not compressed download sizes or pull-time measurements. A classmate's pull duration has not been measured.

## Environment and Security

- Store runtime secrets such as `DATABASE_URL` and `JWT_SECRET` in environment variables, not in source code.
- Keep `backend/.env` out of Git and use `backend/.env.example` for placeholder configuration.
- Google OAuth client IDs are identifiers, not secrets, but should still be configured appropriately for the application.
- Use GitHub Actions secrets only for credentials required by CI workflows.
- If a secret has been committed, treat it as exposed and rotate or revoke it. Removing it from the latest commit does not remove it from Git history.

## Test-Gated Image Publishing

The `Build and Publish EventTracker Image` workflow runs the backend test suite for pull requests to `main` and pushes to `feature/pipeline-image`. Its `build-and-push` job declares `needs: test` and runs only for pushes, so a failed test job prevents publishing and pull requests never publish an image.

This workflow does not gate the live Render deployment. The repository does not define a Render deploy job, and the Render auto-deploy and GitHub branch-protection settings have not been verified here. A direct push or a host-side auto-deploy may therefore bypass this workflow; verify those settings before claiming the live release is protected. A green run after tests pass does not demonstrate what happens when a test fails.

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

**Live Demo:** Add your deployed application URL here.

## Project Documentation

Refer to the `Docs/` directory for project-related documentation, workflow guidance, and team coordination resources.

## License

This project is developed as part of an academic project.