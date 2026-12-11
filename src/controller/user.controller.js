import { User } from "../model/user.model.js";
import { Project } from "../model/project.models.js";
import { ProjectMember } from "../model/projectmember.models.js";
import { Note } from "../model/note.models.js";
import { Attachment } from "../model/attachment.model.js";
import fs from "node:fs/promises";
import path from "node:path";
import { Task } from "../model/task.models.js";
import { SubTask } from "../model/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { UserRoleEnum, UserRoles } from "../utils/constants.js";

const uploadAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id).select(
    "-password -refreshToken -emailVerificationExpiry -emailVerificationToken",
  );

  if (!user) {
    throw new ApiError(404, "User not found", []);
  }

  const avatarFile = req.file;

  if (!avatarFile) {
    throw new ApiError(400, "No avatar file provided", []);
  }

  if (!process.env.STORAGE_PATH) {
    throw new ApiError(500, "Storage path is not configured", []);
  }

  const oldLocalPath = user.avatar?.localpath;
  const newLocalPath = path.join(
    process.env.STORAGE_PATH,
    "public",
    "images",
    avatarFile.filename,
  );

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

  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    { $set: { "avatar.localpath": newLocalPath } },
    { new: true },
  );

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

const getUserProfile = asyncHandler(async (req, res) => {
  const userdetails = await User.aggregate([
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
                    tasks: {
                      $arrayElemAt: ["$tasks", 0],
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
    {
      $addFields: {
        projectmembership: {
          $arrayElemAt: ["$projectmembership", 0],
        },
      },
    },
  ]);

  if (!userdetails) {
    throw new ApiError(404, "User not found or error while fetching data", [userdetails])
  }

  return res 
    .status(200)
    .json(
      new ApiResponse(
        200,
        {userdetails},
        "user profile feteched"
      )
    )
});

const getUserProfileById = asyncHandler(async (req, res) => {
  // ok
});

export {
  uploadAvatar,
  editUsername,
  editEmail,
  updatebio,
  updateAge,
  getUserProfile,
  getUserProfileById,
};
