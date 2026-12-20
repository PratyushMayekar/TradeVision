import mongoose, { Schema, Document, Model } from "mongoose"

export interface IUser extends Document {
  email: string
  name: string
  passwordHash: string
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
)

export interface IWatchlist extends Document {
  userId: mongoose.Types.ObjectId
  symbol: string
  preferredExpiry?: string
  notes?: string
  addedAt: Date
}

const WatchlistSchema = new Schema<IWatchlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    preferredExpiry: { type: String },
    notes: { type: String },
  },
  { timestamps: { createdAt: "addedAt", updatedAt: true } }
)

WatchlistSchema.index({ userId: 1, symbol: 1 }, { unique: true })

export interface IPrediction extends Document {
  userId?: mongoose.Types.ObjectId
  symbol: string
  expiry: string
  direction: "BULLISH" | "BEARISH" | "SIDEWAYS"
  confidence: number
  modelVersion: string
  features: any[]
  spotPrice: number
  timestamp: Date
  source: string
}

const PredictionSchema = new Schema<IPrediction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    symbol: { type: String, required: true },
    expiry: { type: String, required: true },
    direction: { type: String, enum: ["BULLISH", "BEARISH", "SIDEWAYS"], required: true },
    confidence: { type: Number, required: true },
    modelVersion: { type: String, required: true },
    features: { type: Schema.Types.Mixed, default: [] },
    spotPrice: { type: Number, required: true },
    source: { type: String, default: "DEMO" },
  },
  { timestamps: { createdAt: "timestamp", updatedAt: true } }
)

PredictionSchema.index({ symbol: 1, timestamp: -1 })
PredictionSchema.index({ userId: 1, timestamp: -1 })

export interface IAnalysisHistory extends Document {
  userId: mongoose.Types.ObjectId
  symbol: string
  expiry: string
  spotPrice: number
  pcr: number
  maxPain: number
  aiResult?: any
  technicalIndicators?: any
  source: string
  timestamp: Date
}

const AnalysisHistorySchema = new Schema<IAnalysisHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    symbol: { type: String, required: true },
    expiry: { type: String, required: true },
    spotPrice: { type: Number, required: true },
    pcr: { type: Number, required: true },
    maxPain: { type: Number, required: true },
    aiResult: { type: Schema.Types.Mixed },
    technicalIndicators: { type: Schema.Types.Mixed },
    source: { type: String, default: "DEMO" },
  },
  { timestamps: { createdAt: "timestamp", updatedAt: true } }
)

export interface IModelVersion extends Document {
  version: string
  accuracy: number
  precision: number
  recall: number
  f1Score: number
  trainedAt: Date
  features: string[]
  notes?: string
}

const ModelVersionSchema = new Schema<IModelVersion>(
  {
    version: { type: String, required: true, unique: true },
    accuracy: { type: Number, required: true },
    precision: { type: Number, required: true },
    recall: { type: Number, required: true },
    f1Score: { type: Number, required: true },
    trainedAt: { type: Date, required: true },
    features: { type: [String], default: [] },
    notes: { type: String },
  },
  { timestamps: true }
)

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema)
export const Watchlist: Model<IWatchlist> = mongoose.models.Watchlist || mongoose.model<IWatchlist>("Watchlist", WatchlistSchema)
export const Prediction: Model<IPrediction> = mongoose.models.Prediction || mongoose.model<IPrediction>("Prediction", PredictionSchema)
export const AnalysisHistory: Model<IAnalysisHistory> = mongoose.models.AnalysisHistory || mongoose.model<IAnalysisHistory>("AnalysisHistory", AnalysisHistorySchema)
export const ModelVersion: Model<IModelVersion> = mongoose.models.ModelVersion || mongoose.model<IModelVersion>("ModelVersion", ModelVersionSchema)
