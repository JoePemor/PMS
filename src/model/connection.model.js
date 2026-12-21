import mongoose, { Schema } from "mongoose";
import { connectionRequestStatus } from "../utils/constants.js";

const connectionRequestSchema = new Schema(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: connectionRequestStatus,
      default: "pending",
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

connectionRequestSchema.index({ requester: 1, recipient: 1 }, { unique: true });

export const ConnectionRequest = mongoose.model(
  "ConnectionRequest",
  connectionRequestSchema,
);
