import mongoose from 'mongoose';

const playerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 32,
    },
    avatar: {
      type: String,
      default: 'astrolabe-gold',
    },
    totalScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedLevels: {
      type: [Number],
      default: [],
    },
    achievements: {
      type: [String],
      default: [],
    },
  },
  {
    collection: 'playerProfiles',
    timestamps: true,
  }
);

playerProfileSchema.index({ totalScore: -1 });

export const PlayerProfile =
  mongoose.models.PlayerProfile || mongoose.model('PlayerProfile', playerProfileSchema);
