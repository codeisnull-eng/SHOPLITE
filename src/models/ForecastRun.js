import mongoose from 'mongoose';

const runSchema = new mongoose.Schema({
  mode: { type:String, enum:['demo','sales'], required:true },
  startDay: { type:String, required:true },
  horizon: { type:Number, default:7 },
  model: { type:String, default:'Ridge regression with weekly features' },
  rows: { type:[mongoose.Schema.Types.Mixed], default:[] }
}, {timestamps:true});
runSchema.index({mode:1,createdAt:-1});
export default mongoose.model('ForecastRun',runSchema);
