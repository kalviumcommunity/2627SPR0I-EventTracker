# EventSync – Product Requirements Document (PRD)

---

## 1. Product Overview

**EventSync** is a web application designed to simplify volunteer coordination and duty management during campus events. It provides event organisers and volunteers with a centralized platform to create event boards, distribute responsibilities, track task progress, and communicate through real-time messaging.

Organisers can create boards, invite volunteers using unique invitation codes, assign duties, manage task details, and monitor progress. Volunteers can join boards, view their assigned duties, and submit progress updates. Board members can also communicate through a shared real-time chat.

- **Product Name:** EventSync
- **Product Type:** Web Application
- **Target Environment:** Campus Events
- **Version:** MVP 1.0

## 2. Business Problem Statement

During campus events, organisers often coordinate volunteer responsibilities through multiple messaging platforms and personal conversations. This makes it difficult to identify incomplete duties, confirm task ownership, monitor progress, and keep all participants informed.

EventSync addresses this problem by providing a centralized platform where organisers can create event boards, assign responsibilities, track progress, and communicate with volunteers.

- **Goal:** Centralize event duty management, progress tracking, and volunteer communication.
- **Primary Users:** Campus event organisers.
- **Secondary Users:** Volunteers participating in campus events.
- **Success Criteria:** Organisers can efficiently manage event duties and monitor progress, while volunteers can access their assigned responsibilities, submit updates, and communicate with other board members.

## 3. Stakeholder & User Identification

### Stakeholder Roles

| Stakeholder | Role |
|---|---|
| Event Organisers | Create boards, assign duties, manage tasks, monitor progress, and communicate with volunteers. |
| Volunteers | Join boards, view assigned duties, submit progress updates, and communicate with board members. |
| Project Developers | Develop and maintain the application. |
| Event Coordinator | Reviews and approves the application. |

### User Identification and Roles

- Users authenticate through Google OAuth.
- The backend verifies the user's Google identity.
- After successful authentication, the backend issues a JWT for authenticated application access.
- Users do not create a separate password or select a role during registration.
- After authentication, the dashboard provides two primary actions: **Create a Board** and **Join a Board**.
- Users who create boards become organisers of those boards.
- Users who join boards become volunteers on those boards.
- Roles are assigned per board rather than being permanent global user roles.
- Every user has a unique PostgreSQL-generated UUID.
- Google account information is associated with the corresponding application user record.
- The same Google account must not create duplicate application accounts.

**Authentication Scope:** Google OAuth is used for user authentication. The backend verifies Google credentials using `google-auth-library` and issues a JWT to authenticate subsequent application requests. Protected REST API routes and Socket.IO connections validate the JWT before granting access.

## 4. Business Impact

- **Operational Impact:** Centralizes event responsibilities and reduces the need to coordinate duties through multiple conversations.
- **User Impact:** Gives volunteers clear responsibilities and organisers better visibility into task completion.
- **Communication Impact:** Provides real-time communication between members of an event board.
- **Progress Monitoring:** Maintains a history of volunteer progress updates, allowing organisers to review task development.
- **Reliability Impact:** Stores application information in PostgreSQL with persistent database storage.

## 5. Product Objectives

### Primary Objectives

- Centralize event duty assignments.
- Allow organisers to create boards and invite volunteers.
- Allow volunteers to join boards using invitation codes.
- Enable organisers to create, edit, delete, and assign duties.
- Allow assigned volunteers to submit progress updates for their duties.
- Maintain a history of duty progress updates.
- Help organisers monitor duty completion.
- Enable real-time communication between board members.
- Maintain application information using persistent database storage.
- Enforce authentication and role-based access control.

### Expected Outcomes

- Organisers can view and manage all duties on their boards.
- Volunteers can access their assigned responsibilities.
- Only volunteers assigned to a particular duty can submit progress updates for that duty.
- Organisers can view the latest saved duty information and progress history.
- Board members can exchange messages in real time.
- Chat messages and progress updates remain available through PostgreSQL storage.
- Board information remains available after application restarts when the PostgreSQL data volume is retained.

