import { Router } from "express";
import {
  uploadAvatar,
  editUsername,
  editGender,
  updatebio,
  updateAge,
  getUserProfile,
  getUserProfileByDetails,
  updateChatAppLink,
} from "../controller/user.controller.js";
import { validateReq } from "../middleware/validator.middlewares.js";
import { upload } from "../middleware/multer.middleware.js";
import {
  editUsernameValidator,
  updateBioValidator,
  updateAgeValidator,
  editGenderValidator,
  uploadAvatarValidator,
  getUserByDetailValidator,
  updateChatAppLinkValidator,
} from "../validators/main.validator.js";
import { verifyJWT } from "../middleware/auth.middleware.js";

const router = Router();
router.use(verifyJWT);

router.route("/me").get(getUserProfile);

router
  .route("/:userId")
  .post(getUserByDetailValidator(), validateReq, getUserProfileByDetails);

router
  .route("/avatar")
  .patch(
    upload.single("attachment"),
    uploadAvatarValidator(),
    validateReq,
    uploadAvatar,
  );

router
  .route("/username")
  .patch(editUsernameValidator(), validateReq, editUsername);

router.route("/bio").patch(updateBioValidator(), validateReq, updatebio);

router.route("/age").patch(updateAgeValidator(), validateReq, updateAge);

router.route("/gender").patch(editGenderValidator(), validateReq, editGender);

router
  .route("/chat-app-link")
  .patch(updateChatAppLinkValidator(), validateReq, updateChatAppLink);

export default router;
