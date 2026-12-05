import { Project } from "../model/project.models.js";
import { Note } from "../model/note.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { TaskStatuses } from "../utils/constants.js";

const createNote = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { content } = req.body;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const note = await Note.create({
    content,
    project: new mongoose.Types.ObjectId(project._id),
    createdBy: new mongoose.Types.ObjectId(req.user?._id),
  });

  if (!note) {
    throw new ApiError(500, "Failed to create note", []);
  }

  return res
    .status(201)
    .json(new ApiResponse(201, { note }, "Note created successfully"));
});

const getNoteById = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;

  if (
    !mongoose.Types.ObjectId.isValid(noteId) ||
    !mongoose.Types.ObjectId.isValid(projectId)
  ) {
    throw new ApiError(400, "Invalid note ID or project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const note = await Note.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(noteId),
        project: new mongoose.Types.ObjectId(project._id),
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
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projects",
        pipeline: [
          {
            $project: {
              _id: 1,
              name: 1,
              description: 1,
            },
          },
          {
            $lookup: {
              from: "projectmembers",
              localField: "_id",
              foreignField: "project",
              as: "projectMembers",
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    user: 1,
                    role: 1,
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
                    user: { $arrayElemAt: ["$user", 0] },
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      $addFields: {
        createdBy: { $arrayElemAt: ["$createdBy", 0] },
        project: { $arrayElemAt: ["$projects", 0] },
      },
    },
  ]);

  if (note.length === 0) {
    throw new ApiError(404, "Note not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { note }, "Note fetched successfully"));
});

const getNote = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, "Invalid project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const notes = await Note.find({
    project: new mongoose.Types.ObjectId(project._id),
  }).populate("createdBy", "_id avatar username email");

  return res
    .status(200)
    .json(new ApiResponse(200, { notes }, "Notes fetched successfully"));
});

const updateNote = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;
  const { content } = req.body;

  if (
    !mongoose.Types.ObjectId.isValid(noteId) ||
    !mongoose.Types.ObjectId.isValid(projectId)
  ) {
    throw new ApiError(400, "Invalid note ID or project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const note = await Note.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(noteId),
      project: new mongoose.Types.ObjectId(project._id),
    },
    {
      $set: {
        content
      }
    },
    { new: true },
  );

  if (!note) {
    throw new ApiError(404, "Note not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { note }, "Note updated successfully"));
});

const deleteNote = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;

  if (
    !mongoose.Types.ObjectId.isValid(noteId) ||
    !mongoose.Types.ObjectId.isValid(projectId)
  ) {
    throw new ApiError(400, "Invalid note ID or project ID", []);
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found", []);
  }

  const note = await Note.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(noteId),
    project: new mongoose.Types.ObjectId(project._id),
  });

  if (!note) {
    throw new ApiError(404, "Note not found", []);
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { note }, "Note deleted successfully"));
});

export {
  createNote,
  getNoteById,
  getNote,
  updateNote,
  deleteNote
};