## 6. Data Requirements

### Categories of Information

- **User Information:** Unique user ID, name, email address, Google account identifier, and profile picture.
- **Board Information:** Board ID, name, event date, location, creator ID, invitation code, and creation timestamp.
- **Membership Information:** Board ID, user ID, board-level role, and membership timestamp.
- **Duty Information:** Duty ID, board ID, title, description, assigned volunteer ID, creator ID, due date, status, priority, and timestamps.
- **Progress Update Information:** Update ID, duty ID, user ID, progress status, comment, and creation timestamp.
- **Chat Message Information:** Message ID, board ID, sender ID, message content, and creation timestamp.
- **Authentication Information:** JWT-based authentication credentials and application user identification.

### Storage and Security

- **Database:** PostgreSQL 17.
- **Database Driver:** `pg` (node-postgres).
- **Authentication Provider:** Google OAuth.
- **Authentication Verification:** `google-auth-library`.
- **Application Authentication:** JSON Web Tokens (JWT) using `jsonwebtoken`.
- **API Communication:** REST APIs.
- **Real-Time Communication:** Socket.IO.
- **Data Validation:** Backend validation for user inputs, invitation codes, duty assignments, dates, statuses, priorities, progress updates, and chat messages.
- **Access Control:** Backend authentication and authorization checks restrict operations according to board membership, assigned duty ownership, and organiser permissions.
- **Data Security:** Database credentials and application secrets are stored in environment variables.

### Unique User Identification Rules

- Every registered user receives a unique PostgreSQL UUID.
- Google account identifiers are associated with application user records.
- User IDs are used to associate users with boards, memberships, assigned duties, progress updates, and chat messages.
- Two users may have the same name, but their unique IDs distinguish their accounts.

### Relational Database Design

| Table | Purpose |
|---|---|
| `users` | Stores user details and Google account association. |
| `boards` | Stores board details, creator information, and invitation codes. |
| `board_members` | Connects users with boards and stores their board-level roles. |
| `duties` | Stores duties, assignments, descriptions, statuses, priorities, and timestamps. |
| `duty_updates` | Stores progress updates submitted for duties, including status, comments, and timestamps. |
| `board_messages` | Stores messages exchanged between members of a board. |

Relationships are maintained using PostgreSQL UUID keys and foreign-key constraints. A user can participate in multiple boards, with a separate role for each board.

## 7. KPIs and Success Metrics

| Metric | Success Measure |
|---|---|
| User Authentication | Users can authenticate through Google OAuth and receive valid JWT credentials. |
| User Access | Protected functionality is accessible only to authenticated users. |
| Board Creation | Organisers can successfully create boards. |
| Board Joining | Users can join boards using valid invitation codes. |
| Duty Management | Organisers can create, edit, delete, and assign duties. |
| Duty Progress Tracking | Assigned volunteers can submit progress updates for their duties. |
| Progress History | Previous progress updates remain available for review. |
| Role-Based Access | Users can perform only operations permitted by their board role and duty assignment. |
| Real-Time Communication | Board members can exchange messages through Socket.IO. |
| Message Persistence | Chat messages remain available after refreshing or reopening the application. |
| Data Persistence | Saved information remains available after restarts when the PostgreSQL volume is retained. |

## 8. User Stories and Acceptance Criteria

### US-01: User Authentication

**As a** user, **I want to** log in using my Google account **so that** I can securely access the application without creating a separate password.

**Acceptance Criteria:**

- Users can authenticate using Google OAuth.
- The backend verifies the Google authentication result.
- The system finds or creates the corresponding application user in PostgreSQL.
- Every application user receives a unique PostgreSQL UUID.
- Users do not need a separate email/password registration flow.
- Users do not select an organiser or volunteer role during registration.
- The backend issues a JWT after successful authentication.
- Protected API routes validate the JWT before granting access.
- Socket.IO connections require valid authentication.
- Unauthenticated users cannot access protected functionality.
- Users can log out of the application.

### US-02: Board Management

