// Calendar dates are always local dates in America/Bogota.
//
// This re-exports the backend's helper so the UI, the API and the MCP server
// share one definition of "which day / month is this". Send day keys
// ("YYYY-MM-DD") to the API, never `toISOString()` slices: after 19:00 in
// Bogotá the UTC date is already tomorrow.
export * from '../../../backend/src/common/dates.ts';
