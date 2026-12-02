import mongoose from 'mongoose';

const gameProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    levelId: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    unlocked: {
      type: Boolean,
      default: false,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    bestScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    bestCompletionTime: {
      type: Number,
      default: null,
      min: 0,
    },
    alignmentAccuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    starsEarned: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
    },
  },
  {
    collection: 'gameProgress',
    timestamps: { createdAt: false, updatedAt: true },
  }
);

gameProgressSchema.index({ userId: 1, levelId: 1 }, { unique: true });

export const GameProgress =
  mongoose.models.GameProgress || mongoose.model('GameProgress', gameProgressSchema);
