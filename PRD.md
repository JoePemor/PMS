# Product Requirements Document (PRD)

## Project Camp Backend

### 1. Product Overview

**Product Name:** Project Camp Backend  
**Version:** 1.0.0  
**Product Type:** Backend API for Project Management System

Project Camp Backend is a RESTful API service designed to support collaborative project management. The system enables teams to organize projects, manage tasks with subtasks, maintain project notes, and handle user authentication with role-based access control.

### 2. Target Users

- **Project Administrators:** Create and manage projects, assign roles, oversee all project activities
- **Project Admins:** Manage tasks and project content within assigned projects
- **Team Members:** View projects, update task completion status, access project information

### 3. Core Features

#### 3.1 User Authentication & Authorization

- **User Registration:** Account creation with email verification
- **User Login:** Secure authentication with JWT tokens
- **Password Management:** Change password, forgot/reset password functionality
- **Email Verification:** Account verification via email tokens
- **Token Management:** Access token refresh mechanism
- **Role-Based Access Control:** Three-tier permission system (Admin, Project Admin, Member)

#### 3.2 Project Management

- **Project Creation:** Create new projects with name and description
- **Project Listing:** View all projects user has access to with member count
- **Project Details:** Access individual project information
- **Project Updates:** Modify project information (Admin only)
- **Project Deletion:** Remove projects (Admin only)

#### 3.3 Team Member Management

- **Member Addition:** Invite users to projects via email
- **Member Listing:** View all project team members
- **Role Management:** Update member roles within projects (Admin only)
- **Member Removal:** Remove team members from projects (Admin only)

#### 3.4 Task Management

- **Task Creation:** Create tasks with title, description, and assignee
- **Task Listing:** View all tasks within a project
- **Task Details:** Access individual task information
- **Task Updates:** Modify task information and status
- **Task Deletion:** Remove tasks from projects
- **File Attachments:** Support for multiple file attachments on tasks
- **Task Assignment:** Assign tasks to specific team members
- **Status Tracking:** Three-state status system (Todo, In Progress, Done)

#### 3.5 Subtask Management

- **Subtask Creation:** Add subtasks to existing tasks
- **Subtask Updates:** Modify subtask details and completion status
- **Subtask Deletion:** Remove subtasks (Admin/Project Admin only)
- **Member Completion:** Allow members to mark subtasks as complete
- **subtask Details:** Access individual subtask information

#### 3.6 Project Notes

- **Note Creation:** Add notes to projects (Admin only)
- **Note Listing:** View all project notes
- **Note Details:** Access individual note content
- **Note Updates:** Modify existing notes (Admin only)
- **Note Deletion:** Remove notes (Admin only)

#### 3.7 System Health

- **Health Check:** API endpoint for system status monitoring

#### 3.8 Attachment Management

- **Attachment Upload:** Allow users to upload one or multiple files to existing tasks
- **Attachment Records:** Store attachment metadata independently, with each attachment linked to its associated task
- **Attachment Retrieval:** Allow authorized project members to view and access task attachments
- **Individual Attachment Deletion:** Allow authorized users to delete specific attachments without affecting other files
- **Task Attachment Cleanup:** Automatically remove associated attachments when a task is deleted
- **Project Attachment Cleanup:** Remove attachments associated with all project tasks when a project is deleted
- **File Validation:** Enforce supported file types and a maximum file size of 5 MB per file
- **Upload Tracking:** Record the original filename, file size, MIME type, uploader, and upload timestamp for each attachment

#### 3.9 User Profiles

- **Profile Updates:** Allow authenticated users to update their avatar, username, bio, and age etc.
- **Own Profile:** View the authenticated user's profile information.
- **User Profile Details:** View another user's profile by their user ID, subject to role-based access and privacy restrictions.
- **User Projects:** View all projects the authenticated user belongs to.

#### 3.10 Notification Management