**As an** organiser, **I want to** create boards and invite volunteers **so that** event responsibilities can be managed centrally.

**Acceptance Criteria:**

- Authenticated users can create boards.
- A user who creates a board becomes its organiser.
- Each board receives a unique invitation code.
- Other authenticated users can join using valid invitation codes.
- Invalid invitation codes are rejected.
- Users who join boards become volunteers on those boards.
- Board membership and roles are stored in PostgreSQL.
- Only authorized board members can view a board.
- Users can view board information and its associated duties according to their membership permissions.

### US-03: Duty Assignment and Management

**As an** organiser, **I want to** create duties and assign volunteers **so that** responsibilities are clearly distributed.

**Acceptance Criteria:**

- Organisers can create duties on boards they organize.
- Organisers can assign duties to volunteers who belong to the same board.
- Each duty has one assigned volunteer in the MVP.
- Duty details include title, description, due date, status, and priority.
- Organisers can edit all duty fields.
- Organisers can change the volunteer assigned to a duty.
- Organisers can delete duties from their boards.
- Volunteers cannot create or delete duties.
- Volunteers cannot modify restricted duty details such as the title, due date, priority, or assigned volunteer.
- Duty information is stored in PostgreSQL.

### US-04: Duty Progress Tracking

**As an** assigned volunteer, **I want to** submit progress updates for my assigned duties **so that** organisers can monitor the work being completed.

**Acceptance Criteria:**

- Volunteers can view duties belonging to boards they have joined.
- Only the volunteer assigned to a duty can submit progress updates for that duty.
- Volunteers cannot submit progress updates for duties assigned to other volunteers.
- Progress updates include a status and a written comment.
- Available statuses are `Pending`, `In Progress`, and `Completed`.
- Each submitted update is stored in PostgreSQL.
- Previous updates are retained as progress history rather than being replaced by a single latest comment.
- Each progress update is associated with the duty and the user who submitted it.
- Organisers can view progress updates and the history of duties on their boards.
- Organisers can edit the duty itself, but progress submissions are restricted to the assigned volunteer.

### US-05: Board Monitoring

**As an** organiser, **I want to** view all duties and their progress **so that** I can monitor event responsibilities.

**Acceptance Criteria:**

- Organisers can view duties on their boards.
- Organisers can see assigned volunteers and duty details.
- Organisers can view the latest saved duty information.
- Organisers can view progress updates and comments submitted by assigned volunteers.
- Organisers can identify pending, in-progress, and completed duties.
- Authorized board members can view duties belonging to their boards.

### US-06: Real-Time Board Communication

**As a** board member, **I want to** communicate with other members through a real-time chat **so that** event-related coordination can happen in one place.

**Acceptance Criteria:**

- Each board has a shared board-level chat.
- Organisers and volunteers who belong to the board can access its chat.
- Users must be authenticated before establishing a Socket.IO connection.
- Only members of a board can join its chat room.
- Users can send and receive messages in real time.
- New messages are broadcast to connected members of the respective board.
- Messages include sender information, message content, and a timestamp.
- Chat messages are stored in PostgreSQL.
- Users can retrieve previous messages when opening the chat.
- The application retrieves the latest 50 messages for a board.
- Users who are not members of a board cannot access its chat history or send messages to that board.
- Message content is validated before being saved.

### US-07: Data Availability

**As a** user, **I want to** access saved event information after application restarts **so that** my work is not lost.

**Acceptance Criteria:**

- Board and duty information is retrieved from PostgreSQL.
- Progress update history is retrieved from PostgreSQL.
- Board chat messages are retrieved from PostgreSQL.
- Users can access information permitted by their board membership.
- Application and database container restarts do not erase saved information when the existing PostgreSQL volume is retained.
- Authentication is validated using JWT credentials.

## 9. Feature Scope

### In Scope – MVP 1.0

