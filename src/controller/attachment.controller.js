import { User } from "../model/user.model.js";
import { Project } from "../model/project.models.js";
import { Task } from "../model/task.models.js";
import { Attachment } from "../model/attachment.model.js";
import { SubTask } from "../model/subtask.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";


const addAttachment = asyncHandler(async (req, res) => {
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

  const files = req.files || [];

  if (!files.length) {
    throw new ApiError(400, "No files uploaded", []);
  }

  const attachment = files.map((file) => {
    return {
      url: `${process.env.STORAGE_URL}/image/${file.filename}`,
      mimeType: file.mimetype,
      size: file.size,
    };
  });

  const task = await Task.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(taskId),
      project: new mongoose.Types.ObjectId(projectId),
    },
    {
      $push: { attachment: { $each: attachment } },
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
        `attachment successfully added at ${new Date(Date.now())}`,
      ),
    );
});