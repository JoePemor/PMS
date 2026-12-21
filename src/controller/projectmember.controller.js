import { User } from "../model/user.model.js";
import { Project } from "../model/project.models.js";
import { ProjectMember } from "../model/projectmember.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { UserRoles } from "../utils/constants.js";

const addMembersToProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { email, role } = req.body;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not Found", []);
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "user not Found", []);
  }

  const reqestingUser = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!reqestingUser) {
    throw new ApiError(400, "User can't make request", []);
  }

  await ProjectMember.findOneAndUpdate(
    {
      user: new mongoose.Types.ObjectId(user._id),
      project: new mongoose.Types.ObjectId(projectId),
    },
    {
      user: new mongoose.Types.ObjectId(user._id),
      project: new mongoose.Types.ObjectId(projectId),
      role: role,
    },
    {
      new: true,
      upsert: true,
    },
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {},
        `projects member added at ${new Date(Date.now())}`,
      ),
    );
});

const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "project not found", []);
  }

  const projectMember = await ProjectMember.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(projectId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "user",
        pipeline: [
          {
            $project: {
              email: 1,
              username: 1,
              avatar: 1,
              _id: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        user: {
          $arrayElemAt: ["$user", 0],
        },
      },
    },
    {
      $project: {
        user: 1,
        project: 1,
        role: 1,
        createdAt: 1,
        _id: 0,
      },
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { projectMember },
        `projects members successfully fetch at ${new Date(Date.now())}`,
      ),
    );
});

const deleteMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const reqestingUser = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!reqestingUser) {
    throw new ApiError(400, "User can't make request", []);
  }

  const deletedMember = await ProjectMember.findOneAndDelete({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId),
  });

  if (!deletedMember) {
    throw new ApiError(400, "User not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { deletedMember },
        `members deleted successfully at ${new Date(Date.now())}`,
      ),
    );
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const { newRole } = req.body;

  if (!UserRoles.includes(newRole)) {
    throw new ApiError(400, "Invalid role provided", []);
  }

  const projectMember = await ProjectMember.findOne({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId),
  });

  if (!projectMember) {
    throw new ApiError(404, "Project member not Found", []);
  }

  const reqestingUser = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!reqestingUser) {
    throw new ApiError(400, "User can't make request", []);
  }

  const mainAdmin = await Project.findById(projectId).populate(
    "createdBy",
    "username _id",
  );

  if (!mainAdmin) {
    throw new ApiError(404, "project not found", []);
  }

  if (mainAdmin.createdBy?._id.equals(userId)) {
    throw new ApiError(400, "User role cannot be changed ", []);
  }

  const updatedMember = await ProjectMember.findByIdAndUpdate(
    projectMember._id,
    { role: newRole },
    { new: true },
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { updatedMember },
        `member role updated successfully at ${new Date(Date.now())}`,
      ),
    );
});

export {
  addMembersToProject,
  deleteMember,
  getProjectMembers,
  updateMemberRole,
};

