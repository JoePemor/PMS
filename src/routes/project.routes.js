import { Router } from "express";
import { UserRoles, UserRoleEnum } from "../utils/constants.js";
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../controller/project.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import {
  createProjectValidator,
} from "../validators/main.validator.js";
import { verifyJWT, roleBaseAccess } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/")
  .get(getProjects)
  .post(createProjectValidator(), validateReq, createProject);

router
  .route("/:projectId")
  .get(roleBaseAccess(UserRoles), getProjectById)
  .put(
    roleBaseAccess([UserRoleEnum.ADMIN]),
    updateProject,
  )
  .delete(roleBaseAccess([UserRoleEnum.ADMIN]), deleteProject);

export default router
