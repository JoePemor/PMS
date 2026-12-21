import { body } from "express-validator";
import { TaskStatuses } from "../utils/constants.js";
import { UserRoleEnum } from "../utils/constants.js";
import { genderValues } from "../utils/constants.js";
import { chatPatternEnums } from "../utils/constants.js";

const userRegistrationValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("field is required")
      .isEmail()
      .withMessage("invalid email format"),
    body("phoneNumber")
      .trim()
      .notEmpty()
      .withMessage("field is required")
      .isNumeric()
      .withMessage("Phone number must contain only numbers")
      .isLength({ min: 10, max: 15 })
      .withMessage("Phone number must be between 10 and 15 digits"),
    body("username")
      .notEmpty()
      .withMessage("field is required")
      .isLength({ min: 3, max: 30 })
      .withMessage("username must be between 3 to 30 charaters long"),
    body("password")
      .notEmpty()
      .withMessage("field is required")
      .isLength({ min: 8 })
      .withMessage("password must be atleast 8 charaters long"),
  ];
};

const userLoginValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("field is required")
      .isEmail()
      .withMessage("invalid email format"),
    body("password").notEmpty().withMessage("field is required"),
  ];
};

const userChangeCurrentPasswordValidator = () => {
  return [
    body("oldPassword").notEmpty().withMessage("old password is required"),
    body("newPassword").notEmpty().withMessage("new password is required"),
  ];
};

const userForgotPasswordValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("field is required")
      .isEmail()
      .withMessage("invalid email format"),
  ];
};

const userResetForgotPasswordValidator = () => {
  return [
    body("newPassword").notEmpty().withMessage("new password is required"),
  ];
};

const createProjectValidator = () => {
  return [
    body("name")
      .isString()
      .withMessage("Project name must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Project name is required"),

    body("description")
      .optional({ checkFalsy: true })
      .isString()
      .withMessage("Project description must be a string")
      .bail()
      .trim(),
  ];
};

const addMembersToProjectValidator = () => {
  return [
    body("email")
      .isString()
      .withMessage("Email must be a string")
      .trim()
      .normalizeEmail()
      .isEmail()
      .withMessage("Please provide a valid email address")
      .notEmpty()
      .withMessage("Email is required"),

    body("role")
      .optional()
      .isIn([UserRoleEnum.MEMBER])
      .withMessage(
        `Role must be one of: ${Object.values(UserRoleEnum).join(", ")}`,
      ),
  ];
};

const createTaskValidator = () => {
  return [
    body().custom((value) => {
      const allowedFields = ["title", "description", "assignedTo", "status"];

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Request body must be a valid object");
      }

      const unexpectedFields = Object.keys(value).filter(
        (field) => !allowedFields.includes(field),
      );

      if (unexpectedFields.length) {
        throw new Error(`Unexpected fields: ${unexpectedFields.join(", ")}`);
      }

      return true;
    }),

    body("title")
      .isString()
      .withMessage("Task title must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Task title is required"),

    body("description")
      .optional()
      .isString()
      .withMessage("Task description must be a string")
      .bail()
      .trim(),

    body("assignedTo").isMongoId().withMessage("Invalid assignee ID"),

    body("status")
      .optional()
      .isString()
      .withMessage("Task status must be a string")
      .bail()
      .isIn(TaskStatuses)
      .withMessage(`Task status must be one of: ${TaskStatuses.join(", ")}`),
  ];
};

const updateTaskValidator = () => {
  return [
    body().custom((value) => {
      const allowedFields = ["title", "description", "assignedTo", "status"];

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Request body must be a valid object");
      }

      const fields = Object.keys(value);

      if (fields.length === 0) {
        throw new Error("Provide at least one field to update");
      }

      const unexpectedFields = fields.filter(
        (field) => !allowedFields.includes(field),
      );

      if (unexpectedFields.length) {
        throw new Error(`Unexpected fields: ${unexpectedFields.join(", ")}`);
      }

      return true;
    }),

    body("title")
      .optional()
      .isString()
      .withMessage("Task title must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Task title cannot be empty"),

    body("description")
      .optional()
      .isString()
      .withMessage("Task description must be a string")
      .bail()
      .trim(),

    body("assignedTo")
      .optional()
      .isMongoId()
      .withMessage("Invalid assignee ID"),

    body("status")
      .optional()
      .isString()
      .withMessage("Task status must be a string")
      .bail()
      .isIn(TaskStatuses)
      .withMessage(`Task status must be one of: ${TaskStatuses.join(", ")}`),
  ];
};

