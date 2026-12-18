import { Project } from "../model/project.models.js";
import { Task } from "../model/task.models.js";
import { SubTask } from "../model/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { TaskStatuses } from "../utils/constants.js";

const createSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title } = req.body;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.findOne({
    _id: new mongoose.Types.ObjectId(taskId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!task) {
    throw new ApiError(404, "Task not found in this project", []);
  }

  const subTask = await SubTask.create({
    title,
    task: new mongoose.Types.ObjectId(task._id),
    createdBy: new mongoose.Types.ObjectId(req.user?._id),
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { subTask }, "Subtask created successfully"));
});

const getSubTaskById = asyncHandler(async (req, res) => {
  const { projectId, taskId, subTaskId } = req.params;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.findOne({
    _id: new mongoose.Types.ObjectId(taskId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!task) {
    throw new ApiError(404, "Task not found in this project", []);
  }

  const subTask = await SubTask.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(subTaskId),
        task: new mongoose.Types.ObjectId(task._id),
      },
    },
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
              username: 1,
              email: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "completedBy",
        foreignField: "_id",
        as: "completedBy",
        pipeline: [
          {
            $project: {
              _id: 1,
              avatar: 1,
              username: 1,
              email: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "tasks",
        localField: "task",
        foreignField: "_id",
        as: "task",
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
                    username: 1,
                    email: 1,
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
                    username: 1,
                    email: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              assignedBy: { $arrayElemAt: ["$assignedBy", 0] },
              assignedTo: { $arrayElemAt: ["$assignedTo", 0] },
            },
          },
        ],
      },
    },
    {
      $addFields: {
        createdBy: { $arrayElemAt: ["$createdBy", 0] },
        task: { $arrayElemAt: ["$task", 0] },
      },
    },
  ]);

  if (subTask.length === 0) {
    throw new ApiError(404, "Subtask not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { subTask }, "Subtask retrieved successfully"));
});

const getSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.findOne({
    _id: new mongoose.Types.ObjectId(taskId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!task) {
    throw new ApiError(404, "Task not found in this project", []);
  }
  const subTasks = await SubTask.find({
    task: new mongoose.Types.ObjectId(task._id),
  }).populate("createdBy", "username email avatar");

  return res
    .status(200)
    .json(
      new ApiResponse(200, { subTasks }, "Subtasks retrieved successfully"),
    );
});

const updateSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId, subTaskId } = req.params;
  const { isCompleted } = req.body;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.findOne({
    _id: new mongoose.Types.ObjectId(taskId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!task) {
    throw new ApiError(404, "Task not found in this project", []);
  }

  const update = isCompleted
    ? { $set: { isCompleted: true, completedBy: req.user._id } }
    : { $set: { isCompleted: false }, $unset: { completedBy: 1 } };

  const subTask = await SubTask.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(subTaskId),
      task: new mongoose.Types.ObjectId(taskId),
    },
    update,
    { new: true },
  );

  if (!subTask) {
    throw new ApiError(404, "Subtask not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { subTask }, "Subtask updated successfully"));
});

const deleteSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId, subTaskId } = req.params;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const task = await Task.findOne({
    _id: new mongoose.Types.ObjectId(taskId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!task) {
    throw new ApiError(404, "Task not found in this project", []);
  }

  const subTask = await SubTask.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(subTaskId),
    task: new mongoose.Types.ObjectId(taskId),
  });

  if (!subTask) {
    throw new ApiError(404, "Subtask not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { subTask }, "Subtask deleted successfully"));
});

export {
  createSubTask,
  getSubTaskById,
  getSubTask,
  updateSubTask,
  deleteSubTask,
};
