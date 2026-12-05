import { Router } from "express";
import { UserRoles, UserRoleEnum } from "../utils/constants.js";
import {
  createSubTask,
  getSubTaskById,
  getSubTask,
  updateSubTask,
  deleteSubTask,
} from "../controller/subtask.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import {
  createSubTaskValidator,
  updateSubTaskValidator,
} from "../validators/main.validator.js";
import { verifyJWT, roleBaseAccess } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
    .route("/:projectId/t/:taskId")
    .get(roleBaseAccess(UserRoles), getSubTask)

router
    .route("/:projectId/t/:taskId/subtasks")
    .post(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), createSubTaskValidator(), validateReq, createSubTask);

router
    .route("/:projectId/t/:taskId/st/:subTaskId")
    .get(roleBaseAccess(UserRoles), getSubTaskById)
    .put(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), updateSubTaskValidator(), validateReq, updateSubTask)
    .delete(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), deleteSubTask);

export default router;