- Google OAuth authentication.
- Google account-based user identification.
- PostgreSQL UUID-based user identification.
- JWT-based application authentication.
- Protected REST API endpoints.
- Board creation.
- Unique invitation code generation.
- Joining boards using invitation codes.
- Board membership management.
- Organiser and volunteer permissions based on board membership.
- Duty creation and volunteer assignment.
- Duty editing and deletion by organisers.
- Duty progress updates by assigned volunteers.
- Progress comments and status tracking.
- Persistent duty progress history.
- Organiser access to duty progress history.
- Centralized event duty board.
- Real-time board-level chat using Socket.IO.
- Authenticated Socket.IO connections.
- Board membership verification for chat access.
- Persistent chat message storage in PostgreSQL.
- Retrieval of recent chat messages.
- PostgreSQL relational data storage.
- Dockerized PostgreSQL development database with persistent storage.
- Backend health check for server and database connectivity.

### Out of Scope – MVP 1.0

- AI-based duty assignment.
- Automated notifications.
- Volunteer attendance tracking.
- Payment management.
- Advanced analytics.
- Automated scheduling.
- Dedicated mobile application.
- File attachments in chat.
- Multiple volunteers assigned to a single duty.
- Separate email/password authentication.
- Application-managed password storage and hashing.
- Voice and video calling.
- Typing indicators and online presence.
- Advanced chat features such as message reactions and file sharing.
- Duty soft deletion or archival history.
- Optimistic concurrency control.

**MVP Scope:** EventSync focuses on board-based event management, organiser-controlled duty management, assigned-volunteer progress submissions, persistent progress history, and real-time communication between board members.

## 10. Application Workflow

1. A user opens EventSync.
2. The user selects Google login.
3. Google OAuth authenticates the user.
4. The backend verifies the Google authentication result.
5. The system finds or creates the corresponding user record in PostgreSQL.
6. The backend generates a JWT for authenticated application access.
7. The user is redirected to the dashboard.
8. The dashboard displays **Create a Board** and **Join a Board**.
9. A user who creates a board becomes its organiser.
10. The system generates a unique invitation code.
11. Other authenticated users can join using the invitation code and become volunteers.
12. The organiser creates duties and assigns them to board volunteers.
13. The organiser can edit or delete duties and manage task assignments.
14. Volunteers view their assigned duties.
15. The volunteer assigned to a duty submits progress updates containing a status and comment.
16. Progress updates are stored in PostgreSQL and retained as a history.
17. The organiser monitors duty information and reviews progress history.
18. Board members open the shared board chat to communicate.
19. Socket.IO enables real-time message delivery between connected board members.
20. Chat messages are saved in PostgreSQL and can be retrieved when the chat is reopened.
21. Board, membership, duty, progress update, and chat message information is stored in PostgreSQL.

## 11. Technical Workflow

### Application Architecture

- **Frontend:** React application built with Vite.
- **Backend:** Node.js with Express.js.
- **Database:** PostgreSQL 17.
- **Database Driver:** `pg` (node-postgres).
- **Authentication Provider:** Google OAuth.
- **Authentication Verification:** `google-auth-library`.
- **Application Authentication:** JSON Web Tokens (JWT).
- **JWT Library:** `jsonwebtoken`.
- **API Communication:** REST APIs.
- **Real-Time Communication:** Socket.IO.
- **Containerization:** Docker and Docker Compose for the local PostgreSQL development database and backend application.

### Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 17 |
| Database Driver | `pg` |
| Authentication | Google OAuth |
| Google Authentication Verification | `google-auth-library` |
| Token-Based Authentication | JSON Web Tokens (JWT) |
| JWT Library | `jsonwebtoken` |
| API Communication | REST APIs |
| Real-Time Communication | Socket.IO |
| Real-Time Client | `socket.io-client` |
| Containerization | Docker |
| Service Orchestration | Docker Compose |

### API Requirements

The backend provides REST APIs for:

- Google OAuth authentication and authenticated user access.
- JWT-based authentication.
- Board creation and retrieval.
- Joining boards using invitation codes.
- Board details and membership retrieval.
- Duty creation and assignment.
- Duty listing and individual duty retrieval.
- Duty editing and deletion.
- Duty progress update submission.
- Duty progress history retrieval.
- Board chat message history retrieval.