- **Notification Generation:**** Automatically generate notifications when relevant project activities occur, including task assignments, task updates, task deletions, subtask completion, project member changes, and user mentions.
- **Event-Driven Processing:** Use an event-driven architecture to handle notification generation. Existing controllers should emit events after successful operations, while dedicated event listeners process those events and trigger notification creation.
- **Notification Persistence:** Store generated notifications in the database, including the recipient, actor, associated project, notification type, event, relevant resource references, message, and read status.
- **Notification Types:** Categorize notifications by the resource involved, including Task, Subtask, Project, Note, and Member.
- **Notification Events:** Identify the action that triggered a notification, including Assigned, Updated, Deleted, Completed, Mentioned, Added, and Removed.
- **Notification Retrieval:** Allow authenticated users to retrieve their notifications, including read and unread notifications, with pagination support.
- **Unread Notification Count:** Allow authenticated users to retrieve the total number of their unread notifications.
- **Notification Read Status:** Allow users to mark their own notifications as read and record the time the notification was read.
- **Notification Deletion:** Allow users to delete their own notifications without affecting other users' notification records.
- **Notification Ownership:** Ensure users can only retrieve, update, or delete notifications belonging to their authenticated account.
- **Recipient Validation:** Validate notification recipients against the relevant project membership and authorization rules before generating project-related notifications.
- **Message Generation:** Generate notification messages on the backend using trusted application data rather than accepting arbitrary notification messages from clients.
- **Notification Exclusions:** Prevent users from receiving notifications for actions they performed themselves, unless a specific notification event requires otherwise.

#### 3.11 Connection Management

- **Connection Requests:** Allow authenticated users to send connection requests to other registered users.
- **Request Retrieval:** Allow users to view connection requests they have sent and requests they have received.
- **Request Acceptance:** Allow recipients to accept incoming connection requests and establish a connection.
- **Request Decline:** Allow recipients to decline incoming connection requests.
- **Request Cancellation:** Allow requesters to cancel their pending connection requests.
- **Connection Status:** Maintain connection request statuses, including Pending, Accepted, Declined, and Cancelled.
- **Connection Privacy:** Restrict access to user profile information and associated project information according to the connection status and configured profile visibility rules.
- **Connection Authorization:** Ensure users cannot accept, decline, or cancel connection requests that do not belong to them.
- **Duplicate Request Prevention:** Prevent duplicate pending connection requests between the same users and prevent users from sending connection requests to themselves.
- **Connection-Based Collaboration:** Allow connected users to access permitted profile information and make use of connection-based collaboration features, including adding eligible users to projects.

### 4. Technical Specifications

#### 4.1 API Endpoints Structure

**Authentication Routes** (`/api/v1/auth/`)

- `POST /register` - User registration
- `POST /login` - User authentication
- `POST /logout` - User logout (secured)
- `GET /current-user` - Get current user info (secured)
- `POST /change-password` - Change user password (secured)
- `POST /refresh-token` - Refresh access token
- `GET /verify-email/:verificationToken` - Email verification
- `POST /forgot-password` - Request password reset
- `POST /reset-password/:resetToken` - Reset forgotten password
- `POST /resend-email-verification` - Resend verification email (secured)

**Project Routes** (`/api/v1/projects/`)

- `GET /` - List user projects (secured)
- `POST /` - Create project (secured)
- `GET /:projectId` - Get project details (secured, role-based)
- `PUT /:projectId` - Update project (secured, Admin only)
- `DELETE /:projectId` - Delete project (secured, Admin only)

**ProjectMember Routes** (`/api/v1/projectmember/`)

- `GET /:projectId/members` - List project members (secured)
- `POST /:projectId/members` - Add project member (secured, Admin only)
- `PUT /:projectId/members/:userId` - Update member role (secured, Admin only)
- `DELETE /:projectId/members/:userId` - Remove member (secured, Admin only)

**Task Routes** (`/api/v1/tasks/`)

