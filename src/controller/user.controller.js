import { User } from "../model/user.model.js";
import { ProjectMember } from "../model/projectmember.models.js";
import fs from "node:fs/promises";
import path from "node:path";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { genderValues } from "../utils/constants.js";

const uploadAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  const allowedFileType = ["image/jpeg", "image/png", "image/webp"];

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  const avatarFile = req.file;

  if (!avatarFile) {
    throw new ApiError(400, "No avatar file provided", []);
  }

  if (!allowedFileType.includes(avatarFile.mimetype)) {
    throw new ApiError(400, "unsupported file type", []);
  }

  const oldLocalPath = user.avatar?.localpath;
  const newLocalPath = path.join(
    process.env.STORAGE_PATH,
    "public",
    "images",
    avatarFile.filename,
  );

  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    { $set: { "avatar.localpath": newLocalPath } },
    { new: true },
  );

  if (!updatedUser) {
    throw new ApiError(500, "failed to update database", []);
  }

  if (oldLocalPath) {
    try {
      await fs.unlink(path.resolve(oldLocalPath));
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Error deleting previous avatar:", error);
        throw new ApiError(500, "Error deleting previous avatar", []);
      }
    }
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { avatar: updatedUser.avatar.localpath },
        "Avatar uploaded successfully",
      ),
    );
});

const editUsername = asyncHandler(async (req, res) => {
  const { username } = req.body;

  if (!username) {
    throw new ApiError(400, "invaild req data", []);
  }

  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  user.username = username;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { username: user.username },
        "username successfully edited",
      ),
    );
});

const updateChatApplink = asyncHandler(async (req, res) => {
  const { chatUrl } = req.body;

  if (!chatUrl || typeof chatUrl !== "string") {
    throw new ApiError(400, "A valid chatUrl must be provided", []);
  }

  const CHAT_PATTERNS = {
    whatsApp:
      /^https?:\/\/(?:www\.)?(?:(?:api\.)?whatsapp\.com\/(?:send|channel\/[\w-]+)|wa\.me\/[\w+?=&-]+|chat\.whatsapp\.com\/[A-Za-z0-9]{20,24})\/?(?:\?.*)?$/i,
    telegram:
      /^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me|telegram\.dog)\/(?:joinchat\/)?[\w+\/-]+\/?(?:\?.*)?$/i,
    snapchat:
      /^https?:\/\/(?:www\.)?snapchat\.com\/(?:add|t|p)\/[\w.-]+\/?(?:\?.*)?$/i,
  };

  const cleanUrl = chatUrl.trim();

  const platform = Object.keys(CHAT_PATTERNS).find((key) =>
    CHAT_PATTERNS[key].test(cleanUrl),
  );

  if (!platform) {
    throw new ApiError(
      400,
      "Invalid URL. Please provide a valid WhatsApp, Telegram, or Snapchat link.",
      [],
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { [platform]: cleanUrl } },
    { new: true, runValidators: true },
  ).select("whatsApp telegram snapchat");

  if (!updatedUser) {
    throw new ApiError(404, "User not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { updatedUser },
        "Chat app link updated successfully",
      ),
    );
});

const updatebio = asyncHandler(async (req, res) => {
  const { bio } = req.body;

  if (!bio) {
    throw new ApiError(400, "invaild req data", []);
  }

  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  user.bio = bio;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, { bio: user.bio }, "bio successfully updated"));
});

const updateAge = asyncHandler(async (req, res) => {
  const { age } = req.body;

  if (!age) {
    throw new ApiError(400, "invaild req data", []);
  }

  if (!Number.isInteger(age) || age < 1) {
    throw new ApiError(400, "invaild req data, user can't be 0yr old", []);
  }

  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  user.age = age;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, { age: user.age }, "age successfully updated"));
});

const editGender = asyncHandler(async (req, res) => {
  const { gender } = req.body;

  if (!genderValues.includes(gender)) {
    throw new ApiError(400, "invaild req data", []);
  }

  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  user.gender = gender;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { gender: user.gender },
        "gender successfully updated",
      ),
    );
});

