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

#### 4.3 Data Models

**User Roles:**

- `admin` - Full system access
- `project_admin` - Project-level administrative access
- `member` - Basic project member access

**Task Status:**

- `todo` - Task not started
- `in_progress` - Task currently being worked on
- `done` - Task completed

### 5. Security Features

- JWT-based authentication with refresh tokens
- Role-based authorization middleware
- Input validation on all endpoints
- Email verification for account security
- Secure password reset functionality
- File upload security with Multer middleware
- CORS configuration for cross-origin requests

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
