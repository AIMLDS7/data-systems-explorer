// engine/sample.js
// A built-in sample so the Lab works with zero setup. Energy-flavored to match
// the guide, and deliberately messy (missing values, a duplicate row, a string
// in a numeric column) so the engine has something real to find.

export const SAMPLE_CSV = `timestamp,asset,source,power_kw,wind_ms,temp_c,status,region
2024-01-01T00:00:00Z,turbine-01,wind,1240.5,7.2,3.1,ok,AT
2024-01-01T01:00:00Z,turbine-01,wind,1180.0,6.8,2.9,ok,AT
2024-01-01T02:00:00Z,turbine-01,wind,,6.1,2.4,ok,AT
2024-01-01T03:00:00Z,turbine-01,wind,980.2,5.5,2.0,ok,AT
2024-01-01T04:00:00Z,turbine-01,wind,1105.7,6.0,1.8,warning,AT
2024-01-01T05:00:00Z,turbine-02,wind,2040.9,8.9,1.5,ok,DE
2024-01-01T06:00:00Z,turbine-02,wind,2210.4,9.4,1.3,ok,DE
2024-01-01T07:00:00Z,turbine-02,wind,2390.0,9.9,1.0,ok,DE
2024-01-01T08:00:00Z,turbine-02,wind,bad,10.2,0.9,fault,DE
2024-01-01T09:00:00Z,solar-01,solar,310.2,,4.5,ok,AT
2024-01-01T10:00:00Z,solar-01,solar,540.8,,6.1,ok,AT
2024-01-01T11:00:00Z,solar-01,solar,690.3,,7.4,ok,AT
2024-01-01T12:00:00Z,solar-01,solar,720.0,,8.0,ok,AT
2024-01-01T13:00:00Z,bess-01,storage,-150.5,0,5.2,ok,AT
2024-01-01T14:00:00Z,bess-01,storage,-210.0,0,5.0,ok,AT
2024-01-01T15:00:00Z,bess-01,storage,80.4,0,4.8,ok,AT
2024-01-01T16:00:00Z,turbine-01,wind,1180.0,6.8,2.9,ok,AT
2024-01-01T17:00:00Z,turbine-02,wind,2310.0,9.6,1.2,ok,DE
2024-01-01T00:00:00Z,turbine-01,wind,1240.5,7.2,3.1,ok,AT`;

// A small nested JSON sample to prove the JSON path + flattening.
export const SAMPLE_JSON = JSON.stringify(
  [
    { id: "a1", sensor: { kind: "wind", unit: "kw" }, reading: 1240.5, active: true, ts: "2024-01-01T00:00:00Z" },
    { id: "a2", sensor: { kind: "wind", unit: "kw" }, reading: 1180.0, active: true, ts: "2024-01-01T01:00:00Z" },
    { id: "a3", sensor: { kind: "solar", unit: "kw" }, reading: 540.8, active: true, ts: "2024-01-01T10:00:00Z" },
    { id: "a4", sensor: { kind: "storage", unit: "kw" }, reading: -210.0, active: false, ts: "2024-01-01T14:00:00Z" },
  ],
  null,
  2
);