- `GET /:projectId` - List project tasks (secured, role-based)
- `POST /:projectId` - Create task (secured, Admin/Project Admin)
- `PATCH /:projectId/t/:taskId/status` - Update task status only (secured, Admin/Project Admin)
- `GET /:projectId/t/:taskId` - Get task details (secured, role-based)
- `PUT /:projectId/t/:taskId` - Update task (secured, Admin/Project Admin)
- `DELETE /:projectId/t/:taskId` - Delete task (secured, Admin/Project Admin)

**Subtask Routes** (`/api/v1/subtasks/`)

- `GET /:projectId/t/:taskId` - get list subtask (secured, role-based)
- `POST /:projectId/t/:taskId/subtasks` - Create subtask (secured, Admin/Project Admin)
- `GET /:projectId/t/:taskId/st/:subTaskId` - get subtask detail (secured, role-based)
- `PUT /:projectId/t/:taskId/st/:subTaskId` - Update subtask (secured, role-based)
- `DELETE /:projectId/t/:taskId/st/:subTaskId` - Delete subtask (secured, Admin/Project Admin)

**Task Attachment Routes** (`/api/v1/attachments/`)

- `GET /:projectId/t/:taskId/attachments/:attachmentId` — Retrieve individual attachment details and its authorized file-access information (secured, role-based),
- `GET /:projectId/t/:taskId/attachments/:attachmentId/download` — Retrieve individual attachment downloadable files and its authorized file-access information (secured, role-based),
- `DELETE /:projectId/t/:taskId/attachments/:attachmentId` — Delete an individual task attachment (secured, Admin/Project Admin),
- `GET /:projectId/t/:taskId/attachments` — Retrieve list of attachment that matches taskId,then give details and its authorized file-access information (secured, role-based),
- `POST /:projectId/t/:taskId/attachments` — post up to 20 task attachment (secured, Admin/Project Admin),
- `GET /:projectId/t/attachments` — Retrieve list of attachment that matches projectId,then give details and its authorized file-access information (secured, role-based),

**Note Routes** (`/api/v1/notes/`)

- `POST /:projectId` - Create note (secured, Admin only)
- `GET /:projectId` - Get a list of note (secured, role-based)
- `GET /:projectId/n/:noteId` - Get note details (secured, role-based)
- `PUT /:projectId/n/:noteId` - Update note (secured, Admin only)
- `DELETE /:projectId/n/:noteId` - Delete note (secured, Admin only)

_**User Routes**_ (`/api/v1/users/`)

- `PATCH /avatar `- Update user avatar (secured, authenticated user only)
- `PATCH /username` - Update username (secured, authenticated user only)
- `PATCH /bio` - Update user bio (secured, authenticated user only)
- `PATCH /age` - Update user age (secured, authenticated user only)
- `GET /me`- Get current user's profile (secured)
- `POST /:userId`- Get user profile by ID and username or email (secured, role/privacy-based)
- `PATCH /gender` - Update user gender (secured, authenticated user only)
- `PATCH /chat-app-link` - Update user chat application link (secured, authenticated user only)

**Notification Routes** (`/api/v1/notifications/`)

- `GET /` - Retrieve authenticated user's notifications with pagination support (secured, authenticated user only).
- `GET /unread-count` - Retrieve the total number of unread notifications belonging to the authenticated user (secured).
- `PATCH /:notificationId` - Update notification read status and record the read timestamp (secured, notification owner only).
- `DELETE /:notificationId` - Delete an individual notification belonging to the authenticated user (secured, notification owner only).

**Connection Routes** (`/api/v1/connections/`)

- `POST /:userId/request` - Send a connection request to another user (secured, authenticated user only).
- `GET /requests/sent` - Retrieve connection requests sent by the authenticated user (secured).
- `GET /requests/received` - Retrieve connection requests received by the authenticated user (secured).
- `PATCH /:requestId/accept` - Accept an incoming connection request (secured, request recipient only).
- `PATCH /:requestId/decline` - Decline an incoming connection request (secured, request recipient only).
- `PATCH /:requestId/cancel` - Cancel an outgoing pending connection request (secured, request requester only).
- `GET /` - Retrieve the authenticated user's accepted connections (secured).
- 

