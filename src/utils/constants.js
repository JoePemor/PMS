export const UserRoleEnum = {
  ADMIN: "admin",
  PROJECT_ADMIN: "project_admin",
  MEMBER: "member",
};

export const UserRoles = Object.values(UserRoleEnum);

export const TaskStatusEnum = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
};

export const TaskStatuses = Object.values(TaskStatusEnum);

export const genderEnum = {
  MALE: "male",
  FEMALE: "female",
  OTHER: "other",
};

export const genderValues = Object.values(genderEnum);

export const AllowedFileTypesEnum = {
  PDF: "application/pdf",
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  TXT: "text/plain",
  CSV: "text/csv",
};

export const AllowedFileTypes = Object.values(AllowedFileTypesEnum);

export const chatPatternEnums = {
  whatsApp:
    /^https?:\/\/(?:www\.)?(?:(?:api\.)?whatsapp\.com\/(?:send|channel\/[\w-]+)|wa\.me\/[\w+?=&-]+|chat\.whatsapp\.com\/[A-Za-z0-9]{20,24})\/?(?:\?.*)?$/i,
  telegram:
    /^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\/(?:joinchat\/)?[\w+\/-]+\/?(?:\?.*)?$/i,
  snapchat:
    /^https?:\/\/(?:www\.)?snapchat\.com\/(?:add|t|p)\/[\w.-]+\/?(?:\?.*)?$/i,
};

export const chatPattern = Object.values(chatPatternEnums);

export const notificationTypes = Object.freeze({
  TASK: "task",
  SUBTASK: "subtask",
  PROJECT: "project",
  NOTE: "note",
  MEMBER: "member",
});

export const notificationEvents = Object.freeze({
  ASSIGNED: "assigned",
  UPDATED: "updated",
  DELETED: "deleted",
  COMPLETED: "completed",
  MENTIONED: "mentioned",
  ADDED: "added",
  REMOVED: "removed",
});

export const connectionRequestStatusEnum = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  DECLINED: "declined",
  CANCELLED: "cancelled",
};

export const connectionRequestStatus = Object.values(connectionRequestStatusEnum);
