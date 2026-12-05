import { Router } from "express";
import { UserRoles, UserRoleEnum } from "../utils/constants.js";
import {
  addAttachment,
  getAttachmentsByTaskId,
  getAttachmentsByProjectId,
  getDownloadableAttachmentById,
  getAttachmentsDetailsById,
  deleteAttachmentById,
} from "../controller/attachment.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import { uploadAttachmentValidator } from "../validators/main.validator.js";
import { upload } from "../middleware/multer.middleware.js";
import { verifyJWT, roleBaseAccess } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/:projectId/t/attachments")
  .get(roleBaseAccess(UserRoles), getAttachmentsByProjectId);

router
  .route("/:projectId/t/:taskId/attachments")
  .get(roleBaseAccess(UserRoles), getAttachmentsByTaskId)
  .post(
    roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]),
    upload.array("attachment", 20),
    uploadAttachmentValidator(),
    validateReq,
    addAttachment,
  );

router
  .route("/:projectId/t/:taskId/attachments/:attachmentId")
  .get(roleBaseAccess(UserRoles), getAttachmentsDetailsById)
  .delete(
    roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]),
    deleteAttachmentById,
  );

router
  .route("/:projectId/t/:taskId/attachments/:attachmentId/download")
  .get(roleBaseAccess(UserRoles), getDownloadableAttachmentById);

export default router;
