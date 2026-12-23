import { shiftDate } from './businessDates.js';

const mean = values => values.reduce((a,b) => a+b, 0) / Math.max(values.length, 1);
const round = value => Math.round(value * 100) / 100;

function features(history, day) {
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  const angle = 2 * Math.PI * weekday / 7;
  return [history.at(-1) || 0, history.at(-7) || 0, mean(history.slice(-7)), Math.sin(angle), Math.cos(angle)];
}

// Ridge regression with standardized features and an unpenalized intercept.
function fit(series) {
  const x = [], y = [];
  for (let i=7; i<series.length; i++) {
    x.push(features(series.slice(0,i).map(p => p.units), series[i].day));
    y.push(series[i].units);
  }
  const center = x[0].map((_,j) => mean(x.map(row => row[j])));
  const scale = center.map((c,j) => Math.sqrt(mean(x.map(row => (row[j]-c)**2))) || 1);
  const z = x.map(row => [1, ...row.map((v,j) => (v-center[j])/scale[j])]);
  const size = z[0].length;
  const matrix = Array.from({length:size}, (_,i) => Array.from({length:size+1}, (_,j) =>
    j === size ? z.reduce((s,row,k) => s+row[i]*y[k],0)
      : z.reduce((s,row) => s+row[i]*row[j],0) + (i === j && i !== 0 ? 3 : 0)));
  for (let i=0; i<size; i++) {
    const pivot = matrix[i][i];
    for (let j=i; j<=size; j++) matrix[i][j] /= pivot;
    for (let k=0; k<size; k++) if (k !== i) {
      const factor = matrix[k][i];
      for (let j=i; j<=size; j++) matrix[k][j] -= factor*matrix[i][j];
    }
  }
  const weights = matrix.map(row => row[size]);
  return (history, day) => {
    const row = features(history, day).map((v,j) => (v-center[j])/scale[j]);
    const raw = weights[0] + row.reduce((sum,v,j) => sum+v*weights[j+1],0);
    return Math.max(0, Math.min(raw, Math.max(1, ...series.map(p => p.units))*3));
  };
}
function predict(series, startDay, horizon, model) {
  const history = series.map(p => p.units), result = [];
  for (let i=0; i<horizon; i++) {
    const day = shiftDate(startDay,i), units = model(history,day);
    history.push(units); result.push({day, units:round(units)});
  }
  return result;
}
export function forecastDemand(series, startDay, horizon=7) {
  const enough = series.length >= 28 && series.filter(p => p.units > 0).length >= 8;
  if (!enough) {
    const average = mean(series.slice(-7).map(p => p.units));
    const days = Array.from({length:horizon}, (_,i) => ({day:shiftDate(startDay,i),units:round(average)}));
    return {method:'baseline', days, total:round(days.reduce((s,p) => s+p.units,0)), mae:null, baselineMae:null};
  }
  const train = series.slice(0,-7), holdout = series.slice(-7);
  const predicted = predict(train,holdout[0].day,7,fit(train));
  const baseline = mean(train.slice(-7).map(p => p.units));
  const mae = mean(predicted.map((p,i) => Math.abs(p.units-holdout[i].units)));
  const baselineMae = mean(holdout.map(p => Math.abs(p.units-baseline)));
  // Use the simple baseline when the learned model loses on the held-out week.
  const useModel = mae <= baselineMae;
  const model = useModel ? fit(series) : (() => {
    const avg = mean(series.slice(-7).map(p => p.units)); return () => avg;
  })();
  const nextDay = shiftDate(series.at(-1).day,1);
  const gap = Math.round((Date.parse(startDay)-Date.parse(nextDay))/86400000);
  const bridge = Math.max(0,Math.min(gap,30));
  const days = predict(series,bridge ? nextDay : startDay,horizon+bridge,model).slice(bridge);
  return {method:useModel?'ridge':'baseline', days, total:round(days.reduce((s,p) => s+p.units,0)),
    mae:round(mae), baselineMae:round(baselineMae)};
}
