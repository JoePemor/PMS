import { Project } from "../model/project.models.js";
import { ProjectMember } from "../model/projectmember.models.js";
import { Note } from "../model/note.models.js";
import { Attachment } from "../model/attachment.model.js";
import fs from "node:fs/promises";
import { Task } from "../model/task.models.js";
import { SubTask } from "../model/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { UserRoleEnum } from "../utils/constants.js";

const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    throw new ApiError(400, "invaild project requirement credentials", []);
  }

  const project = await Project.create({
    name,
    description,
    createdBy: new mongoose.Types.ObjectId(req.user?._id),
  });

  const projectMember = await ProjectMember.create({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(project._id),
    role: UserRoleEnum.ADMIN,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { project, projectMember },
        `project successfully created at ${new Date(Date.now())}`,
      ),
    );
});

const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!projectId || !mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "Invalid project ID", []);
  }

  const requestingUser = await ProjectMember.findOne({
    user: req.user?._id,
    project: projectId,
  });

  if (!requestingUser) {
    throw new ApiError(403, "User cannot make this request", []);
  }

  const session = await mongoose.startSession();

  let deletionResult = {};
  let attachmentsPath = [];

  try {
    await session.withTransaction(async () => {
      const attachments = await Attachment.find({
        projectId,
      })
        .select("storagePath")
        .session(session);

      attachmentsPath = attachments.map((attachment) => attachment.storagePath);

      const tasks = await Task.find(
        { project: projectId },
        { _id: 1 },
        { session },
      );

      const taskIds = tasks.map((task) => task._id);

      const deletedNotes = await Note.deleteMany(
        { project: projectId },
        { session },
      );

      const deletedAttachment = await Attachment.deleteMany(
        { projectId },
        { session },
      );

      const deletedSubtasks = await SubTask.deleteMany(
        { task: { $in: taskIds } },
        { session },
      );

      const deletedTasks = await Task.deleteMany(
        { project: projectId },
        { session },
      );

      const deletedMembers = await ProjectMember.deleteMany(
        { project: projectId },
        { session },
      );

      const deletedProject = await Project.findByIdAndDelete(projectId, {
        session,
      });

      if (!deletedProject) {
        throw new ApiError(404, "Project not found", []);
      }

      deletionResult = {
        deletedProject,
        deletedMembers,
        deletedNotes,
        deletedTasks,
        deletedSubtasks,
        deletedAttachment,
      };
    });

    const cleanupResults = await Promise.allSettled(
      attachmentsPath.map((filePath) => fs.unlink(filePath)),
    );

    const failedDeletions = cleanupResults.filter(
      (result) => result.status === "rejected",
    );

    failedDeletions.forEach((result) => {
      console.error("Attachment cleanup failed:", result.reason);
    });

    const failedCount = failedDeletions.length;

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          deletionResult,
          fileCleanup: {
            total: attachmentsPath.length,
            deleted: cleanupResults.length - failedCount,
            failed: failedCount,
            status: failedCount > 0 ? "partial" : "complete",
          },
        },
        "Project successfully deleted",
      ),
    );
  } finally {
    await session.endSession();
  }
});

const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const { projectId } = req.params;

  if (!projectId) {
    throw new ApiError(400, "invalid project id", []);
  }

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const reqestingUser = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(req.user?._id),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!reqestingUser) {
    throw new ApiError(400, "User can't make request", []);
  }

  const updatedProject = await Project.findByIdAndUpdate(
    projectId,
    {
      name,
      description,
    },
    {
      new: true,
    },
  );

  if (!updatedProject) {
    throw new ApiError(404, "project not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { updatedProject },
        `project successfully updated at ${new Date(Date.now())}`,
      ),
    );
});

const getProjects = asyncHandler(async (req, res) => {
  const project = await ProjectMember.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user?._id),
      },
    },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projects",
        pipeline: [
          {
            $lookup: {
              from: "projectmembers",
              localField: "_id",
              foreignField: "project",
              as: "projectmembers",
            },
          },
          {
            $addFields: {
              members: {
                $size: "$projectmembers",
              },
            },
          },
        ],
      },
    },
    {
      $unwind: "$projects",
    },
    {
      $project: {
        projects: {
          _id: 1,
          name: 1,
          description: 1,
          members: 1,
          createdAt: 1,
          createdBy: 1,
        },
        _id: 0,
        role: 1,
      },
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { project },
        `projects successfully fetched at ${new Date(Date.now())}`,
      ),
    );
});

const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not Found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { project },
        `projects successfully fetched at ${new Date(Date.now())}`,
      ),
    );
});

export {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