**Health Check** (`/api/v1/healthcheck/`)

- `GET /` - System health status

#### 4.2 Permission Matrix

| Feature                    | Admin | Project Admin | Member |
| -------------------------- | ----- | ------------- | ------ |
| Create Project             | ✓     | ✗             | ✗      |
| Update/Delete Project      | ✓     | ✗             | ✗      |
| Manage Project Members     | ✓     | ✗             | ✗      |
| Create/Update/Delete Tasks | ✓     | ✓             | ✗      |
| View Tasks                 | ✓     | ✓             | ✓      |
| Update Subtask Status      | ✓     | ✓             | ✓      |
| Create/Delete Subtasks     | ✓     | ✓             | ✗      |
| Create/Update/Delete Notes | ✓     | ✗             | ✗      |
| View Notes                 | ✓     | ✓             | ✓      |
| Retrieve Own Notifications | ✓ | ✓ | ✓ |
| View Own Unread Notification Count | ✓ | ✓ | ✓ |
| Update Own Notification Read Status | ✓ | ✓ | ✓ |
| Delete Own Notifications | ✓ | ✓ | ✓ |
| Generate Project Notifications | ✓ | ✓ | ✓ |
| Send Connection Requests | ✓ | ✓ | ✓ |
| Accept/Decline Received Requests | ✓ | ✓ | ✓ |
| Cancel Sent Requests | ✓ | ✓ | ✓ |
| View Accepted Connections | ✓ | ✓ | ✓ |


#### 4.3 Data Models

**User Roles:**

- `admin` - Full system access
- `project_admin` - Project-level administrative access
- `member` - Basic project member access

**Task Status:**

- `todo` - Task not started
- `in_progress` - Task currently being worked on
- `done` - Task completed

**Notification Types:**

- `task` - Notifications related to project tasks
- `subtask` - Notifications related to project subtasks
- `project` - Notifications related to project activities
- `note` - Notifications related to project notes
- `member` - Notifications related to project membership activities

**Notification Events:**

- `assigned` - A resource has been assigned to a user
- `updated` - An existing resource has been modified
- `deleted` - A resource has been deleted
- `completed` - A task or subtask has been completed
- `mentioned` - A user has been mentioned in project content
- `added` - A user or resource has been added
- `removed` - A user or resource has been removed

**Notification Status:**

- `isRead` - Boolean value indicating whether a notification has been read
- `readAt` - Timestamp indicating when a notification was marked as read

**Connection Request Status:**

- `pending` - Connection request has been sent and is awaiting a response
- `accepted` - Connection request has been accepted
- `declined` - Connection request has been declined
- `cancelled` - Connection request has been cancelled by the requester

### 5. Security Features

- JWT-based authentication with refresh tokens
- Role-based authorization middleware
- Input validation on all endpoints
- Email verification for account security
- Secure password reset functionality
- File upload security with Multer middleware
- CORS configuration for cross-origin requests
- Notification ownership validation to prevent unauthorized access to other users' notifications
- Backend recipient validation to ensure project-related notifications are only generated for eligible users
- Event-driven notification processing to separate notification generation from HTTP request handling
- Connection request authorization to prevent unauthorized request acceptance, rejection, or cancellation
- Connection-based profile access restrictions to protect user information and project visibility
- Duplicate connection request prevention and self-connection request validation

### 6. File Management

- Support for multiple file attachments on tasks
- Files stored in public/images directory
- File metadata tracking (URL, MIME type, size)
- Secure file upload handling

### 7. Success Criteria

- Secure user authentication and authorization system
- Complete project lifecycle management
- Hierarchical task and subtask organization
- Role-based access control implementation
- File attachment capability for enhanced collaboration
- Email notification system for user verification and password reset
- Comprehensive API documentation through endpoint structure
