import mongoose from 'mongoose';

const gameSessionSchema = new mongoose.Schema(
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
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    sessionStatus: {
      type: String,
      enum: ['active', 'completed', 'failed', 'restarted'],
      default: 'active',
    },
    startTime: {
      type: Date,
      default: Date.now,
    },
    endTime: {
      type: Date,
      default: null,
    },
    finalScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    alignmentAccuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    collection: 'gameSessions',
  }
);

gameSessionSchema.index({ userId: 1, startTime: -1 });
gameSessionSchema.index({ sessionStatus: 1 });

export const GameSession =
  mongoose.models.GameSession || mongoose.model('GameSession', gameSessionSchema);
