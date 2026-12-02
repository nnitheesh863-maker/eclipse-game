import mongoose from 'mongoose';

const leaderboardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    totalScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedLevels: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'leaderboard',
    timestamps: { createdAt: false, updatedAt: true },
  }
);

leaderboardSchema.index({ totalScore: -1, completedLevels: -1, updatedAt: 1 });

export const Leaderboard =
  mongoose.models.Leaderboard || mongoose.model('Leaderboard', leaderboardSchema);
