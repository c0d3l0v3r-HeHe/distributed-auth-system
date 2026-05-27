import mongoose, { type Document, type Model } from "mongoose";

export interface IProfile extends Document {
  userId: number;
  email: string;
  bio: string;
  avatar: string;
}

export const profileSchema = new mongoose.Schema<IProfile>(
  {
    userId: {
      type: Number,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      required: true,
    },

    bio: {
      type: String,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Guard against OverwriteModelError on hot reload / multiple imports
const Profile: Model<IProfile> =
  (mongoose.models.Profile as Model<IProfile>) ??
  mongoose.model<IProfile>("Profile", profileSchema);

export default Profile;