const getUserProfile = asyncHandler(async (req, res) => {
  const userDetails = await User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.user?._id),
      },
    },
    {
      $project: {
        _id: 1,
        avatar: 1,
        email: 1,
        username: 1,
        phoneNumber: 1,
        bio: 1,
        gender: 1,
        age: 1,
      },
    },
    {
      $lookup: {
        from: "projectmembers",
        localField: "_id",
        foreignField: "user",
        as: "projectmembership",
        pipeline: [
          {
            $lookup: {
              from: "projects",
              localField: "project",
              foreignField: "_id",
              as: "projects",
              pipeline: [
                {
                  $lookup: {
                    from: "users",
                    localField: "createdBy",
                    foreignField: "_id",
                    as: "createdBy",
                    pipeline: [
                      {
                        $project: {
                          _id: 1,
                          avatar: 1,
                          email: 1,
                          username: 1,
                          phoneNumber: 1,
                          bio: 1,
                          gender: 1,
                        },
                      },
                    ],
                  },
                },
                {
                  $lookup: {
                    from: "tasks",
                    localField: "_id",
                    foreignField: "project",
                    as: "tasks",
                    pipeline: [
                      {
                        $lookup: {
                          from: "users",
                          localField: "assignedBy",
                          foreignField: "_id",
                          as: "assignedBy",
                          pipeline: [
                            {
                              $project: {
                                _id: 1,
                                avatar: 1,
                                email: 1,
                                username: 1,
                                phoneNumber: 1,
                                bio: 1,
                                gender: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $lookup: {
                          from: "users",
                          localField: "assignedTo",
                          foreignField: "_id",
                          as: "assignedTo",
                          pipeline: [
                            {
                              $project: {
                                _id: 1,
                                avatar: 1,
                                email: 1,
                                username: 1,
                                phoneNumber: 1,
                                bio: 1,
                                gender: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $addFields: {
                          assignedBy: {
                            $arrayElemAt: ["$assignedBy", 0],
                          },
                          assignedTo: {
                            $arrayElemAt: ["$assignedTo", 0],
                          },
                        },
                      },
                    ],
                  },
                },
                {
                  $addFields: {
                    createdBy: {
                      $arrayElemAt: ["$createdBy", 0],
                    },
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              project: {
                $arrayElemAt: ["$projects", 0],
              },
            },
          },
        ],
      },
    },
  ]);

  if (userDetails.length == 0) {
    throw new ApiError(404, "User not found or error while fetching data", [
      userDetails,
    ]);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { userDetails }, "user profile feteched"));
});

const getUserProfileByDetails = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { username, email, projectId } = req.body;

  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, "invaild req data", []);
  }

  if (!username || !email) {
    throw new ApiError(400, "user name or email address need", []);
  }

  const isRequestingUserAllowed = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(projectId),
  });

  const isRequestedUserAllowed = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(userId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!isRequestedUserAllowed || !isRequestingUserAllowed) {
    throw new ApiError(
      400,
      "unauthorized access user can only view profile of people in same project",
      [],
    );
  }

  const userDetails = await User.aggregate([
    {
      $match: {
        $or: [
          { _id: new mongoose.Types.ObjectId(userId) },
          { email },
          { username },
        ],
      },
    },
    {
      $project: {
        _id: 1,
        avatar: 1,
        email: 1,
        username: 1,
        phoneNumber: 1,
        bio: 1,
        gender: 1,
        age: 1,
      },
    },
    {
      $lookup: {
        from: "projectmembers",
        localField: "_id",
        foreignField: "user",
        as: "projectmembership",
        pipeline: [
          {
            $lookup: {
              from: "projects",
              localField: "project",
              foreignField: "_id",
              as: "projects",
              pipeline: [
                {
                  $lookup: {
                    from: "users",
                    localField: "createdBy",
                    foreignField: "_id",
                    as: "createdBy",
                    pipeline: [
                      {
                        $project: {
                          _id: 1,
                          avatar: 1,
                          email: 1,
                          username: 1,
                          phoneNumber: 1,
                          bio: 1,
                          gender: 1,
                        },
                      },
                    ],
                  },
                },
                {
                  $lookup: {
                    from: "tasks",
                    localField: "_id",
                    foreignField: "project",
                    as: "tasks",
                    pipeline: [
                      {
                        $lookup: {
                          from: "users",
                          localField: "assignedBy",
                          foreignField: "_id",
                          as: "assignedBy",
                          pipeline: [
                            {
                              $project: {
                                _id: 1,
                                avatar: 1,
                                email: 1,
                                username: 1,
                                phoneNumber: 1,
                                bio: 1,
                                gender: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $lookup: {
                          from: "users",
                          localField: "assignedTo",
                          foreignField: "_id",
                          as: "assignedTo",
                          pipeline: [
                            {
                              $project: {
                                _id: 1,
                                avatar: 1,
                                email: 1,
                                username: 1,
                                phoneNumber: 1,
                                bio: 1,
                                gender: 1,
                              },
                            },
                          ],
                        },
                      },
                      {
                        $addFields: {
                          assignedBy: {
                            $arrayElemAt: ["$assignedBy", 0],
                          },
                          assignedTo: {
                            $arrayElemAt: ["$assignedTo", 0],
                          },
                        },
                      },
                    ],
                  },
                },
                {
                  $addFields: {
                    createdBy: {
                      $arrayElemAt: ["$createdBy", 0],
                    },
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              project: {
                $arrayElemAt: ["$projects", 0],
              },
            },
          },
        ],
      },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, { userDetails }, "user profile feteched"));
});

export {
  uploadAvatar,
  editUsername,
  editGender,
  updatebio,
  updateAge,
  getUserProfile,
  getUserProfileByDetails,
};
