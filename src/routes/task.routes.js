import { Router } from "express";
import { UserRoles, UserRoleEnum } from "../utils/constants.js";
import {
  getTasks,
  getTaskById,
  CreateTask,
  updateTask,
  deleteTask,
  UpdateStatus,
} from "../controller/task.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import {
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
} from "../validators/main.validator.js";
import { verifyJWT, roleBaseAccess } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/:projectId")
  .get(roleBaseAccess(UserRoles), getTasks)
  .post(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), createTaskValidator(), validateReq, CreateTask);

router
  .route("/:projectId/t/:taskId")
    .get(roleBaseAccess(UserRoles), getTaskById)
    .put(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), updateTaskValidator(), validateReq, updateTask)
    .delete(roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]), deleteTask);

router
  .route("/:projectId/t/:taskId/status")
  .patch(
    roleBaseAccess(UserRoles),
    updateTaskStatusValidator(),
    validateReq,
    UpdateStatus,
  );


export default router