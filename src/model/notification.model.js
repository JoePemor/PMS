import mongoose from "mongoose";
import { notificationTypes, notificationEvents } from "../utils/constants.js";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    type: {
      type: String,
      enum: Object.values(notificationTypes),
      required: true,
    },

    event: {
      type: String,
      enum: Object.values(notificationEvents),
      required: true,
    },

    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },

    subTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubTask",
      default: null,
    },

    note: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Note",
      default: null,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

notificationSchema.index({
  recipient: 1,
  createdAt: -1,
});

notificationSchema.index({
  recipient: 1,
  isRead: 1,
});

export const Notification = mongoose.model("Notification", notificationSchema);