The APIs enforce authentication, input validation, and board ownership, membership, or duty assignment permissions.

### Real-Time Communication Requirements

Socket.IO is integrated with the existing Node.js HTTP server.

The chat system supports:

- Authenticated Socket.IO connections using JWT.
- Joining a board-specific chat room after membership verification.
- Leaving a board chat room.
- Sending messages to a board chat.
- Broadcasting saved messages to connected members of the same board.
- Validating that a sender is still a member of the board before saving a message.
- Disconnecting clients when their Socket.IO connection ends.

The application uses board-specific rooms so that messages are delivered only to members connected to the corresponding board chat.

### Authentication and Authorization

- Users authenticate through Google OAuth.
- The backend verifies the Google authentication result.
- Application accounts are associated with Google identities.
- Each user is identified internally using a PostgreSQL UUID.
- The backend issues JWT credentials after successful authentication.
- Protected REST API operations require valid authentication.
- Socket.IO connections are authenticated using JWT.
- Organisers can manage duties on boards they organize.
- Organisers can create, edit, assign, and delete duties on their boards.
- Volunteers can access boards they have joined.
- Volunteers can submit progress updates only for duties assigned to them.
- Organisers can view duty progress and update history.
- Only board members can access the board's chat.
- Unauthorized operations return appropriate error responses.

### Database Design and Relationships

PostgreSQL is the primary relational database for EventSync.

**Tables:**

- `users`: Stores application user information and Google account association.
- `boards`: Stores board details, creator IDs, invitation codes, dates, locations, and timestamps.
- `board_members`: Stores board membership and board-level roles.
- `duties`: Stores duty details, assigned volunteer IDs, creator IDs, due dates, statuses, priorities, and timestamps.
- `duty_updates`: Stores progress update history, including the duty ID, submitting user ID, status, comment, and creation timestamp.
- `board_messages`: Stores board chat messages, including board ID, sender ID, message content, and creation timestamp.

**Relationships:**

- A user can create multiple boards.
- A board has one creator/organiser.
- A user can join multiple boards.
- `board_members` connects users and boards and stores each user's role for that board.
- A board can contain multiple duties.
- Each duty belongs to one board and is assigned to one volunteer who belongs to that board.
- A duty can have multiple progress updates.
- Each progress update belongs to a specific duty and is associated with the user who submitted it.
- A board can contain multiple chat messages.
- Each chat message belongs to a specific board and is associated with its sender.
- User and board references use PostgreSQL UUIDs and foreign-key relationships.

### Database Connection and Persistence

- The backend connects to PostgreSQL using a connection pool from `pg`.
- Database connection details are supplied through environment variables.
- PostgreSQL runs in Docker during local development.
- Docker Compose manages the PostgreSQL and backend services.
- A named Docker volume stores PostgreSQL data persistently.
- Restarting the database container does not erase saved data when the existing volume is retained.
- Database credentials and application secrets are stored in environment variables.

### Dockerization

- PostgreSQL runs using the official PostgreSQL Docker image.
- Docker Compose manages the PostgreSQL and backend services.
- A named Docker volume provides persistent database storage.
- Environment variables configure database credentials and connection details.
- The backend connects using its configured database connection string.
- The backend exposes a `/health` endpoint to verify server and database connectivity.
- The backend application is containerized using Docker.

**Current Development Setup:** PostgreSQL and the backend can run through Docker Compose during local development. The frontend can be run separately using the Vite development server. The frontend and backend are also configured for deployment using Vercel and Render respectively.

**Data Persistence Requirement:** The PostgreSQL named volume must be retained to preserve saved data. Removing the volume will delete the stored database data.

### Application Health Checks

The backend exposes a `/health` endpoint to verify that the Express server can communicate with PostgreSQL.

- The endpoint executes a database query to confirm connectivity.
- A healthy response is returned when the database connection is available.
- An unhealthy response is returned when the database connection is unavailable.

Health checks verify service availability and database connectivity; they do not replace full application workflow testing.

## 12. Risks, Security, and Assumptions

### Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Internet connectivity issues | Internet access is required for Google authentication. |
| Database data loss | Use a persistent PostgreSQL named volume. |
| Unauthorized board access | Enforce JWT authentication and membership checks. |
| Unauthorized duty modification | Restrict duty management operations to organisers. |
| Unauthorized progress updates | Allow only the assigned volunteer to submit progress updates for a duty. |
| Unauthorized chat access | Verify JWT authentication and board membership before allowing chat access. |
| Incorrect duty updates | Validate progress statuses and comments on the backend. |
| Duplicate user identification | Use unique PostgreSQL UUIDs and Google account association. |
| Invalid user input | Validate input on the backend. |
| Database connection failure | Use connection error handling and health checks. |
| Exposed credentials | Store secrets in environment variables. |
| Invalid or expired JWT | Validate JWT credentials before granting access. |
| Message delivery issues | Use Socket.IO connection handling and PostgreSQL message persistence. |

### Assumptions

- Users access the application through a web browser.
- Users authenticate through Google accounts.
- Users choose between creating and joining boards after authentication.
- Board creators act as organisers.
- Board joiners act as volunteers.
- Roles are specific to individual boards.
- Each duty has one assigned volunteer.
- Three duty statuses are sufficient for the MVP.
- Organisers can edit all duty fields and manage assignments.
- Assigned volunteers can submit progress updates only for their own duties.
- Progress updates include a status and comment.
- Organisers can view progress history but do not submit progress updates on behalf of volunteers.
- All authorized board members can view duties belonging to their boards.
- All board members can access the shared board chat.
- Internet connectivity is available.
- The PostgreSQL named volume is retained to preserve local database data.

## 13. Basic Wireframe Plan

The interface prioritizes simplicity, clear duty ownership, easy progress tracking, and accessible communication.

**Main Screens:**

- Google Login Page
- Dashboard Page
- Create Board Page
- Join Board Page
- Board Details Page
- Create Duty Interface
- Duty Details Page
- Edit Duty Interface
- Duty Progress History Interface
- Board Chat Interface

## 14. Dependencies

- Node.js and npm.
- React.js and Vite.
- Express.js.
- PostgreSQL 17.
- `pg` for database connectivity.
- `jsonwebtoken` for JWT generation and verification.
- `google-auth-library` for Google authentication verification.
- Google OAuth configuration.
- Socket.IO for real-time backend communication.
- `socket.io-client` for frontend real-time communication.
- Docker and Docker Compose.
- Environment variables for application configuration.
- Persistent PostgreSQL storage.
- Internet connectivity.

## 15. Delivery and Release Plan

### Team Responsibilities and Delivery Timeline

| Week | Development Area | Responsible Member | Assigned Tasks |
|---|---|---|---|
| 1st Week | Backend API Development | Yohan | Authentication functionality |
| 1st Week | Backend API Development | Ain | Board management functionality |
| 1st Week | Backend API Development | Rishitha | Duty management functionality |
| 2nd Week | Frontend Development | Yohan | Google Login Page |
| 2nd Week | Frontend Development | Ain | Dashboard, Create Board, and Join Board pages |
| 2nd Week | Frontend Development | Rishitha | Board Details, Create Duty, Duty Details, and duty update interfaces |
| 3rd Week | Database Design and Integration | Project Team | PostgreSQL schema design, relationships, and backend integration |
| 4th Week | Docker and Environment Configuration | Project Team | PostgreSQL Docker service, persistent volume, and environment configuration |
| 5th Week | Application Integration and Delivery | Project Team | Integration testing and final deployment preparation |
| Additional Development | Progress Tracking and Communication | Project Team | Duty progress history and real-time board chat implementation |

### Delivery Approach

**Phase 1 – Application Development**

- Develop backend functionality.
- Build frontend pages.
- Implement Google OAuth.
- Implement JWT-based authentication.
- Design PostgreSQL tables and relationships.
- Implement UUID-based user identification.
- Implement board-level roles and permissions.
- Connect frontend, backend, and database.
- Implement duty management and assignment functionality.

