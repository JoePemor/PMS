import { Router } from "express";
import { UserRoles, UserRoleEnum } from "../utils/constants.js";
import {
  createNote,
  getNoteById,
  getNote,
  updateNote,
  deleteNote,
} from "../controller/note.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import {
  createNoteValidator,
  updateNoteValidator,
} from "../validators/main.validator.js";
import { verifyJWT, roleBaseAccess } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router
  .route("/:projectId")
  .get(roleBaseAccess(UserRoles), getNote)
  .post(
    roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]),
    createNoteValidator(),
    validateReq,
    createNote,
  );

router
  .route("/:projectId/n/:noteId")
  .get(roleBaseAccess(UserRoles), getNoteById)
  .put(
    roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.PROJECT_ADMIN]),
    updateNoteValidator(),
    validateReq,
    updateNote,
  )
  .delete(
    roleBaseAccess([UserRoleEnum.ADMIN, UserRoleEnum.MEMBER]),
    deleteNote,
  );

export default router;