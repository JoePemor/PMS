import { Project } from "../model/project.models.js";
import { Task } from "../model/task.models.js";
import { Attachment } from "../model/attachment.model.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import fs from "node:fs/promises";
import path from "node:path";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";

const addAttachment = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "Invalid project or task ID", []);
  }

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

  const files = req.files || [];

  if (!files.length) {
    throw new ApiError(400, "No files uploaded", []);
  }

  const attachmentData = files.map((file) => ({
    taskId: new mongoose.Types.ObjectId(task._id),
    projectId: new mongoose.Types.ObjectId(project._id),
    uploadedBy: new mongoose.Types.ObjectId(req.user._id),
    storageKey: file.filename,
    originalName: file.originalname,
    storagePath: path.join(
      process.env.STORAGE_PATH,
      "public",
      "images",
      file.filename,
    ),
    mimeType: file.mimetype,
    size: file.size,
  }));

  const attachments = await Attachment.insertMany(attachmentData);

  const filterAttachment = attachments.map((attachment) => {
    const { storagePath, ...safeAttachment } = attachment.toObject();
    return safeAttachment;
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { attachments: filterAttachment },
        `${attachments.length} attachment(s) added successfully`,
      ),
    );
});

const getAttachmentsByTaskId = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId)
  ) {
    throw new ApiError(400, "Invalid project or task ID", []);
  }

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

  const attachment = await Attachment.find({
    taskId: new mongoose.Types.ObjectId(taskId),
    projectId: new mongoose.Types.ObjectId(projectId),
  })
    .populate("uploadedBy", "avatar username email")
    .select("-storagePath");

  if (!attachment) {
    throw new ApiError(404, "Attachment not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, { attachment }, "Attachment retrieved successfully"),
    );
});

const getAttachmentsByProjectId = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, "Invalid project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const attachments = await Attachment.find({
    projectId: new mongoose.Types.ObjectId(projectId),
  })
    .populate("uploadedBy", "avatar username email")
    .select("-storagePath");

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { attachments },
        "Attachments retrieved successfully",
      ),
    );
});

const getDownloadableAttachmentById = asyncHandler(async (req, res, next) => {
  const { projectId, taskId, attachmentId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId) ||
    !mongoose.isValidObjectId(attachmentId)
  ) {
    throw new ApiError(400, "Invalid project, task, or attachment ID", []);
  }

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

  const attachment = await Attachment.findOne({
    _id: new mongoose.Types.ObjectId(attachmentId),
    taskId: new mongoose.Types.ObjectId(taskId),
    projectId: new mongoose.Types.ObjectId(projectId),
  });

  if (!attachment) {
    throw new ApiError(404, "Attachment not found", []);
  }

  return res
    .status(200)
    .download(
      path.resolve(attachment.storagePath),
      attachment.originalName,
      (err) => {
        if (err) {
          next(new ApiError(500, "Error downloading the attachment", []));
          console.error("Error downloading the attachment:", err);
        }
      },
    );
});

const getAttachmentsDetailsById = asyncHandler(async (req, res) => {
  const { projectId, taskId, attachmentId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId) ||
    !mongoose.isValidObjectId(attachmentId)
  ) {
    throw new ApiError(400, "Invalid project, task, or attachment ID", []);
  }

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

  const attachment = await Attachment.findOne({
    _id: new mongoose.Types.ObjectId(attachmentId),
    taskId: new mongoose.Types.ObjectId(taskId),
    projectId: new mongoose.Types.ObjectId(projectId),
  })
    .populate("uploadedBy", "avatar username email")
    .populate("taskId", "title description")
    .populate("projectId", "name description")
    .select("-storagePath");

  if (!attachment) {
    throw new ApiError(404, "Attachment not found", []);
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, { attachment }, "Attachment retrieved successfully"),
    );
});

const deleteAttachmentById = asyncHandler(async (req, res) => {
  const { projectId, taskId, attachmentId } = req.params;

  if (
    !mongoose.isValidObjectId(projectId) ||
    !mongoose.isValidObjectId(taskId) ||
    !mongoose.isValidObjectId(attachmentId)
  ) {
    throw new ApiError(400, "Invalid project, task, or attachment ID", []);
  }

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

  const attachment = await Attachment.findOne({
    _id: new mongoose.Types.ObjectId(attachmentId),
    taskId: new mongoose.Types.ObjectId(taskId),
    projectId: new mongoose.Types.ObjectId(projectId),
  });

  if (!attachment) {
    throw new ApiError(404, "Attachment not found", []);
  }

  try {
    await fs.unlink(path.resolve(attachment.storagePath));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(
        "Error deleting attachment file:",
        error.code,
        attachment.storagePath,
      );
      throw new ApiError(500, "Error deleting attachment file", []);
    }
  }

  await Attachment.deleteOne({ _id: attachment._id });

  return res
    .status(200)
    .json(
      new ApiResponse(200, { attachment }, "Attachment deleted successfully"),
    );
});

export {
  addAttachment,
  getAttachmentsByTaskId,
  getAttachmentsByProjectId,
  getDownloadableAttachmentById,
  getAttachmentsDetailsById,
  deleteAttachmentById,
};
