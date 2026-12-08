export const UserRoleEnum = {
  ADMIN: 'admin',
  PROJECT_ADMIN: 'project_admin',
  MEMBER: 'member',
};

export const UserRoles = Object.values(UserRoleEnum);

export const TaskStatusEnum = {
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
};

export const TaskStatuses = Object.values(TaskStatusEnum);

export const genderEnum = {
  MALE: 'male',
  FEMALE: 'female',
  OTHER: 'other',
}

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