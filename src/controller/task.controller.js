import { Project } from "../model/project.models.js";
import { ProjectMember } from "../model/projectmember.models.js";
import { Task } from "../model/task.models.js";
import { SubTask } from "../model/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import fs from "node:fs/promises";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { Attachment } from "../model/attachment.model.js";
import { TaskStatuses } from "../utils/constants.js";

const getTaskById = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const taskDetails = await Task.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(taskId),
        project: new mongoose.Types.ObjectId(projectId),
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
            },
          },
        ],
      },
    },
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
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "subtasks",
        localField: "_id",
        foreignField: "task",
        as: "Subtask",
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
      $lookup: {
        from: "attachments",
        localField: "_id",
        foreignField: "taskId",
        as: "attachments",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "uploadedBy",
              foreignField: "_id",
              as: "uploadedBy",
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    avatar: 1,
                    email: 1,
                    username: 1,
                    phoneNumber: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              uploadedBy: {
                $arrayElemAt: ["$uploadedBy", 0],
              },
            },
          },
        ],
      },
    },
    {
      $addFields: {
        assignedTo: {
          $arrayElemAt: ["$assignedTo", 0],
        },
      },
    },
    {
      $addFields: {
        assignedBy: {
          $arrayElemAt: ["$assignedBy", 0],
        },
      },
    },
  ]);

  if (!taskDetails || taskDetails.length === 0) {
    throw new ApiError(404, "Task not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { task: taskDetails },
        `task details successfully fetched at ${new Date(Date.now())}`,
      ),
    );
});

const CreateTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, status } = req.body;
  const { projectId } = req.params;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const isProjectMember = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(assignedTo),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!isProjectMember) {
    throw new ApiError(
      400,
      "user being assignedTo must be a ProjectMember",
      [],
    );
  }

  const task = await Task.create({
    title,
    description,
    status,
    project: new mongoose.Types.ObjectId(projectId),
    assignedTo: assignedTo
      ? new mongoose.Types.ObjectId(assignedTo)
      : undefined,
    assignedBy: new mongoose.Types.ObjectId(req.user?._id),
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { task },
        `task successfully created at ${new Date(Date.now())}`,
      ),
    );
});

const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.find({
    project: new mongoose.Types.ObjectId(projectId),
  }).populate("assignedTo", "avatar username email");

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { task },
        `task successfully fetched at ${new Date(Date.now())}`,
      ),
    );
});

const updateTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title, description, assignedTo, status } = req.body;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const isProjectMember = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(assignedTo),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!isProjectMember) {
    throw new ApiError(
      400,
      "user being assignedTo must be a ProjectMember",
      [],
    );
  }

  const task = await Task.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(taskId),
      project: new mongoose.Types.ObjectId(projectId),
    },
    {
      $set: {
        title,
        description,
        status,
        project: new mongoose.Types.ObjectId(projectId),
        assignedTo: assignedTo
          ? new mongoose.Types.ObjectId(assignedTo)
          : undefined,
      },
    },
    {
      new: true,
    },
  );

  if (!task) {
    throw new ApiError(404, "Task not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { task },
        `task successfully updated at ${new Date(Date.now())}`,
      ),
    );
});

const deleteTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const session = await mongoose.startSession();

  let deletionResult = {};
  let attachmentsPath = [];

  try {
    await session.withTransaction(async () => {
      const task = await Task.findOneAndDelete(
        {
          _id: new mongoose.Types.ObjectId(taskId),
          project: new mongoose.Types.ObjectId(projectId),
        },
        { session },
      );

      if (!task) {
        throw new ApiError(404, "Task not found", []);
      }

      const subTasks = await SubTask.deleteMany(
        {
          task: new mongoose.Types.ObjectId(taskId),
        },
        { session },
      );

      const attachments = await Attachment.find({
        taskId,
        projectId,
      }).session(session);

      if (attachments.length) {
        await Attachment.deleteMany(
          {
            taskId,
            projectId,
          },
          { session },
        );
      }

      deletionResult = {
        task,
        subTasks,
      };

      attachmentsPath = attachments.map((attachment) => attachment.storagePath);
    });

    const results = await Promise.allSettled(
      attachmentsPath.map((attachment) => fs.unlink(attachment)),
    );

    const failedDeletions = results.filter(
      (result) => result.status === "rejected",
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          deletionResult,
          fileCleanup: {
            total: attachmentsPath.length,
            deleted: results.filter((result) => result.status === "fulfilled")
              .length,
            failed: failedDeletions.length,
            failures: failedDeletions,
          },
        },
        `task successfully deleted at ${new Date(Date.now())}`,
      ),
    );
  } finally {
    await session.endSession();
  }
});

const UpdateStatus = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { status } = req.body;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "invalid project credentials", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  if (!TaskStatuses.includes(status)) {
    throw new ApiError(400, "Invalid task status", []);
  }

  const task = await Task.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(taskId),
      project: new mongoose.Types.ObjectId(projectId),
      assignedTo: new mongoose.Types.ObjectId(req.user?._id),
    },
    {
      $set: { status },
    },
    {
      new: true,
    },
  );

  if (!task) {
    throw new ApiError(404, "Task not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { task },
        `task status successfully updated at ${new Date(Date.now())}`,
      ),
    );
});

export {
  getTasks,
  getTaskById,
  CreateTask,
  updateTask,
  deleteTask,
  UpdateStatus,
};