**Phase 2 – Progress Tracking and Communication**

- Implement duty progress updates.
- Restrict progress submissions to assigned volunteers.
- Store progress history in PostgreSQL.
- Enable organisers to review duty progress history.
- Integrate Socket.IO with the backend.
- Implement authenticated board chat connections.
- Verify board membership before granting chat access.
- Store chat messages in PostgreSQL.
- Integrate the real-time chat interface into the frontend.

**Phase 3 – Database Containerization**

- Configure PostgreSQL using Docker.
- Configure Docker Compose.
- Configure persistent PostgreSQL storage.
- Set up environment variables.
- Verify database startup and connectivity.
- Test data persistence after container restarts.
- Containerize the backend application.

**Phase 4 – Integration and Final Delivery**

- Integrate all application components.
- Verify main workflows through the frontend.
- Test organiser and volunteer permissions.
- Test Google authentication and JWT validation.
- Test board creation and joining.
- Test duty creation, assignment, editing, and deletion.
- Test progress updates and progress history.
- Test real-time chat between board members.
- Verify PostgreSQL data persistence.
- Prepare final deployment.

### Validation and Demonstration

The team will validate:

- Google OAuth authentication.
- JWT generation and verification.
- User identification.
- Dashboard access.
- Board creation.
- Invitation code generation and joining.
- Board and member visibility.
- Duty creation and assignment.
- Duty editing and deletion by organisers.
- Progress updates by assigned volunteers.
- Prevention of progress updates by unauthorized volunteers.
- Progress history retrieval.
- Access restrictions for unauthorized users.
- Real-time chat message delivery.
- Chat history retrieval.
- Board membership restrictions for chat access.
- PostgreSQL connectivity and health checks.
- Data persistence after database container restarts.

### Expected Deliverables

- Working EventSync web application.
- Frontend and backend source code.
- PostgreSQL database schema and integration.
- REST API implementation.
- Google OAuth authentication.
- JWT-based authentication.
- Board management and invitation code functionality.
- Duty management and assignment functionality.
- Duty progress tracking and update history.
- Real-time board chat using Socket.IO.
- Persistent chat message storage.
- Docker Compose configuration.
- Persistent database storage configuration.
- Backend health check.
- README with setup and execution instructions.

## 16. Final Acceptance Criteria

The MVP will be considered ready for release when:

- Users can authenticate through Google OAuth.
- The backend generates and verifies JWT credentials.
- Every application user receives a unique PostgreSQL UUID.
- Google accounts are associated with application user records.
- Users can create boards and become organisers.
- Organisers can invite volunteers through unique invitation codes.
- Volunteers can join boards using invitation codes.
- Board membership and roles are stored correctly.
- Organisers can create, edit, and delete duties on their boards.
- Organisers can assign duties to volunteers belonging to the respective board.
- Volunteers can view duties on boards they have joined.
- Only assigned volunteers can submit progress updates for their duties.
- Progress updates contain a status and comment.
- Progress updates are stored and retained as history in PostgreSQL.
- Organisers can view the progress history of duties on their boards.
- Volunteers cannot modify restricted duty fields or submit updates for duties assigned to other volunteers.
- Organisers can monitor the latest saved duty information.
- Authenticated board members can access the shared board chat.
- Board members can send and receive chat messages in real time through Socket.IO.
- Chat messages are stored in PostgreSQL and can be retrieved later.
- Unauthorized users cannot access or modify restricted information.
- The backend communicates successfully with PostgreSQL.
- PostgreSQL runs with persistent storage through the configured Docker volume.
- Saved information remains available after application and database container restarts when the existing volume is retained.
- Authentication, board management, duty management, progress tracking, real-time chat, and permissions work correctly through the frontend.

---

**Final Product Scope:** EventSync is a centralized campus event coordination and volunteer management application that simplifies event board creation, volunteer assignments, duty management, progress tracking, and communication through Google OAuth authentication, JWT-based authorization, board-level permissions, PostgreSQL relational data storage, persistent progress history, and real-time messaging using Socket.IO.