const updateTaskStatusValidator = () => {
  return [
    body().custom((value) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Request body must be a valid object");
      }

      const fields = Object.keys(value);

      if (fields.length !== 1 || fields[0] !== "status") {
        throw new Error("Only the status field is allowed");
      }

      return true;
    }),

    body("status")
      .isString()
      .withMessage("Task status must be a string")
      .bail()
      .isIn(TaskStatuses)
      .withMessage(`Task status must be one of: ${TaskStatuses.join(", ")}`),
  ];
};

const createSubTaskValidator = () => {
  return [
    body("title")
      .trim()
      .notEmpty()
      .withMessage("Subtask title is required")
      .isLength({ max: 150 })
      .withMessage("Subtask title cannot exceed 150 characters"),
  ];
};

const updateSubTaskValidator = () => {
  return [
    body("isCompleted")
      .optional()
      .isBoolean()
      .withMessage("isCompleted must be a boolean"),
  ];
};

const uploadAttachmentValidator = () => {
  return [
    body().custom((value, { req }) => {
      if (!req.files || req.files.length === 0) {
        throw new Error("Please upload at least one file");
      }

      return true;
    }),
  ];
};

const createNoteValidator = () => {
  return [
    body("content")
      .isString()
      .withMessage("Note content must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Note content is required"),
  ];
};

const updateNoteValidator = () => {
  return [
    body().custom((value) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Request body must be a valid object");
      }

      const fields = Object.keys(value);

      if (fields.length !== 1 || fields[0] !== "content") {
        throw new Error("Only the content field is allowed");
      }

      return true;
    }),

    body("content")
      .isString()
      .withMessage("Note content must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Note content cannot be empty"),
  ];
};

const editUsernameValidator = () => {
  return [
    body("username")
      .isString()
      .withMessage("Username must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Username is required")
      .bail()
      .isLength({ min: 3, max: 30 })
      .withMessage("Username must be between 3 and 30 characters"),
  ];
};

const updateBioValidator = () => {
  return [
    body("bio")
      .isString()
      .withMessage("Bio must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Bio cannot be empty")
      .bail()
      .isLength({ max: 250 })
      .withMessage("Bio cannot exceed 250 characters"),
  ];
};

const updateAgeValidator = () => {
  return [
    body("age")
      .notEmpty()
      .withMessage("Age is required")
      .bail()
      .isInt({ min: 1 })
      .withMessage("Age must be a positive integer")
      .bail()
      .toInt(),
  ];
};

const editGenderValidator = () => {
  return [
    body("gender")
      .isString()
      .withMessage("Gender must be a string")
      .bail()
      .isIn(genderValues)
      .withMessage(`Gender must be one of: ${genderValues.join(", ")}`),
  ];
};

const uploadAvatarValidator = () => {
  return [
    body().custom((value, { req }) => {
      if (!req.file) {
        throw new Error("Avatar file is required");
      }

      return true;
    }),
  ];
};

const getUserByDetailValidator = () => {
  return [
    body("email")
      .isString()
      .withMessage("Email must be a string")
      .trim()
      .normalizeEmail()
      .isEmail()
      .withMessage("Please provide a valid email address")
      .notEmpty()
      .withMessage("Email is required"),

    body("username")
      .isString()
      .withMessage("username must be a string")
      .trim()
      .optional(),

    body("projectId").trim().notEmpty().withMessage("projectId is required"),
  ];
};

const updateChatAppLinkValidator = () => {
  return [
    body().custom((value) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Request body must be a valid object");
      }

      const fields = Object.keys(value);

      if (fields.length !== 1 || fields[0] !== "chatUrl") {
        throw new Error("Only the chatUrl field is allowed");
      }

      return true;
    }),

    body("chatUrl")
      .isString()
      .withMessage("Chat URL must be a string")
      .bail()
      .trim()
      .notEmpty()
      .withMessage("Chat URL is required")
      .bail()
      .custom((value) => {
        const isValidUrl = Object.values(chatPatternEnums).some((pattern) =>
          pattern.test(value),
        );

        if (!isValidUrl) {
          throw new Error(
            "Please provide a valid WhatsApp, Telegram, or Snapchat link",
          );
        }

        return true;
      }),
  ];
};

export {
  userRegistrationValidator,
  userLoginValidator,
  userChangeCurrentPasswordValidator,
  userForgotPasswordValidator,
  userResetForgotPasswordValidator,
  createProjectValidator,
  addMembersToProjectValidator,
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
  createSubTaskValidator,
  updateSubTaskValidator,
  uploadAttachmentValidator,
  createNoteValidator,
  updateNoteValidator,
  editUsernameValidator,
  updateBioValidator,
  updateAgeValidator,
  editGenderValidator,
  uploadAvatarValidator,
  getUserByDetailValidator,
  updateChatAppLinkValidator,
};
